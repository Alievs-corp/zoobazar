import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors, radius as radii } from '../../theme';
import { standardEasing } from './easing';
import { useReducedMotion } from './use-reduced-motion';

const SHIMMER_MS = 1200;
const CROSS_FADE_MS = 200;

export interface SkeletonProps {
  readonly width?: DimensionValue;
  readonly height: number;
  readonly radius?: number;
  readonly style?: StyleProp<ViewStyle>;
}

export function Skeleton({ width = '100%', height, radius = radii.md, style }: SkeletonProps) {
  const reduced = useReducedMotion();
  const [span, setSpan] = useState(0);
  const sweep = useSharedValue(-1);

  useEffect(() => {
    if (reduced || span === 0) {
      cancelAnimation(sweep);
      sweep.value = -1;
      return;
    }
    sweep.value = withRepeat(withTiming(1, { duration: SHIMMER_MS, easing: standardEasing }), -1, false);
    return () => cancelAnimation(sweep);
  }, [reduced, span, sweep]);

  const shimmer = useAnimatedStyle(() => ({ transform: [{ translateX: sweep.value * span }] }));

  const onLayout = (event: LayoutChangeEvent) => setSpan(event.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} style={[styles.base, { width, height, borderRadius: radius }, style]}>
      <Animated.View style={[styles.shimmer, shimmer]} />
    </View>
  );
}

export function FadeIn({ children, style }: { readonly children: ReactNode; readonly style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    opacity.value = reduced ? 1 : withTiming(1, { duration: CROSS_FADE_MS, easing: standardEasing });
  }, [reduced, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  base: { backgroundColor: colors.border, overflow: 'hidden' },
  shimmer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.white,
    opacity: 0.5,
  },
});
