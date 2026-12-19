export type GalleryGroup = 'foundations' | 'components' | 'motion';

export interface GallerySection {
  readonly id: string;
  readonly group: GalleryGroup;
  readonly spec: string;
  readonly covers: readonly string[];
}

export const GALLERY_SECTIONS = [
  { id: 'colours', group: 'foundations', spec: 'Colour', covers: ['colors'] },
  { id: 'typography', group: 'foundations', spec: 'Typography', covers: ['typography'] },
  { id: 'primaryButton', group: 'components', spec: 'Primary button', covers: ['PillButton'] },
  { id: 'orangeButton', group: 'components', spec: 'Orange button', covers: ['PillButton'] },
  { id: 'pillChip', group: 'components', spec: 'Pill chip', covers: ['Chip'] },
  { id: 'productTile', group: 'components', spec: 'Product tile', covers: ['ProductTile', 'PriceBadge'] },
  { id: 'card', group: 'components', spec: 'Card', covers: ['Card'] },
  { id: 'badge', group: 'components', spec: 'Badge', covers: ['CartBadge', 'BounceOnChange'] },
  { id: 'input', group: 'components', spec: 'Input', covers: ['TextField'] },
  { id: 'sheet', group: 'components', spec: 'Sheet', covers: ['Sheet'] },
  { id: 'stepper', group: 'components', spec: 'Quantity stepper', covers: ['QuantityStepper'] },
  { id: 'fadeUp', group: 'motion', spec: 'FadeUp', covers: ['FadeUp'] },
  { id: 'pressFeedback', group: 'motion', spec: 'Press feedback', covers: ['PressableScale'] },
  { id: 'marquee', group: 'motion', spec: 'Marquee strip', covers: ['Marquee', 'MarqueeStrips'] },
  { id: 'tabSwitch', group: 'motion', spec: 'Tab switch', covers: ['PulseOnActive'] },
  { id: 'wobble', group: 'motion', spec: 'Product tile sticker wobble', covers: ['Wobble'] },
  { id: 'skeleton', group: 'motion', spec: 'Skeleton to content', covers: ['Skeleton', 'FadeIn'] },
  { id: 'countUp', group: 'motion', spec: 'Count-up', covers: ['CountUp', 'ProgressBar'] },
  { id: 'celebration', group: 'motion', spec: 'Order confirmed', covers: ['Celebration'] },
  { id: 'cartLine', group: 'motion', spec: 'Cart line', covers: ['RollNumber', 'CollapseItem'] },
  { id: 'accordion', group: 'motion', spec: 'Accordion', covers: ['Accordion'] },
  { id: 'parallax', group: 'motion', spec: 'Page-level parallax', covers: ['ParallaxScrollView', 'ParallaxLayer'] },
] as const satisfies readonly GallerySection[];

export type GallerySectionId = (typeof GALLERY_SECTIONS)[number]['id'];

export const GALLERY_GROUPS: readonly GalleryGroup[] = ['foundations', 'components', 'motion'];
