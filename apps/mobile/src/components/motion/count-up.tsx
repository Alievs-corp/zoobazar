import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, radius } from '../../theme';
import { useReducedMotion } from './use-reduced-motion';

const COUNT_MS = 800;

export interface CountUpProps {
  readonly to: number;
  readonly format: (value: number) => string;
  readonly style?: StyleProp<TextStyle>;
}

export function CountUp({ to, format, style }: CountUpProps) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  const [value, setValue] = useState(reduced ? to : 0);

  useEffect(() => {
    if (reduced) {
      setValue(to);
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, { duration: COUNT_MS, easing: Easing.out(Easing.cubic) });
  }, [to, reduced, progress]);

  useAnimatedReaction(
    () => Math.round(progress.value * to),
    (next, previous) => {
      if (next !== previous) scheduleOnRN(setValue, next);
    },
    [to],
  );

  return <Text style={style}>{format(value)}</Text>;
}

export interface ProgressBarProps {
  readonly ratio: number;
  readonly height?: number;
  readonly fill?: string;
  readonly track?: string;
}

export function ProgressBar({ ratio, height = 8, fill = colors.orange500, track = colors.border }: ProgressBarProps) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(reduced ? ratio : 0);

  useEffect(() => {
    scale.value = reduced ? ratio : withTiming(ratio, { duration: COUNT_MS, easing: Easing.out(Easing.cubic) });
  }, [ratio, reduced, scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: scale.value }] }));

  return (
    <View style={[styles.track, { height, backgroundColor: track }]}>
      <Animated.View style={[styles.fill, { backgroundColor: fill }, animatedStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', borderRadius: radius.full, overflow: 'hidden' },
  fill: { ...StyleSheet.absoluteFill, transformOrigin: 'left center', borderRadius: radius.full },
});
