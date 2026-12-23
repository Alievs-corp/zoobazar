import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type TextStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { MARQUEE_LOOP_MS } from '../../content/constants';
import { radius, spacing } from '../../theme';
import { useReducedMotion } from './use-reduced-motion';

const REPEATS = 3;

export interface MarqueeProps {
  readonly items: readonly string[];
  readonly textStyle: TextStyle;
  readonly dotColor: string;
  readonly loopMs?: number;
  readonly reverse?: boolean;
}

function Strip({ items, textStyle, dotColor }: Pick<MarqueeProps, 'items' | 'textStyle' | 'dotColor'>) {
  const entries: string[] = [];
  for (let repeat = 0; repeat < REPEATS; repeat += 1) entries.push(...items);
  return (
    <View style={styles.strip}>
      {entries.map((item, index) => (
        <View key={`${item}-${index}`} style={styles.entry}>
          <Text style={textStyle}>{item}</Text>
          <View style={[styles.dot, { backgroundColor: dotColor }]} />
        </View>
      ))}
    </View>
  );
}

export function Marquee({ items, textStyle, dotColor, loopMs = MARQUEE_LOOP_MS, reverse = false }: MarqueeProps) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const offset = useSharedValue(0);

  useEffect(() => {
    if (reduced || width === 0) {
      cancelAnimation(offset);
      offset.value = 0;
      return;
    }
    offset.value = reverse ? -width : 0;
    offset.value = withRepeat(
      withTiming(reverse ? 0 : -width, { duration: loopMs, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(offset);
  }, [reduced, width, loopMs, reverse, offset]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <ScrollView horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} style={styles.clip}>
      <Animated.View style={[styles.track, animatedStyle]}>
        <View onLayout={onLayout}>
          <Strip items={items} textStyle={textStyle} dotColor={dotColor} />
        </View>
        <Strip items={items} textStyle={textStyle} dotColor={dotColor} />
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  track: { flexDirection: 'row' },
  strip: { flexDirection: 'row', alignItems: 'center' },
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], paddingRight: spacing[4] },
  dot: { width: spacing[1], height: spacing[1], borderRadius: radius.full },
});
