/**
 * Global app state: the selected date / view month, all tasks, repeating notes,
 * templates and custom categories, plus the small amount of UI chrome shared
 * app-wide (toast + add-task sheet). Consumed through `useAppState()`.
 *
 * All data (tasks, notes, templates, custom categories, day plans, profile,
 * notifications) persists to a local SQLite DB via `@/utils/db` — every change
 * rewrites a full snapshot. The app still launches at real "today"; the view
 * month and selected date are transient and reset each launch.
 */
import { router } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { clampDay, keyOf, makeKey, parseKey } from '@/utils/date';
import { hydrateAll, persistAll } from '@/utils/db';
import { type NotificationPrefs, type ProfileSettings } from '@/utils/settings';
import {
  BASE_CATEGORIES,
  BASE_CAT_STYLE,
  CUSTOM_CAT_TONES,
  DEFAULT_CAT_STYLE,
  DURATION_OPTIONS,
  NO_REPEAT,
  TONE_STYLE,
  occursOn,
  type CategoryOption,
  type CatStyle,
  type CustomCategory,
  type DayPlan,
  type DayTimeBlock,
  type Note,
  type Priority,
  type RepeatRule,
  type Task,
  type TaskTemplate,
} from '@/utils/events';

export interface AddTaskInput {
  title: string;
  cat: string;
  start: string;
  end: string;
  priority: Priority;
  time?: string | null;
  reminder?: boolean;
  repeat?: RepeatRule;
}

export interface AddNoteInput {
  title: string;
  emoji: string;
  repeat: Note['repeat'];
  days: number[];
  time: string | null;
}

export interface AddTemplateInput {
  /** Present when editing an existing template (upsert). */
  id?: string;
  title: string;
  emoji: string;
  cat: string;
  priority: Priority;
  time: string | null;
}

/** Working draft of a time block in the "Start Your Day" block form. */
export interface PlannerBlockDraft {
  /** Block id when editing an existing block; null when creating a new one. */
  editingId: string | null;
  /** 24h "HH:MM" start time. */
  start: string;
  /** Duration in minutes. */
  durationMin: number;
  /** True when the "Custom" duration chip is active. */
  customDuration: boolean;
  title: string;
  cat: string;
  notes: string;
  /** Whether the expandable notes field is visible. */
  notesOpen: boolean;
}

/** Full planner UI state for the `/start-day` route. */
export interface PlannerState {
  /** YYYY-MM-DD of the day being planned. */
  k: string;
  /** Day-name draft (becomes metadata on the saved day plan). */
  name: string;
  /** Working list of time blocks, in display (timeline) order. */
  blocks: DayTimeBlock[];
  step: 'name' | 'plan';
  /** Whether the add/edit block form is expanded. */
  blockFormOpen: boolean;
  draft: PlannerBlockDraft;
}

interface AppStateValue {
  /** Selected date (noon-anchored). */
  selected: Date;
  /** `YYYY-MM-DD` key of the selected date. */
  selectedK: string;
  /** Key of the real "today". */
  todayK: string;
  /** View month. */
  viewY: number;
  viewM: number;
  /** Tasks overlapping the view month (recurring ones expanded per-occurrence). */
  monthEvents: Task[];
  /** Total tasks across all dates (not view-month scoped). */
  taskCount: number;
  notes: Note[];
  templates: TaskTemplate[];
  customCategories: CustomCategory[];
  /** Base + custom categories, in picker/filter order. */
  categories: CategoryOption[];
  toast: string | null;
  sheetOpen: boolean;
  /** Task being edited in the add/edit task sheet (null = creating a new one). */
  editingTask: Task | null;
  /** Account identity (name / avatar / status) — in-memory only. */
  profile: ProfileSettings;
  /** Notification preferences (digest, reminders, quiet hours, lead time). */
  notifications: NotificationPrefs;
  /** Saved named day plans (keyed by their `YYYY-MM-DD`). */
  dayPlans: DayPlan[];
  /** Working "Start Your Day" planner state (null when the planner is closed). */
  planner: PlannerState | null;

  selectDate(k: string): void;
  changeMonth(delta: number): void;
  jumpToday(): void;
  setViewMonth(y: number, m: number): void;
  addTask(input: AddTaskInput): boolean;
  editTask(id: string, input: AddTaskInput): boolean;
  deleteTask(id: string): void;
  toggleTask(id: string): void;
  addNote(input: AddNoteInput): boolean;
  toggleNoteDone(id: string): void;
  deleteNote(id: string): void;
  addTemplate(input: AddTemplateInput): boolean;
  deleteTemplate(id: string): void;
  applyTemplateToDay(id: string, k: string): boolean;
  applyTemplateAsNote(id: string, repeat: Note['repeat'], days: number[]): boolean;
  addCategory(label: string): string | null;
  catStyle(cat: string): CatStyle;
  dotsFor(k: string): Task[];
  covering(k: string): Task[];
  showToast(msg: string): void;
  openSheet(): void;
  openEditTask(t: Task): void;
  closeSheet(): void;
  /** Merge a partial patch into the profile settings. */
  updateProfile(patch: Partial<ProfileSettings>): void;
  /** Merge a partial patch into the notification preferences. */
  updateNotifications(patch: Partial<NotificationPrefs>): void;
  /** Day name saved for a date key, or null when that date has no plan. */
  dayNameFor(k: string): string | null;
  openPlanner(k: string): void;
  closePlanner(): void;
  plannerSetName(name: string): void;
  /** Advance from the naming step to the planning step. */
  plannerGoPlan(): void;
  /** Return from the planning step to the naming step. */
  plannerGoName(): void;
  /** Open the block form (optionally pre-filled for editing). */
  plannerBeginBlock(block?: DayTimeBlock): void;
  plannerCancelBlock(): void;
  plannerSetDraft(patch: Partial<PlannerBlockDraft>): void;
  /** Commit the block form; returns whether a block was added/updated. */
  plannerSaveBlock(): boolean;
  plannerRemoveBlock(id: string): void;
  /** Move a block up (-1) or down (+1) in the timeline. */
  plannerMoveBlock(id: string, dir: -1 | 1): void;
  /** Persist the day plan + sync its tasks; returns whether it saved. */
  plannerSave(): boolean;
}

const AppStateContext = createContext<AppStateValue | null>(null);

const MAX_TITLE = 120;

const PLANNER_DEFAULT_START = '09:00';
const PLANNER_DEFAULT_DURATION = 60;
const PLANNER_DEFAULT_CAT = 'work';

/** Fresh, empty block-form draft used when creating a new time block. */
const freshDraft = (): PlannerBlockDraft => ({
  editingId: null,
  start: PLANNER_DEFAULT_START,
  durationMin: PLANNER_DEFAULT_DURATION,
  customDuration: false,
  title: '',
  cat: PLANNER_DEFAULT_CAT,
  notes: '',
  notesOpen: false,
});

/**
 * Persisted snapshot loaded once per JS load. Read-only — the state setters
 * below own the live copies; this just seeds their initial values and the id
 * counters. Runs synchronously (expo-sqlite sync API), so the first render
 * already carries persisted data with no loading flash.
 */
const INITIAL = hydrateAll();

export function AppStateProvider({ children }: { children: ReactNode }) {
  const today = useMemo(() => {
    const n = new Date();
    n.setHours(12, 0, 0, 0);
    return n;
  }, []);
  const todayK = keyOf(today);

  const [selectedK, setSelectedK] = useState(todayK);
  const [viewY, setViewY] = useState(today.getFullYear());
  const [viewM, setViewM] = useState(today.getMonth());
  const [tasks, setTasks] = useState<Task[]>(INITIAL.tasks);
  const [notes, setNotes] = useState<Note[]>(INITIAL.notes);
  const [templates, setTemplates] = useState<TaskTemplate[]>(INITIAL.templates);
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>(INITIAL.customCategories);
  const [dayPlans, setDayPlans] = useState<DayPlan[]>(INITIAL.dayPlans);
  const [planner, setPlanner] = useState<PlannerState | null>(null);
  const [profile, setProfile] = useState<ProfileSettings>(INITIAL.profile);
  const [notifications, setNotifications] = useState<NotificationPrefs>(INITIAL.notifications);
  const [toast, setToast] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null });
  const sheetOpen = sheet.open;
  const editingTask = sheet.task;

  const selected = useMemo(() => parseKey(selectedK), [selectedK]);

  // Seeded past any persisted ids so new ids can't collide with existing rows.
  const uidRef = useRef(INITIAL.uidNext);
  const catRef = useRef(INITIAL.catNext);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const changeMonth = useCallback(
    (delta: number) => {
      let y = viewY;
      let m = viewM + delta;
      if (m < 0) {
        m = 11;
        y -= 1;
      } else if (m > 11) {
        m = 0;
        y += 1;
      }
      setViewY(y);
      setViewM(m);
      setSelectedK(makeKey(y, m, clampDay(y, m, selected.getDate())));
    },
    [viewY, viewM, selected],
  );

  const jumpToday = useCallback(() => {
    setViewY(today.getFullYear());
    setViewM(today.getMonth());
    setSelectedK(todayK);
    showToast('Jumped to today ✨');
  }, [today, todayK, showToast]);

  const setViewMonth = useCallback(
    (y: number, m: number) => {
      const day = clampDay(y, m, selected.getDate());
      setViewY(y);
      setViewM(m);
      setSelectedK(makeKey(y, m, day));
    },
    [selected],
  );

  const selectDate = useCallback(
    (k: string) => {
      setSelectedK(k);
      const d = parseKey(k);
      if (d.getFullYear() !== viewY || d.getMonth() !== viewM) {
        setViewY(d.getFullYear());
        setViewM(d.getMonth());
      }
    },
    [viewY, viewM],
  );

  /** Insert a task without navigation; returns its id, or null when the title is blank. */
  const addTaskRaw = useCallback((input: AddTaskInput): string | null => {
    const title = input.title.trim().slice(0, MAX_TITLE);
    if (!title) return null;
    const id = `u${uidRef.current++}-${Date.now()}`;
    setTasks((prev) => [
      ...prev,
      {
        id,
        title,
        cat: input.cat,
        start: input.start,
        end: input.end,
        priority: input.priority,
        done: false,
        time: input.time ?? null,
        reminder: input.reminder ?? false,
        repeat: input.repeat ?? NO_REPEAT,
      },
    ]);
    return id;
  }, []);

  const addTask = useCallback(
    (input: AddTaskInput): boolean => {
      if (!addTaskRaw(input)) {
        showToast('Give your task a name ✏️');
        return false;
      }
      const d = parseKey(input.start);
      setViewY(d.getFullYear());
      setViewM(d.getMonth());
      setSelectedK(input.start);
      return true;
    },
    [addTaskRaw, showToast],
  );

  const editTask = useCallback(
    (id: string, input: AddTaskInput): boolean => {
      const title = input.title.trim().slice(0, MAX_TITLE);
      if (!title) {
        showToast('Give your task a name ✏️');
        return false;
      }
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                title,
                cat: input.cat,
                start: input.start,
                end: input.end,
                priority: input.priority,
                time: input.time ?? null,
                reminder: input.reminder ?? false,
                repeat: input.repeat ?? NO_REPEAT,
              }
            : t,
        ),
      );
      const d = parseKey(input.start);
      setViewY(d.getFullYear());
      setViewM(d.getMonth());
      setSelectedK(input.start);
      return true;
    },
    [showToast],
  );

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }, []);

  const addNote = useCallback(
    (input: AddNoteInput): boolean => {
      const title = input.title.trim().slice(0, MAX_TITLE);
      if (!title) {
        showToast('Give your note a name ✏️');
        return false;
      }
      if (input.repeat === 'custom' && input.days.length === 0) {
        showToast('Pick at least one day ↻');
        return false;
      }
      const id = `n${uidRef.current++}-${Date.now()}`;
      setNotes((prev) => [
        ...prev,
        {
          id,
          title,
          emoji: input.emoji,
          repeat: input.repeat,
          days: [...input.days],
          time: input.time,
          doneOn: [],
        },
      ]);
      return true;
    },
    [showToast],
  );

  const toggleNoteDone = useCallback(
    (id: string) => {
      setNotes((prev) =>
        prev.map((n) => {
          if (n.id !== id) return n;
          const i = n.doneOn.indexOf(selectedK);
          const doneOn = i >= 0 ? n.doneOn.filter((_, x) => x !== i) : [...n.doneOn, selectedK];
          return { ...n, doneOn };
        }),
      );
    },
    [selectedK],
  );

  const deleteNote = useCallback(
    (id: string) => setNotes((prev) => prev.filter((n) => n.id !== id)),
    [],
  );

  const addTemplate = useCallback(
    (input: AddTemplateInput): boolean => {
      const title = input.title.trim().slice(0, MAX_TITLE);
      if (!title) {
        showToast('Give your template a name ✏️');
        return false;
      }
      if (input.id) {
        // Edit an existing template in place.
        setTemplates((prev) =>
          prev.map((t) =>
            t.id === input.id
              ? { id: t.id, title, emoji: input.emoji, cat: input.cat, priority: input.priority, time: input.time }
              : t,
          ),
        );
        return true;
      }
      const id = `t${uidRef.current++}-${Date.now()}`;
      setTemplates((prev) => [
        ...prev,
        { id, title, emoji: input.emoji, cat: input.cat, priority: input.priority, time: input.time },
      ]);
      return true;
    },
    [showToast],
  );

  const deleteTemplate = useCallback(
    (id: string): void => setTemplates((prev) => prev.filter((t) => t.id !== id)),
    [],
  );

  /**
   * Apply a template to a single day → one individual task. Returns whether a
   * task was created (false when the template is missing or the title blank).
   */
  const applyTemplateToDay = useCallback(
    (id: string, k: string): boolean => {
      const tpl = templates.find((t) => t.id === id);
      if (!tpl) return false;
      return addTaskRaw({ title: tpl.title, cat: tpl.cat, start: k, end: k, priority: tpl.priority }) !== null;
    },
    [templates, addTaskRaw],
  );

  /**
   * Apply a template as a recurring note (daily / weekdays / weekends /
   * custom days). Carries the template's category + priority so the agenda
   * renders it task-style. Returns whether a note was created.
   */
  const applyTemplateAsNote = useCallback(
    (id: string, repeat: Note['repeat'], days: number[]): boolean => {
      const tpl = templates.find((t) => t.id === id);
      if (!tpl) return false;
      const noteId = `n${uidRef.current++}-${Date.now()}`;
      setNotes((prev) => [
        ...prev,
        {
          id: noteId,
          title: tpl.title,
          emoji: tpl.emoji,
          repeat,
          days: repeat === 'custom' ? [...days] : [],
          time: tpl.time,
          cat: tpl.cat,
          priority: tpl.priority,
          doneOn: [],
        },
      ]);
      return true;
    },
    [templates],
  );

  const addCategory = useCallback(
    (label: string): string | null => {
      const clean = label.trim().slice(0, MAX_TITLE);
      if (!clean) {
        showToast('Give your category a name ✏️');
        return null;
      }
      const n = catRef.current++;
      const tone = CUSTOM_CAT_TONES[(n - 1) % CUSTOM_CAT_TONES.length];
      const id = `c${n}`;
      setCustomCategories((prev) => [...prev, { id, label: clean, tone }]);
      return id;
    },
    [showToast],
  );

  const catStyle = useCallback(
    (cat: string): CatStyle => {
      const base = BASE_CAT_STYLE[cat];
      if (base) return base;
      const cc = customCategories.find((c) => c.id === cat);
      if (cc) {
        const tone = TONE_STYLE[cc.tone] ?? TONE_STYLE.teal;
        return { label: cc.label, icon: 'tag', ...tone };
      }
      return DEFAULT_CAT_STYLE;
    },
    [customCategories],
  );

  const categories = useMemo<CategoryOption[]>(
    () => [
      ...BASE_CATEGORIES,
      ...customCategories.map((cc) => {
        const tone = TONE_STYLE[cc.tone] ?? TONE_STYLE.teal;
        return { id: cc.id, label: cc.label, icon: 'tag' as const, dot: tone.dot };
      }),
    ],
    [customCategories],
  );

  /**
   * Tasks overlapping the view month. Recurring tasks expand to one single-day
   * copy per occurrence inside the month (`id` suffixed `#<date-key>`) so the
   * calendar draws one bar per occurrence; plain tasks pass through by range.
   */
  const monthEvents = useMemo(() => {
    const first = makeKey(viewY, viewM, 1);
    const last = makeKey(viewY, viewM, new Date(viewY, viewM + 1, 0).getDate());
    const dayCount = new Date(viewY, viewM + 1, 0).getDate();

    const events: Task[] = [];
    for (const ev of tasks) {
      if (ev.repeat && ev.repeat.freq !== 'none') {
        for (let d = 1; d <= dayCount; d++) {
          const k = makeKey(viewY, viewM, d);
          if (occursOn(ev.repeat, ev.start, k)) {
            events.push({ ...ev, start: k, end: k, id: `${ev.id}#${k}` });
          }
        }
        continue;
      }
      if (ev.start <= last && ev.end >= first) {
        events.push(ev);
      }
    }
    return events;
  }, [tasks, viewY, viewM]);

  const dotsFor = useCallback(
    (k: string) =>
      tasks.filter((ev) => {
        if (ev.start === k && ev.end === k) return true;
        return !!ev.repeat && ev.repeat.freq !== 'none' && occursOn(ev.repeat, ev.start, k);
      }),
    [tasks],
  );

  const covering = useCallback(
    (k: string) =>
      tasks.filter((ev) => {
        if (ev.start <= k && ev.end >= k) return true;
        return !!ev.repeat && ev.repeat.freq !== 'none' && occursOn(ev.repeat, ev.start, k);
      }),
    [tasks],
  );

  const openSheet = useCallback(() => setSheet({ open: true, task: null }), []);
  // Editing lives on the full-screen `/edit-task` page (styling mirror of the
  // Start Your Day plan step); the sheet state only carries the task there.
  // Recurring tasks render as per-occurrence copies with a `#<date>` suffix
  // (and a single-day start/end) in month views — always edit the canonical
  // base task so its schedule isn't collapsed to one day on save.
  const openEditTask = useCallback(
    (t: Task) => {
      const base = tasks.find((x) => x.id === t.id.split('#')[0]);
      setSheet({ open: false, task: base ?? t });
      router.push('/edit-task');
    },
    [tasks],
  );
  const closeSheet = useCallback(() => setSheet({ open: false, task: null }), []);

  const updateProfile = useCallback((patch: Partial<ProfileSettings>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateNotifications = useCallback((patch: Partial<NotificationPrefs>) => {
    setNotifications((prev) => ({ ...prev, ...patch }));
  }, []);

  /* ── Start Your Day: day plans + planner UI state ── */

  const dayNameFor = useCallback(
    (k: string) => dayPlans.find((p) => p.k === k)?.name ?? null,
    [dayPlans],
  );

  /**
   * Open the planner for a date key. Seeds the working copy from an existing
   * day plan (if any) so re-planning a day starts from its saved blocks.
   */
  const openPlanner = useCallback(
    (k: string) => {
      const existing = dayPlans.find((p) => p.k === k);
      setPlanner({
        k,
        name: existing?.name ?? '',
        blocks: existing ? existing.blocks.map((b) => ({ ...b })) : [],
        step: 'name',
        blockFormOpen: false,
        draft: freshDraft(),
      });
    },
    [dayPlans],
  );

  const closePlanner = useCallback(() => setPlanner(null), []);

  const plannerSetName = useCallback((name: string) => {
    setPlanner((prev) => (prev ? { ...prev, name } : prev));
  }, []);

  const plannerGoPlan = useCallback(() => {
    setPlanner((prev) => (prev ? { ...prev, step: 'plan' } : prev));
  }, []);

  const plannerGoName = useCallback(() => {
    setPlanner((prev) => (prev ? { ...prev, step: 'name' } : prev));
  }, []);

  const plannerBeginBlock = useCallback((block?: DayTimeBlock) => {
    setPlanner((prev) => {
      if (!prev) return prev;
      if (block) {
        return {
          ...prev,
          blockFormOpen: true,
          draft: {
            editingId: block.id,
            start: block.start,
            durationMin: block.durationMin,
            customDuration: !DURATION_OPTIONS.some((o) => o.minutes === block.durationMin),
            title: block.title,
            cat: block.cat,
            notes: block.notes,
            notesOpen: block.notes.length > 0,
          },
        };
      }
      return { ...prev, blockFormOpen: true, draft: freshDraft() };
    });
  }, []);

  const plannerCancelBlock = useCallback(() => {
    setPlanner((prev) => (prev ? { ...prev, blockFormOpen: false, draft: freshDraft() } : prev));
  }, []);

  const plannerSetDraft = useCallback((patch: Partial<PlannerBlockDraft>) => {
    setPlanner((prev) => (prev ? { ...prev, draft: { ...prev.draft, ...patch } } : prev));
  }, []);

  /**
   * Commit the block form into the working timeline. New blocks are inserted
   * in start-time order; editing an existing block updates it in place.
   */
  const plannerSaveBlock = useCallback((): boolean => {
    if (!planner) return false;
    const d = planner.draft;
    const title = d.title.trim().slice(0, MAX_TITLE);
    if (!title) {
      showToast('Give the activity a name ✏️');
      return false;
    }
    if (!d.durationMin || d.durationMin <= 0) {
      showToast('Pick a duration ⏱️');
      return false;
    }
    const block: DayTimeBlock = {
      id: d.editingId ?? `b${uidRef.current++}-${Date.now()}`,
      start: d.start,
      durationMin: d.durationMin,
      title,
      cat: d.cat,
      notes: d.notes.trim(),
    };
    setPlanner((prev) => {
      if (!prev) return prev;
      // Edit keeps the block's manual position; a new block is inserted at its
      // start-time slot without re-sorting (a full re-sort would wipe the
      // manual order set via the up/down arrows).
      if (d.editingId) {
        return {
          ...prev,
          blocks: prev.blocks.map((b) => (b.id === block.id ? block : b)),
          blockFormOpen: false,
          draft: freshDraft(),
        };
      }
      const i = prev.blocks.findIndex((b) => b.start > block.start);
      const blocks = i < 0 ? [...prev.blocks, block] : [...prev.blocks.slice(0, i), block, ...prev.blocks.slice(i)];
      return { ...prev, blocks, blockFormOpen: false, draft: freshDraft() };
    });
    return true;
  }, [planner, showToast]);

  const plannerRemoveBlock = useCallback((id: string) => {
    setPlanner((prev) => (prev ? { ...prev, blocks: prev.blocks.filter((b) => b.id !== id) } : prev));
  }, []);

  const plannerMoveBlock = useCallback((id: string, dir: -1 | 1) => {
    setPlanner((prev) => {
      if (!prev) return prev;
      const i = prev.blocks.findIndex((b) => b.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.blocks.length) return prev;
      const blocks = [...prev.blocks];
      const [b] = blocks.splice(i, 1);
      blocks.splice(j, 0, b);
      return { ...prev, blocks };
    });
  }, []);

  /**
   * Persist the named day plan for the planner's date key and expand each time
   * block into a discrete single-day task (tagged `planOf` so re-saving stays
   * in sync). Returns whether the plan was saved.
   */
  const plannerSave = useCallback((): boolean => {
    if (!planner) return false;
    const name = planner.name.trim().slice(0, MAX_TITLE);
    if (!name) {
      showToast('Name your day first ✏️');
      setPlanner((prev) => (prev ? { ...prev, step: 'name' } : prev));
      return false;
    }
    const k = planner.k;
    const blocks = planner.blocks.map((b) => ({ ...b }));
    setDayPlans((prev) => [...prev.filter((p) => p.k !== k), { k, name, blocks }]);
    setTasks((prev) => {
      const existing = new Map(prev.filter((t) => t.planOf === k).map((t) => [t.id, t]));
      const rest = prev.filter((t) => t.planOf !== k);
      const created = blocks.map((b) => {
        const id = `plan-${k}-${b.id}`;
        const old = existing.get(id);
        return {
          id,
          title: b.title,
          cat: b.cat,
          start: k,
          end: k,
          priority: 'normal' as Priority,
          done: old?.done ?? false,
          time: b.start,
          reminder: old?.reminder ?? false,
          repeat: NO_REPEAT,
          planOf: k,
        };
      });
      return [...rest, ...created];
    });
    setPlanner(null);
    showToast('Day planned ✨');
    return true;
  }, [planner, showToast]);

  /**
   * Persist a full snapshot to SQLite whenever any data slice changes. Tiny
   * data + local SQLite makes a whole-snapshot rewrite per change sub-ms.
   */
  useEffect(() => {
    persistAll({ tasks, notes, templates, customCategories, dayPlans, profile, notifications });
  }, [tasks, notes, templates, customCategories, dayPlans, profile, notifications]);

  const value = useMemo<AppStateValue>(
    () => ({
      selected,
      selectedK,
      todayK,
      viewY,
      viewM,
      monthEvents,
      taskCount: tasks.length,
      notes,
      templates,
      customCategories,
      categories,
      dayPlans,
      planner,
      toast,
      sheetOpen,
      editingTask,
      profile,
      notifications,
      selectDate,
      changeMonth,
      jumpToday,
      setViewMonth,
      addTask,
      editTask,
      deleteTask,
      toggleTask,
      addNote,
      toggleNoteDone,
      deleteNote,
      addTemplate,
      deleteTemplate,
      applyTemplateToDay,
      applyTemplateAsNote,
      addCategory,
      catStyle,
      dotsFor,
      covering,
      showToast,
      openSheet,
      openEditTask,
      closeSheet,
      updateProfile,
      updateNotifications,
      dayNameFor,
      openPlanner,
      closePlanner,
      plannerSetName,
      plannerGoPlan,
      plannerGoName,
      plannerBeginBlock,
      plannerCancelBlock,
      plannerSetDraft,
      plannerSaveBlock,
      plannerRemoveBlock,
      plannerMoveBlock,
      plannerSave,
    }),
    [
      selected, selectedK, todayK, viewY, viewM, monthEvents, tasks, notes, templates, customCategories, categories,
      dayPlans, planner, toast, sheetOpen, editingTask, profile, notifications,
      selectDate, changeMonth, jumpToday, setViewMonth, addTask, editTask, deleteTask, toggleTask, addNote,
      toggleNoteDone, deleteNote, addTemplate, deleteTemplate, applyTemplateToDay, applyTemplateAsNote,
      addCategory, catStyle, dotsFor, covering, showToast, openSheet, openEditTask, closeSheet,
      updateProfile, updateNotifications, dayNameFor, openPlanner, closePlanner, plannerSetName, plannerGoPlan,
      plannerGoName, plannerBeginBlock, plannerCancelBlock, plannerSetDraft, plannerSaveBlock, plannerRemoveBlock,
      plannerMoveBlock, plannerSave,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within <AppStateProvider>');
  return ctx;
}
