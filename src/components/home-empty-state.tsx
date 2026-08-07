/**
 * Home dashboard empty state: shown when the user has no tasks at all. A tall
 * centered space below the week strip holding the static home-page illustration
 * (`assets/home-page-animated.svg`, SMIL animation stripped at generate time —
 * see `scripts/embed-home-animated.mjs`) wrapped in a gentle floating motion.
 */
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import { HOME_PAGE_XML } from '@/utils/home-page-animated.generated';

export function HomeEmptyState() {
  const float = useSharedValue(0);

  useEffect(() => {
    float.value = withRepeat(
      withTiming(-14, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [float]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: float.value }],
  }));

  return (
    <View
      className="items-center justify-center min-h-[360px] py-12"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={floatStyle}>
        <SvgXml xml={HOME_PAGE_XML} width={240} height={240} />
      </Animated.View>
    </View>
  );
}
