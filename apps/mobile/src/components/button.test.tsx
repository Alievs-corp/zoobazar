import type { ReactElement } from 'react';
import { PillButton } from './button';

jest.mock('./motion', () => ({
  PressableScale: function PressableScale() {
    return null;
  },
}));

interface PressableProps {
  readonly children: ReactElement<{ readonly collapsable?: boolean }>;
}

function staticSurface(disabled: boolean) {
  const button = PillButton({ label: 'Pay', onPress: () => undefined, animated: false, disabled }) as ReactElement<PressableProps>;
  return button.props.children;
}

describe('PillButton without animation', () => {
  it.each([true, false])('keeps its label in one native container when disabled is %s', (disabled) => {
    expect(staticSurface(disabled).props.collapsable).toBe(false);
  });
});
