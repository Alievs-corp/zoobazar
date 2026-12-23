import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { backdropColors, duration, radius, type BackdropKey } from '../../theme';
import { emphasizedEasing } from './easing';
import { useReducedMotion } from './use-reduced-motion';

const THUMB_SIZE = 56;
const ARC_HEIGHT = 120;
const END_SCALE = 0.25;
const BOUNCE_SCALE = 1.35;

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Flight {
  readonly id: number;
  readonly from: Point;
  readonly to: Point;
  readonly backdrop: BackdropKey;
}

export interface FlyToCartApi {
  readonly targetRef: RefObject<View | null>;
  readonly fly: (origin: RefObject<View | null>, backdrop: BackdropKey) => void;
}

const FlyToCartContext = createContext<FlyToCartApi | null>(null);

function measure(ref: RefObject<View | null>): Promise<Point | null> {
  return new Promise((resolve) => {
    const node = ref.current;
    if (node === null) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      resolve(width === 0 && height === 0 ? null : { x: x + width / 2, y: y + height / 2 });
    });
  });
}

function FlyingThumb({ flight, onDone }: { readonly flight: Flight; readonly onDone: (id: number) => void }) {
  const progress = useSharedValue(0);
  const dx = flight.to.x - flight.from.x;
  const dy = flight.to.y - flight.from.y;

  useEffect(() => {
    progress.value = withTiming(1, { duration: duration.slow, easing: emphasizedEasing }, (finished) => {
      if (finished) scheduleOnRN(onDone, flight.id);
    });
  }, [progress, onDone, flight.id]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p < 0.85 ? 1 : (1 - p) / 0.15,
      transform: [
        { translateX: dx * p },
        { translateY: dy * p - ARC_HEIGHT * 4 * p * (1 - p) },
        { scale: 1 + (END_SCALE - 1) * p },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.thumb,
        {
          left: flight.from.x - THUMB_SIZE / 2,
          top: flight.from.y - THUMB_SIZE / 2,
          backgroundColor: backdropColors[flight.backdrop],
        },
        animatedStyle,
      ]}
    />
  );
}

export function FlyToCartProvider({ children }: { readonly children: ReactNode }) {
  const reduced = useReducedMotion();
  const targetRef = useRef<View | null>(null);
  const [flights, setFlights] = useState<readonly Flight[]>([]);
  const counter = useRef(0);

  const fly = useCallback(
    (origin: RefObject<View | null>, backdrop: BackdropKey) => {
      if (reduced) return;
      void Promise.all([measure(origin), measure(targetRef)]).then(([from, to]) => {
        if (from === null || to === null) return;
        counter.current += 1;
        const id = counter.current;
        setFlights((current) => [...current, { id, from, to, backdrop }]);
      });
    },
    [reduced],
  );

  const done = useCallback((id: number) => {
    setFlights((current) => current.filter((flight) => flight.id !== id));
  }, []);

  const api = useMemo<FlyToCartApi>(() => ({ targetRef, fly }), [fly]);

  return (
    <FlyToCartContext.Provider value={api}>
      {children}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {flights.map((flight) => (
          <FlyingThumb key={flight.id} flight={flight} onDone={done} />
        ))}
      </View>
    </FlyToCartContext.Provider>
  );
}

export function useFlyToCart(): FlyToCartApi {
  const api = useContext(FlyToCartContext);
  if (api === null) throw new Error('useFlyToCart needs a FlyToCartProvider');
  return api;
}

export function BounceOnChange({
  trigger,
  style,
  children,
}: {
  readonly trigger: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    scale.value = withSequence(
      withTiming(BOUNCE_SCALE, { duration: duration.instant }),
      withSpring(1, { damping: 8, stiffness: 240 }),
    );
  }, [trigger, reduced, scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.lg,
  },
});
