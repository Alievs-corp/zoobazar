import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useReducedMotion } from './use-reduced-motion';

const AMPLITUDE_DEG = 2;
const HALF_LOOP_MS = 2000;

export interface WobbleProps {
  readonly baseDeg?: number;
  readonly paused?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function Wobble({ baseDeg = 0, paused = false, style, children }: WobbleProps) {
  const reduced = useReducedMotion();
  const swing = useSharedValue(-AMPLITUDE_DEG);
  const still = reduced || paused;

  useEffect(() => {
    if (still) {
      cancelAnimation(swing);
      swing.value = 0;
      return;
    }
    swing.value = -AMPLITUDE_DEG;
    swing.value = withRepeat(
      withTiming(AMPLITUDE_DEG, { duration: HALF_LOOP_MS, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    return () => cancelAnimation(swing);
  }, [still, swing]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${baseDeg + swing.value}deg` }],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
