import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import { duration } from '../../theme';
import { standardEasing } from './easing';
import { useReducedMotion } from './use-reduced-motion';

const REDUCED_FADE_MS = 150;

export interface CollapseItemProps {
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function CollapseItem({ style, children }: CollapseItemProps) {
  const reduced = useReducedMotion();
  const exiting = FadeOut.duration(reduced ? REDUCED_FADE_MS : duration.fast).easing(standardEasing);
  const layout = reduced ? undefined : LinearTransition.duration(duration.base).easing(standardEasing);
  return (
    <Animated.View style={style} exiting={exiting} layout={layout}>
      {children}
    </Animated.View>
  );
}
