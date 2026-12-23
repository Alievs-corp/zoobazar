import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { celebrationMode } from '../../lib/celebrations';
import { colors } from '../../theme';
import { useReducedMotionSetting } from './use-reduced-motion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const CHECK_MS = 600;
const BURST_MS = 1100;
const PIECES = 24;
const SPREAD = 150;
const FALL = 120;
const BOX = 120;
const PATH_LENGTH = 43;
const CHECK_PATH = 'M32 62 L52 82 L90 40';

const CONFETTI_COLORS: readonly string[] = [
  colors.orange500,
  colors.yellow400,
  colors.sky500,
  colors.pink500,
  colors.purple500,
];

interface Piece {
  readonly angle: number;
  readonly distance: number;
  readonly size: number;
  readonly color: string;
}

function buildPieces(): readonly Piece[] {
  return Array.from({ length: PIECES }, (_, index) => ({
    angle: (index / PIECES) * Math.PI * 2,
    distance: SPREAD * (0.55 + ((index * 37) % 10) / 20),
    size: 6 + (index % 3) * 3,
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length] ?? colors.orange500,
  }));
}

function ConfettiPiece({ piece, burst }: { readonly piece: Piece; readonly burst: { value: number } }) {
  const style = useAnimatedStyle(() => {
    const p = burst.value;
    return {
      opacity: p < 0.7 ? 1 : (1 - p) / 0.3,
      transform: [
        { translateX: Math.cos(piece.angle) * piece.distance * p },
        { translateY: Math.sin(piece.angle) * piece.distance * p + FALL * p * p },
        { rotate: `${piece.angle * 180 * p}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.piece,
        { width: piece.size, height: piece.size * 1.6, backgroundColor: piece.color },
        style,
      ]}
    />
  );
}

export interface CelebrationProps {
  readonly size?: number;
  readonly firstView?: boolean;
}

export function Celebration({ size = BOX, firstView = true }: CelebrationProps) {
  const mode = celebrationMode(useReducedMotionSetting(), firstView);
  const draw = useSharedValue(mode === 'static' ? 1 : 0);
  const burst = useSharedValue(0);
  const started = useRef(false);
  const pieces = useMemo(buildPieces, []);

  useEffect(() => {
    if (mode === 'pending' || started.current) return;
    started.current = true;
    if (firstView) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (mode === 'static') {
      draw.value = 1;
      return;
    }
    draw.value = withTiming(1, { duration: CHECK_MS, easing: Easing.out(Easing.cubic) });
    burst.value = withDelay(CHECK_MS / 2, withTiming(1, { duration: BURST_MS, easing: Easing.out(Easing.quad) }));
  }, [mode, firstView, draw, burst]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: PATH_LENGTH * 2 * (1 - draw.value) }));

  return (
    <View style={[styles.box, { width: size, height: size }]}>
      {mode === 'animated' ? (
        <View style={styles.origin} pointerEvents="none">
          {pieces.map((piece, index) => (
            <ConfettiPiece key={index} piece={piece} burst={burst} />
          ))}
        </View>
      ) : null}
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Circle cx="60" cy="60" r="56" fill={colors.success} />
        <AnimatedPath
          d={CHECK_PATH}
          stroke={colors.white}
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          strokeDasharray={PATH_LENGTH * 2}
          animatedProps={animatedProps}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  origin: { position: 'absolute', left: '50%', top: '50%' },
  piece: { position: 'absolute' },
});
