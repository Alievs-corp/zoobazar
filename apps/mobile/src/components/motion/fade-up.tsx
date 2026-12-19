import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { duration, staggerDelay, STAGGER_STEP } from '../../theme';
import { standardEasing } from './easing';
import { useReducedMotion } from './use-reduced-motion';

const DISTANCE = 16;

export interface FadeUpProps {
  readonly index?: number;
  readonly step?: number;
  readonly enabled?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function FadeUp({ index = 0, step = STAGGER_STEP, enabled = true, style, children }: FadeUpProps) {
  const reduced = useReducedMotion();
  const active = enabled && !reduced;
  const progress = useSharedValue(active ? 0 : 1);
  const delay = staggerDelay(index, step);

  useEffect(() => {
    if (!active) {
      progress.value = 1;
      return;
    }
    progress.value = withDelay(delay, withTiming(1, { duration: duration.slow, easing: standardEasing }));
  }, [active, delay, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * DISTANCE }],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
