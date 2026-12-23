import { Easing } from 'react-native-reanimated';
import { easing } from '../../theme';

const [sx1, sy1, sx2, sy2] = easing.standard;
const [ex1, ey1, ex2, ey2] = easing.emphasized;

export const standardEasing = Easing.bezier(sx1, sy1, sx2, sy2);

export const emphasizedEasing = Easing.bezier(ex1, ey1, ex2, ey2);
