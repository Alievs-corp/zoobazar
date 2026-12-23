import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration } from '../../theme';
import { standardEasing } from './easing';
import { useReducedMotion } from './use-reduced-motion';

const TRAVEL = 12;

export function rollOffset(previous: number, next: number): number {
  if (next === previous) return 0;
  return next > previous ? TRAVEL : -TRAVEL;
}

export interface RollNumberProps {
  readonly value: number;
  readonly style?: StyleProp<TextStyle>;
}

export function RollNumber({ value, style }: RollNumberProps) {
  const reduced = useReducedMotion();
  const previous = useRef(value);
  const offset = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    const from = rollOffset(previous.current, value);
    previous.current = value;
    if (from === 0 || reduced) return;
    offset.value = from;
    opacity.value = 0;
    offset.value = withTiming(0, { duration: duration.fast, easing: standardEasing });
    opacity.value = withTiming(1, { duration: duration.fast, easing: standardEasing });
  }, [value, reduced, offset, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: offset.value }],
  }));

  return (
    <View style={styles.clip}>
      <Animated.Text style={[style, animatedStyle]} accessibilityLiveRegion="polite">
        {String(value)}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
