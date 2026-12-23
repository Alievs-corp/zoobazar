import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ArrowDown2 } from 'iconsax-react-nativejs';
import { colors, duration, size, spacing } from '../../theme';
import { standardEasing } from './easing';
import { useReducedMotion } from './use-reduced-motion';

const OPEN_DEG = 180;

export interface AccordionProps {
  readonly title: ReactNode;
  readonly label: string;
  readonly children: ReactNode;
}

export function Accordion({ title, label, children }: AccordionProps) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const rotation = useSharedValue(0);

  useEffect(() => {
    const target = open ? OPEN_DEG : 0;
    rotation.value = reduced ? target : withTiming(target, { duration: duration.base, easing: standardEasing });
  }, [open, reduced, rotation]);

  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));
  const layout = reduced ? undefined : LinearTransition.duration(duration.base).easing(standardEasing);

  return (
    <Animated.View layout={layout} style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={styles.head}
      >
        <View style={styles.title}>{title}</View>
        <Animated.View style={chevronStyle}>
          <ArrowDown2 size={size.iconMd} color={colors.ink} variant="Linear" />
        </Animated.View>
      </Pressable>
      {open ? (
        <Animated.View
          entering={reduced ? undefined : FadeIn.duration(duration.base).easing(standardEasing)}
          exiting={reduced ? undefined : FadeOut.duration(duration.fast).easing(standardEasing)}
        >
          {children}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  section: { borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: spacing[3], gap: spacing[2] },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: size.touchTarget },
  title: { flex: 1 },
});
