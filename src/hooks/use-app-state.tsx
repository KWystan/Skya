/**
 * Global app state: the selected date / view month, all tasks, repeating notes,
 * templates and custom categories, plus the small amount of UI chrome shared
 * app-wide (toast + add-task sheet). Consumed through `useAppState()`.
 *
 * All data (tasks, notes, templates, custom categories, profile,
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
import { addDays, clampDay, keyOf, makeKey, parseKey } from '@/utils/date';
import { hydrateAll, persistAll, type Snapshot } from '@/utils/db';
import { type NotificationPrefs, type ProfileSettings, type SyncMeta } from '@/utils/settings';
import { THEMES, type AppTheme, type ThemeId } from '@/utils/theme';
import {
  BASE_CATEGORIES,
  BASE_CAT_STYLE,
  CUSTOM_CAT_TONES,
  DEFAULT_CAT_STYLE,
  DEFAULT_DURATION,
  NO_REPEAT,
  TONE_STYLE,
  occursOn,
  type CategoryOption,
  type CatStyle,
  type CustomCategory,
  type Note,
  type Priority,
  type RepeatRule,
  type Task,
  type TaskMark,
  type TaskTemplate,
} from '@/utils/events';

export interface AddTaskInput {
  title: string;
  cat: string;
  start: string;
  end: string;
  priority: Priority;
  time?: string | null;
  duration?: number;
  reminder?: boolean;
  repeat?: RepeatRule;
  mark?: TaskMark;
  mood?: string;
  progress?: number;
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

/** Calendar view modes — transient, like the view month. */
export type CalendarView = 'year' | 'month' | 'week';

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
  /** All tasks (raw, canonical ids — no `#date` copies). */
  tasks: Task[];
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
  /** Task shown in the detail modal (null = closed). */
  detailTask: Task | null;
  /** Personal label (name + emoji avatar) — charm, not account identity. */
  profile: ProfileSettings;
  /** Notification preferences (digest, reminders, quiet hours, lead time). */
  notifications: NotificationPrefs;
  /** Active theme id (`sky` | `classic`). */
  themeId: ThemeId;
  /** Resolved color tokens for the active theme. */
  theme: AppTheme;
  /** Switch the active theme (applies instantly, persists). */
  setTheme(id: ThemeId): void;
  /** Custom background image URI (documents dir file); null = theme color. */
  background: string | null;
  /** Set or clear the custom background (applies instantly, persists). */
  setBackground(uri: string | null): void;
  /** Cloud-sync bookkeeping (last successful sync time). */
  syncMeta: SyncMeta;
  /** Update the cloud-sync bookkeeping (persists). */
  setSyncMeta(meta: SyncMeta): void;
  /** Last cloud-sync failure, human-readable; null when healthy/never failed. Transient (never persisted/synced). */
  syncError: string | null;
  /** Set or clear the sync-failure message. */
  setSyncError(err: string | null): void;
  /** Replace every data slice from a remote snapshot (pull side of sync). */
  replaceAll(snapshot: Snapshot): void;

  selectDate(k: string): void;
  changeMonth(delta: number): void;
  changeWeek(delta: number): void;
  jumpToday(): void;
  setViewMonth(y: number, m: number): void;
  /** Calendar view mode (`year` | `month` | `week`) — transient, default month. */
  calendarView: CalendarView;
  setCalendarView(v: CalendarView): void;
  addTask(input: AddTaskInput): boolean;
  editTask(id: string, input: AddTaskInput): boolean;
  deleteTask(id: string): void;
  /** Toggle completion for a single day (defaults to the selected date) —
   * done is per-day, so recurring tasks keep their other occurrences. */
  toggleTask(id: string, k?: string): void;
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
  /** Set just a task's row mark (pie fill level / mood emoji). */
  updateTaskMark(id: string, patch: { mark: TaskMark; mood?: string; progress?: number }): void;
  /** Open the task detail modal (no navigation). */
  openDetail(t: Task): void;
  /** Close the task detail modal. */
  closeDetail(): void;
  /** Set a task's special note (writes the canonical base task). */
  updateTaskNote(id: string, note: string): void;
  /** Id (canonical) of the task whose countdown is running; null = none. */
  runningTaskId: string | null;
  /** Epoch ms when the running countdown started; null when not running. */
  timerStartedAt: number | null;
  /** True after a countdown completed at 0 — the detail modal shows "Restart". */
  timerTimedOut: boolean;
  /** Start (or restart) a task's countdown; banks any other running session first. */
  startTimer(id: string): void;
  /** Stop the running countdown, banking its elapsed time. */
  stopTimer(): void;
  /** Add a subtask to a task (canonical base task). Returns false on blank title. */
  addSubtask(id: string, title: string): boolean;
  /** Toggle a subtask's done state (canonical base task). */
  toggleSubtask(id: string, subId: string): void;
  /** Remove a subtask (canonical base task). */
  deleteSubtask(id: string, subId: string): void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

const MAX_TITLE = 120;

/**
 * Persisted snapshot loaded once per JS load. Read-only — the state setters
 * below own the live copies; this just seeds their initial values and the id
 * counters. Runs synchronously (expo-sqlite sync API), so the first render
 * already carries persisted data with no loading flash.
 */
const INITIAL = hydrateAll();

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState<Date>(() => {
    const n = new Date();
    n.setHours(12, 0, 0, 0);
    return n;
  });
  const todayK = keyOf(today);

  const [selectedK, setSelectedK] = useState(todayK);
  const [viewY, setViewY] = useState(today.getFullYear());
  const [viewM, setViewM] = useState(today.getMonth());

  // Day rollover: "today" is frozen at launch, so an app kept open across
  // midnight (or a stale hot-reload) would keep yesterday's week group — e.g.
  // Sunday → Monday. Every minute, if the real calendar day changed, roll
  // today and pull the selection along when it was sitting on the old today
  // (the week strip then advances to the new week automatically).
  useEffect(() => {
    const t = setInterval(() => {
      const n = new Date();
      n.setHours(12, 0, 0, 0);
      const nk = keyOf(n);
      if (nk === todayK) return;
      setToday(n);
      if (selectedK === todayK) {
        setSelectedK(nk);
        setViewY(n.getFullYear());
        setViewM(n.getMonth());
      }
    }, 60_000);
    return () => clearInterval(t);
  }, [todayK, selectedK]);
  const [tasks, setTasks] = useState<Task[]>(INITIAL.tasks);
  const [notes, setNotes] = useState<Note[]>(INITIAL.notes);
  const [templates, setTemplates] = useState<TaskTemplate[]>(INITIAL.templates);
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>(INITIAL.customCategories);
  const [profile, setProfile] = useState<ProfileSettings>(INITIAL.profile);
  const [notifications, setNotifications] = useState<NotificationPrefs>(INITIAL.notifications);
  const [themeId, setThemeId] = useState<ThemeId>(INITIAL.theme);
  const [background, setBackgroundState] = useState<string | null>(INITIAL.background);
  const [syncMeta, setSyncMeta] = useState<SyncMeta>(INITIAL.sync);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null });
  const [detailTask, setDetailTask] = useState<Task | null>(null);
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

  /** Calendar view mode — transient UI state, month is the default. */
  const [calendarView, setCalendarView] = useState<CalendarView>('month');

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

  /** Step the selected date ±N weeks (the view month follows via selectDate). */
  const changeWeek = useCallback(
    (delta: number) => {
      selectDate(keyOf(addDays(parseKey(selectedK), delta * 7)));
    },
    [selectedK, selectDate],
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
        doneOn: [],
        time: input.time ?? null,
        duration: input.duration ?? DEFAULT_DURATION,
        reminder: input.reminder ?? false,
        repeat: input.repeat ?? NO_REPEAT,
        mark: input.mark,
        mood: input.mood,
        progress: input.progress,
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
                duration: input.duration ?? DEFAULT_DURATION,
                reminder: input.reminder ?? false,
                repeat: input.repeat ?? NO_REPEAT,
                // Row mark round-trips unchanged unless the input changes it.
                mark: input.mark ?? t.mark,
                mood: input.mood ?? t.mood,
                progress: input.progress ?? t.progress,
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

  /** Toggle completion for one day (defaults to the selected date). */
  const toggleTask = useCallback(
    (id: string, k?: string) => {
      const day = k ?? selectedK;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const doneOn = t.doneOn.includes(day)
            ? t.doneOn.filter((d) => d !== day)
            : [...t.doneOn, day];
          return { ...t, doneOn };
        }),
      );
    },
    [selectedK],
  );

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
  // Editing lives on the full-screen `/edit-task` page. The task id travels
  // through the ROUTE PARAM (not shared state) — shared state set in the same
  // tick as the push can commit after the screen mounts on Android, making
  // the screen see a null target and bounce back home.
  // Recurring tasks render as per-occurrence copies with a `#<date>` suffix
  // (and a single-day start/end) in month views — always edit the canonical
  // base task so its schedule isn't collapsed to one day on save.
  const openEditTask = useCallback(
    (t: Task) => {
      router.push({ pathname: '/edit-task', params: { id: t.id.split('#')[0] } });
    },
    [router],
  );
  const closeSheet = useCallback(() => setSheet({ open: false, task: null }), []);

  const openDetail = useCallback((t: Task) => {
    setDetailTask(t);
  }, []);
  const closeDetail = useCallback(() => setDetailTask(null), []);

  /** Note and timer updates target the canonical base task (recurring copies
   *  share one note / one lifetime total). */
  const baseId = (id: string): string => id.split('#')[0];
  const updateTaskNote = useCallback((id: string, note: string) => {
    const base = baseId(id);
    setTasks((prev) => prev.map((t) => (t.id === base ? { ...t, note: note.trim() ? note : undefined } : t)));
  }, []);

  // ── Countdown session (lives here, NOT in the modal, so the timer keeps
  // running while the modal is closed; the modal just displays it). ──
  const [timerTaskId, setTimerTaskId] = useState<string | null>(null);
  const [timerStart, setTimerStart] = useState<number | null>(null);
  const [timerTimedOut, setTimerTimedOut] = useState(false);

  const startTimer = useCallback((id: string) => {
    const base = baseId(id);
    // A different task is already counting down → just switch sessions (no
    // time is accumulated anywhere anymore).
    setTimerTaskId(base);
    setTimerStart(Date.now());
    setTimerTimedOut(false);
  }, []);

  const stopTimer = useCallback(() => {
    setTimerTaskId(null);
    setTimerStart(null);
    setTimerTimedOut(false);
  }, []);

  // Hidden-timer keeper: completes the countdown at 0 even with the modal
  // closed (Date.now() math means backgrounded time still counts).
  useEffect(() => {
    if (timerTaskId === null || timerStart === null) return;
    const t = setInterval(() => {
      const base = tasks.find((x) => x.id === timerTaskId);
      const dur = (base?.duration ?? 0) * 60;
      if (dur <= 0) return;
      if ((Date.now() - timerStart) / 1000 >= dur) {
        setTimerTaskId(null);
        setTimerStart(null);
        setTimerTimedOut(true);
        showToast("Time's up ✓");
      }
    }, 1000);
    return () => clearInterval(t);
  }, [timerTaskId, timerStart, tasks, showToast]);

  const updateProfile = useCallback((patch: Partial<ProfileSettings>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  /** Subtask CRUD targets the canonical base task (recurring copies share it). */
  const addSubtask = useCallback(
    (id: string, title: string): boolean => {
      const clean = title.trim().slice(0, MAX_TITLE);
      if (!clean) {
        showToast('Name your subtask ✏️');
        return false;
      }
      const base = baseId(id);
      const sub = { id: `s${Date.now()}`, title: clean, done: false };
      setTasks((prev) => prev.map((t) => (t.id === base ? { ...t, subs: [...(t.subs ?? []), sub] } : t)));
      return true;
    },
    [showToast],
  );

  const toggleSubtask = useCallback((id: string, subId: string) => {
    const base = baseId(id);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === base
          ? { ...t, subs: (t.subs ?? []).map((s) => (s.id === subId ? { ...s, done: !s.done } : s)) }
          : t,
      ),
    );
  }, []);

  const deleteSubtask = useCallback((id: string, subId: string) => {
    const base = baseId(id);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === base ? { ...t, subs: (t.subs ?? []).filter((s) => s.id !== subId) } : t,
      ),
    );
  }, []);

  const updateNotifications = useCallback((patch: Partial<NotificationPrefs>) => {
    setNotifications((prev) => ({ ...prev, ...patch }));
  }, []);

  /** Update only a task's row mark; mood clears when a pie fill is picked. */
  const updateTaskMark = useCallback(
    (id: string, patch: { mark: TaskMark; mood?: string; progress?: number }) => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                mark: patch.mark,
                mood: patch.mark === 'mood' ? patch.mood : undefined,
                // Progress sticks around so switching mood → pie keeps the fill.
                progress: patch.progress ?? t.progress,
              }
            : t,
        ),
      );
    },
    [],
  );

  const theme = useMemo<AppTheme>(() => THEMES[themeId], [themeId]);
  const setTheme = useCallback((id: ThemeId) => setThemeId(id), []);
  const setBackground = useCallback((uri: string | null) => setBackgroundState(uri), []);

  /**
   * Replace every data slice from a remote (cloud) snapshot — the pull side
   * of sync. The id counters are reseeded past the adopted set: the remote may
   * carry higher `u{n}`/`c{n}` sequences than this device has minted, and a
   * fresh device must never mint a colliding id next (custom-category ids are
   * bare `c{n}` and collide as a SQLite PRIMARY KEY).
   */
  const replaceAll = useCallback((s: Snapshot) => {
    setTasks(s.tasks);
    setNotes(s.notes);
    setTemplates(s.templates);
    setCustomCategories(s.customCategories);
    setProfile(s.profile);
    setNotifications(s.notifications);
    setThemeId(s.theme);
    setBackgroundState(s.background ?? null);
    // Highest numeric sequence across the adopted ids, per prefix.
    const seq = (ids: string[], prefix: string) => {
      let max = 0;
      for (const id of ids) {
        if (!id.startsWith(prefix)) continue;
        const n = parseInt(id.slice(prefix.length), 10);
        if (!Number.isNaN(n)) max = Math.max(max, n);
      }
      return max;
    };
    const allIds = [...s.tasks, ...s.notes, ...s.templates].map((x) => x.id);
    uidRef.current = Math.max(
      uidRef.current,
      seq(allIds, 'u') + 1,
      seq(allIds, 'n') + 1,
      seq(allIds, 't') + 1,
    );
    catRef.current = Math.max(catRef.current, seq(s.customCategories.map((c) => c.id), 'c') + 1);
    setSyncMeta(s.sync);
  }, []);

  /**
   * Persist a full snapshot to SQLite whenever any data slice changes. Tiny
   * data + local SQLite makes a whole-snapshot rewrite per change sub-ms.
   */
  useEffect(() => {
    persistAll({
      tasks,
      notes,
      templates,
      customCategories,
      profile,
      notifications,
      theme: themeId,
      background,
      sync: syncMeta,
    });
  }, [tasks, notes, templates, customCategories, profile, notifications, themeId, background, syncMeta]);

  const value = useMemo<AppStateValue>(
    () => ({
      selected,
      selectedK,
      todayK,
      viewY,
      viewM,
      monthEvents,
      tasks,
      taskCount: tasks.length,
      notes,
      templates,
      customCategories,
      categories,
      toast,
      sheetOpen,
      editingTask,
      detailTask,
      profile,
      notifications,
      themeId,
      theme,
      setTheme,
      background,
      setBackground,
      syncMeta,
      setSyncMeta,
      syncError,
      setSyncError,
      replaceAll,
      selectDate,
      changeMonth,
      changeWeek,
      jumpToday,
      setViewMonth,
      calendarView,
      setCalendarView,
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
      updateTaskMark,
      openDetail,
      closeDetail,
      updateTaskNote,
      runningTaskId: timerTaskId,
      timerStartedAt: timerStart,
      timerTimedOut,
      startTimer,
      stopTimer,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
    }),
    [
      selected, selectedK, todayK, viewY, viewM, monthEvents, tasks, notes, templates, customCategories, categories,
      toast, sheetOpen, editingTask, detailTask, profile, notifications, themeId, theme, setTheme, background, setBackground,
      syncMeta, setSyncMeta, syncError, setSyncError, replaceAll,
      selectDate, changeMonth, changeWeek, jumpToday, setViewMonth, calendarView, setCalendarView, addTask, editTask, deleteTask, toggleTask, addNote,
      toggleNoteDone, deleteNote, addTemplate, deleteTemplate, applyTemplateToDay, applyTemplateAsNote,
      addCategory, catStyle, dotsFor, covering, showToast, openSheet, openEditTask, closeSheet,
      updateProfile, updateNotifications, updateTaskMark, openDetail, closeDetail, updateTaskNote,
      timerTaskId, timerStart, timerTimedOut, startTimer, stopTimer,
      addSubtask, toggleSubtask, deleteSubtask,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within <AppStateProvider>');
  return ctx;
}
