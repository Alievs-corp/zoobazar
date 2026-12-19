import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Dimensions, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  Extrapolation,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../../theme';
import { emphasizedEasing, standardEasing } from './easing';
import { useReducedMotion } from './use-reduced-motion';

const OPEN_MS = 320;
const CLOSE_MS = 220;
const BACKDROP_OPACITY = 0.4;
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 900;
const GRABBER_WIDTH = 40;
const GRABBER_HEIGHT = 4;

export interface SheetProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly closeLabel: string;
  readonly children: ReactNode;
}

export function Sheet({ visible, onClose, closeLabel, children }: SheetProps) {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const travel = useSharedValue(Dimensions.get('window').height);
  const dragged = useSharedValue(0);
  const height = useSharedValue(Dimensions.get('window').height);

  const finishClose = useCallback(() => {
    setMounted(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      dragged.value = 0;
      travel.value = reduced
        ? 0
        : withTiming(0, { duration: OPEN_MS, easing: emphasizedEasing });
      return;
    }
    if (!mounted) return;
    travel.value = withTiming(
      height.value,
      { duration: reduced ? 0 : CLOSE_MS, easing: standardEasing },
      (finished) => {
        if (finished) scheduleOnRN(setMounted, false);
      },
    );
  }, [visible, reduced, mounted, travel, dragged, height]);

  const dismiss = useCallback(() => {
    travel.value = withTiming(
      height.value,
      { duration: reduced ? 0 : CLOSE_MS, easing: standardEasing },
      (finished) => {
        if (finished) scheduleOnRN(finishClose);
      },
    );
  }, [travel, height, reduced, finishClose]);

  const pan = Gesture.Pan()
    .onUpdate((event) => {
      dragged.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (dragged.value > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
        travel.value = dragged.value;
        dragged.value = 0;
        travel.value = withTiming(
          height.value,
          { duration: CLOSE_MS, easing: standardEasing },
          (finished) => {
            if (finished) scheduleOnRN(finishClose);
          },
        );
        return;
      }
      dragged.value = withSpring(0, { damping: 20, stiffness: 220 });
    });

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: travel.value + dragged.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(travel.value + dragged.value, [0, height.value], [BACKDROP_OPACITY, 0], Extrapolation.CLAMP),
  }));

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={dismiss}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} style={styles.fill} onPress={dismiss} />
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View
            onLayout={(event) => {
              height.value = event.nativeEvent.layout.height;
            }}
            style={[styles.panel, { paddingBottom: insets.bottom + spacing[4] }, panelStyle]}
          >
            <View style={styles.grabber} />
            {children}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.black },
  fill: { flex: 1 },
  panel: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing[3],
    paddingHorizontal: spacing[4],
    ...shadow.sheet,
  },
  grabber: {
    alignSelf: 'center',
    width: GRABBER_WIDTH,
    height: GRABBER_HEIGHT,
    borderRadius: radius.full,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing[3],
  },
});
