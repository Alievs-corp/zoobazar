import { useEffect, useRef, type ReactNode } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { duration } from '../../theme';
import { standardEasing } from './easing';
import { useReducedMotion } from './use-reduced-motion';

const PEAK_SCALE = 1.15;

export function PulseOnActive({ active, children }: { readonly active: boolean; readonly children: ReactNode }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const previous = useRef(active);

  useEffect(() => {
    const becameActive = active && !previous.current;
    previous.current = active;
    if (!becameActive || reduced) return;
    scale.value = withSequence(
      withTiming(PEAK_SCALE, { duration: duration.instant, easing: standardEasing }),
      withTiming(1, { duration: duration.fast, easing: standardEasing }),
    );
  }, [active, reduced, scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}
