/**
 * Calendar screen: the fixed month selector on top, with the scrollable
 * month-length calendar grid below. The selector is kept out of the scroll so
 * its popover can overlay the cards without being clipped. The week-long bar
 * lives on the Home dashboard — this tab is month-focused.
 */
import { ScrollView, View } from 'react-native';
import { MonthSelector } from './month-selector';
import { CalendarGrid } from './calendar-grid';

export function CalendarScreen() {
  return (
    <View className="flex-1 px-4">
      <MonthSelector />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-[150px]">
        <View className="mt-3">
          <CalendarGrid />
        </View>
      </ScrollView>
    </View>
  );
}
