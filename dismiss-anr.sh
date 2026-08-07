#!/bin/bash
# Keep tapping "Wait" on ANR dialogs until Expo Go has window focus.
SDK="${LOCALAPPDATA}/Android/Sdk"
ADB="$SDK/platform-tools/adb.exe"

for i in $(seq 1 12); do
  FOCUS=$("$ADB" shell "dumpsys window | grep mCurrentFocus" | tr -d '\r')
  echo "[$i] $FOCUS"
  case "$FOCUS" in
    *host.exp.exponent*)
      echo "EXPO GO HAS FOCUS"
      exit 0
      ;;
    *"Not Responding"*)
      "$ADB" shell "rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml" >/dev/null 2>&1
      B=$("$ADB" shell cat /sdcard/ui.xml 2>/dev/null | tr '<' '\n' | grep 'text="Wait"' | grep -oE '\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]' | head -1)
      if [ -n "$B" ]; then
        C=$(echo "$B" | grep -oE '[0-9]+')
        set -- $C
        X=$(( ( $1 + $3 ) / 2 ))
        Y=$(( ( $2 + $4 ) / 2 ))
        "$ADB" shell input tap $X $Y
        echo "  -> tapped Wait at $X,$Y"
      else
        "$ADB" shell input keyevent 4
        echo "  -> no Wait button, pressed back"
      fi
      ;;
    *)
      "$ADB" shell input keyevent 4
      echo "  -> no dialog, back"
      ;;
  esac
  sleep 3
done

echo '--- final ---'
"$ADB" shell "dumpsys window | grep -E 'mCurrentFocus|mFocusedApp'" | tr -d '\r'
