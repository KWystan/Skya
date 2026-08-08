import { useEffect } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { HomeScreen } from '@/screens/home';
import { useAppState } from '@/hooks/use-app-state';

export default function HomeRoute() {
  const { selectDate } = useAppState();
  const { d } = useLocalSearchParams<{ d?: string }>();

  // Deep link from a notification tap: `/?d=YYYY-MM-DD` selects that date.
  useEffect(() => {
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      selectDate(d);
    }
  }, [d, selectDate]);

  return <HomeScreen />;
}
