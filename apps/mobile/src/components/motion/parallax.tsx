import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, View, type ScrollViewProps } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useReducedMotion } from './use-reduced-motion';

export const PARALLAX_FACTOR = 0.5;

export function parallaxOffset(scrollY: number, factor?: number): number {
  'worklet';
  return scrollY > 0 ? scrollY * (factor ?? PARALLAX_FACTOR) : 0;
}

const ScrollOffsetContext = createContext<SharedValue<number> | null>(null);

export interface ParallaxScrollViewProps extends Omit<ScrollViewProps, 'onScroll' | 'scrollEventThrottle'> {
  readonly children: ReactNode;
}

export function ParallaxScrollView({ children, ...rest }: ParallaxScrollViewProps) {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  return (
    <ScrollOffsetContext.Provider value={scrollY}>
      <Animated.ScrollView {...rest} onScroll={onScroll} scrollEventThrottle={16}>
        {children}
      </Animated.ScrollView>
    </ScrollOffsetContext.Provider>
  );
}

export interface ParallaxLayerProps {
  readonly height: number;
  readonly children: ReactNode;
}

export function ParallaxLayer({ height, children }: ParallaxLayerProps) {
  const reduced = useReducedMotion();
  const scrollY = useContext(ScrollOffsetContext);
  const fallback = useSharedValue(0);
  const source = scrollY ?? fallback;
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reduced ? 0 : parallaxOffset(source.value) }],
  }));
  return (
    <View style={[styles.clip, { height }]}>
      <Animated.View style={animatedStyle}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
