/**
 * Global toast. Fades/slides in when a message is set, keeps the last message
 * visible while fading out, and sits just above the bottom nav.
 */
import { Animated, View } from 'react-native';
import { Text } from '@/components/text';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '@/hooks/use-app-state';

export function Toast() {
  const { toast } = useAppState();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      setShown(toast);
      Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    } else if (shown) {
      Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
    }
  }, [toast, shown, anim]);

  if (!shown) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute left-0 right-0 items-center z-50"
      style={{ bottom: 110 + insets.bottom }}
    >
      <Animated.View
        className="bg-slate-800/95 px-4 py-2.5 rounded-full shadow-xl max-w-[88%]"
        style={{ opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}
      >
        <Text className="text-white text-[13px] font-bold" numberOfLines={1}>{shown}</Text>
      </Animated.View>
    </View>
  );
}
