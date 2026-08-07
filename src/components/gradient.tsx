/**
 * Gradient wrapper around expo-linear-gradient (bundled in Expo Go).
 * `colors` are the exact hex stops; className is passed through so NativeWind
 * layout utilities still apply.
 */
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

interface GradientProps {
  colors: readonly [string, string, ...string[]];
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

export function Gradient({ colors, className, style, children }: GradientProps) {
  return (
    <LinearGradient
      colors={[...colors]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.4, y: 1 }}
      className={className}
      style={style}
    >
      {children}
    </LinearGradient>
  );
}
