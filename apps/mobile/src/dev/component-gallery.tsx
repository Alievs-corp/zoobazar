import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Stack } from 'expo-router';
import { Bag2, Home2 } from 'iconsax-react-nativejs';
import { Band } from '../components/band';
import { Chip, PillButton } from '../components/button';
import { ImageBackdrop } from '../components/image-backdrop';
import { Card } from '../components/card';
import { CartBadge } from '../components/cart-badge';
import { MarqueeStrips } from '../components/home/marquee-strips';
import {
  Accordion,
  BounceOnChange,
  Celebration,
  CollapseItem,
  CountUp,
  FadeIn,
  FadeUp,
  ParallaxLayer,
  ParallaxScrollView,
  PressableScale,
  ProgressBar,
  Sheet,
  Skeleton,
  Wobble,
} from '../components/motion';
import { PulseOnActive } from '../components/motion/pulse';
import { PriceBadge } from '../components/price-badge';
import { ProductTile } from '../components/product-tile';
import { QuantityStepper } from '../components/quantity-stepper';
import {
  Body,
  BodyStrong,
  CardTitle,
  Display,
  DisplayLg,
  DisplaySm,
  DisplayXl,
  Label,
  Meta,
  Script,
  ScriptLg,
  Title,
} from '../components/text';
import { TextField } from '../components/text-field';
import { MOCK_SUMMARIES } from '../content/products';
import { useT, type Translate } from '../lib/i18n';
import { formatMoney } from '../lib/money';
import { colors, radius, size, spacing, typography, type TextRole } from '../theme';
import { GALLERY_GROUPS, GALLERY_SECTIONS, type GallerySectionId } from './gallery-sections';

const SKELETON_MS = 1200;
const SHELF_SHARE = 0.74;
const SWATCH = 40;
const DEMO_RATIO = 0.62;
const DEMO_PERCENT = 25;

interface DemoProps {
  readonly t: Translate;
  readonly replay: number;
}

const COLOUR_ENTRIES = Object.entries(colors) as readonly (readonly [string, string])[];

const TYPE_SAMPLES: readonly (readonly [TextRole, ComponentType<{ readonly children: ReactNode }>])[] = [
  ['displayXl', DisplayXl],
  ['displayLg', DisplayLg],
  ['display', Display],
  ['displaySm', DisplaySm],
  ['title', Title],
  ['cardTitle', CardTitle],
  ['body', Body],
  ['bodyStrong', BodyStrong],
  ['label', Label],
  ['meta', Meta],
  ['script', Script],
  ['scriptLg', ScriptLg],
];

function Row({ children }: { readonly children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

function ColoursDemo() {
  return (
    <View style={styles.swatches}>
      {COLOUR_ENTRIES.map(([name, value]) => (
        <View key={name} style={styles.swatchEntry}>
          <View style={[styles.swatch, { backgroundColor: value }]} />
          <View style={styles.swatchText}>
            <Label numberOfLines={1}>{name}</Label>
            <Meta numberOfLines={1}>{value}</Meta>
          </View>
        </View>
      ))}
    </View>
  );
}

function TypographyDemo({ t }: DemoProps) {
  return (
    <View style={styles.stack}>
      {TYPE_SAMPLES.map(([role, Sample]) => (
        <View key={role} style={styles.typeEntry}>
          <Meta>{role}</Meta>
          <Sample>{t('typeSample')}</Sample>
        </View>
      ))}
    </View>
  );
}

function PrimaryButtonDemo({ t }: DemoProps) {
  const [busy, setBusy] = useState(false);
  return (
    <View style={styles.stack}>
      <PillButton label={t('shopNow')} arrow onPress={() => setBusy((current) => !current)} />
      <PillButton label={t('shopNow')} busy={busy} onPress={() => setBusy(false)} />
      <PillButton label={t('shopNow')} disabled onPress={() => undefined} />
      <PillButton label={t('shopNow')} variant="outline" onPress={() => undefined} />
      <Band color={colors.ink} style={styles.innerBand}>
        <PillButton label={t('shopNow')} variant="white" arrow onPress={() => undefined} />
      </Band>
    </View>
  );
}

function OrangeButtonDemo({ t }: DemoProps) {
  return (
    <View style={styles.stack}>
      <Band color={colors.cream} style={styles.innerBand}>
        <PillButton label={t('shopNow')} variant="orange" arrow onPress={() => undefined} />
      </Band>
      <Band color={colors.charcoal} style={styles.innerBand}>
        <PillButton label={t('shopNow')} variant="orange" onPress={() => undefined} />
      </Band>
    </View>
  );
}

function PillChipDemo({ t }: DemoProps) {
  const pets = ['ALL', 'CAT', 'DOG', 'BIRD'] as const;
  const [selected, setSelected] = useState<(typeof pets)[number]>('ALL');
  return (
    <View style={styles.stack}>
      <Row>
        {pets.map((pet) => (
          <Chip key={pet} label={t(`pet.${pet}`)} selected={selected === pet} onPress={() => setSelected(pet)} />
        ))}
      </Row>
      <Row>
        <Chip label={t('pet.FISH')} tone="soft" onPress={() => undefined} />
        <Chip label={t('pet.SMALL')} tone="soft" onPress={() => undefined} />
      </Row>
    </View>
  );
}

function ProductTileDemo() {
  const { width } = useWindowDimensions();
  const content = width - spacing[4] * 2;
  const gridWidth = Math.floor((content - spacing[3]) / 2);
  const [shelf, left, right] = MOCK_SUMMARIES;
  if (shelf === undefined || left === undefined || right === undefined) return null;
  return (
    <View style={styles.stack}>
      <ProductTile product={shelf} width={Math.round(width * SHELF_SHARE)} variant="shelf" />
      <Row>
        <ProductTile product={left} width={gridWidth} variant="grid" />
        <ProductTile product={right} width={gridWidth} variant="grid" />
      </Row>
    </View>
  );
}

function CardDemo({ t }: DemoProps) {
  return (
    <Card>
      <CardTitle>{t('cardTitle')}</CardTitle>
      <Body tone="muted">{t('cardBody')}</Body>
    </Card>
  );
}

function BadgeDemo({ t }: DemoProps) {
  const [count, setCount] = useState(3);
  return (
    <Row>
      <View style={styles.iconBox}>
        <Bag2 size={size.iconMd} color={colors.ink} variant="Linear" />
        <CartBadge count={count} />
      </View>
      <View style={styles.iconBox}>
        <Bag2 size={size.iconMd} color={colors.ink} variant="Linear" />
        <CartBadge count={120} />
      </View>
      <BounceOnChange trigger={count}>
        <PillButton label={t('addOne')} variant="outline" onPress={() => setCount((current) => current + 1)} />
      </BounceOnChange>
    </Row>
  );
}

function InputDemo({ t }: DemoProps) {
  const [value, setValue] = useState('');
  return (
    <View style={styles.stack}>
      <TextField label={t('inputLabel')} placeholder={t('inputPlaceholder')} value={value} onChangeText={setValue} />
      <TextField label={t('inputLabel')} value={t('inputInvalid')} error={t('inputError')} editable={false} />
    </View>
  );
}

function SheetDemo({ t }: DemoProps) {
  const [visible, setVisible] = useState(false);
  const common = useT('common');
  return (
    <>
      <PillButton label={t('openSheet')} onPress={() => setVisible(true)} />
      <Sheet visible={visible} onClose={() => setVisible(false)} closeLabel={common('close')}>
        <View style={styles.sheetBody}>
          <Title>{t('sheetTitle')}</Title>
          <Body tone="muted">{t('sheetBody')}</Body>
          <PillButton label={common('close')} onPress={() => setVisible(false)} />
        </View>
      </Sheet>
    </>
  );
}

function StepperDemo() {
  const [value, setValue] = useState(1);
  return <QuantityStepper value={value} onChange={setValue} />;
}

function FadeUpDemo({ t, replay }: DemoProps) {
  return (
    <View key={replay} style={styles.stack}>
      <FadeUp index={0}>
        <DisplaySm>{t('typeSample')}</DisplaySm>
      </FadeUp>
      <FadeUp index={1}>
        <Body>{t('cardBody')}</Body>
      </FadeUp>
      <FadeUp index={2}>
        <PillButton label={t('shopNow')} arrow onPress={() => undefined} />
      </FadeUp>
    </View>
  );
}

function PressFeedbackDemo({ t }: DemoProps) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={t('pressMe')} haptic onPress={() => undefined}>
      <Card>
        <CardTitle>{t('pressMe')}</CardTitle>
      </Card>
    </PressableScale>
  );
}

function MarqueeDemo() {
  const home = useT('home.fallback');
  return (
    <MarqueeStrips
      dark={[home('marquee1'), home('marquee2'), home('marquee3'), home('marquee4')]}
      blue={[home('marqueeBlue1'), home('marqueeBlue2'), home('marqueeBlue3')]}
    />
  );
}

function TabSwitchDemo() {
  const tabs = useT('tabs');
  const [active, setActive] = useState(false);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={tabs('home')}
      accessibilityState={{ selected: active }}
      onPress={() => setActive((current) => !current)}
      style={styles.tab}
    >
      <PulseOnActive active={active}>
        <Home2 size={size.iconMd} color={active ? colors.ink : colors.stone} variant={active ? 'Bold' : 'Linear'} />
      </PulseOnActive>
      <Text style={[active ? typography.tabActive : typography.tab, { color: active ? colors.ink : colors.stone }]}>
        {tabs('home')}
      </Text>
    </Pressable>
  );
}

function WobbleDemo({ t }: DemoProps) {
  const price = formatMoney(MOCK_SUMMARIES[0]?.price ?? '0');
  return (
    <Row>
      <Wobble>
        <PriceBadge label={price} />
      </Wobble>
      <Wobble baseDeg={-4}>
        <Script>{t('scriptSample')}</Script>
      </Wobble>
    </Row>
  );
}

function SkeletonDemo({ t, replay }: DemoProps) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), SKELETON_MS);
    return () => clearTimeout(timer);
  }, [replay]);
  if (loading) {
    return (
      <View style={styles.stack}>
        <Skeleton height={spacing[6]} width="60%" />
        <Skeleton height={spacing[16]} radius={radius.xl} />
      </View>
    );
  }
  return (
    <FadeIn>
      <Card>
        <CardTitle>{t('cardTitle')}</CardTitle>
        <Body tone="muted">{t('cardBody')}</Body>
      </Card>
    </FadeIn>
  );
}

function CountUpDemo({ replay }: DemoProps) {
  const product = useT('product');
  return (
    <View key={replay} style={styles.stack}>
      <CountUp to={DEMO_PERCENT} format={(value) => product('off', { percent: Math.round(value) })} />
      <ProgressBar ratio={DEMO_RATIO} />
    </View>
  );
}

function CelebrationDemo({ replay }: DemoProps) {
  return (
    <View key={replay} style={styles.centre}>
      <Celebration />
    </View>
  );
}

const DEMO_LINES = ['first', 'second'] as const;
const PARALLAX_VIEW = 200;
const PARALLAX_LAYER = 160;

function CartLineDemo({ t, replay }: DemoProps) {
  const [quantity, setQuantity] = useState(1);
  const [lines, setLines] = useState<readonly string[]>(DEMO_LINES);
  useEffect(() => {
    setQuantity(1);
    setLines(DEMO_LINES);
  }, [replay]);
  return (
    <View style={styles.stack}>
      <QuantityStepper value={quantity} onChange={setQuantity} roll />
      {lines.map((line) => (
        <CollapseItem key={line}>
          <Row>
            <Body style={styles.grow}>{t('cardTitle')}</Body>
            <Chip label={t('removeLine')} onPress={() => setLines((current) => current.filter((entry) => entry !== line))} />
          </Row>
        </CollapseItem>
      ))}
    </View>
  );
}

function AccordionDemo({ t }: DemoProps) {
  return (
    <Accordion title={<CardTitle>{t('cardTitle')}</CardTitle>} label={t('cardTitle')}>
      <Body tone="muted">{t('cardBody')}</Body>
    </Accordion>
  );
}

function ParallaxDemo({ t }: DemoProps) {
  return (
    <ParallaxScrollView nestedScrollEnabled style={styles.parallax}>
      <ParallaxLayer height={PARALLAX_LAYER}>
        <ImageBackdrop backdrop="orange" imageUrl={null} style={styles.parallaxImage} />
      </ParallaxLayer>
      <View style={styles.parallaxBody}>
        <CardTitle>{t('cardTitle')}</CardTitle>
        <Body tone="muted">{t('cardBody')}</Body>
        <Body tone="muted">{t('cardBody')}</Body>
        <Body tone="muted">{t('cardBody')}</Body>
      </View>
    </ParallaxScrollView>
  );
}

const DEMOS: Readonly<Record<GallerySectionId, ComponentType<DemoProps>>> = {
  colours: ColoursDemo,
  typography: TypographyDemo,
  primaryButton: PrimaryButtonDemo,
  orangeButton: OrangeButtonDemo,
  pillChip: PillChipDemo,
  productTile: ProductTileDemo,
  card: CardDemo,
  badge: BadgeDemo,
  input: InputDemo,
  sheet: SheetDemo,
  stepper: StepperDemo,
  fadeUp: FadeUpDemo,
  pressFeedback: PressFeedbackDemo,
  marquee: MarqueeDemo,
  tabSwitch: TabSwitchDemo,
  wobble: WobbleDemo,
  skeleton: SkeletonDemo,
  countUp: CountUpDemo,
  celebration: CelebrationDemo,
  cartLine: CartLineDemo,
  accordion: AccordionDemo,
  parallax: ParallaxDemo,
};

export function ComponentGallery() {
  const t = useT('gallery');
  const shop = useT('shop');
  const [replay, setReplay] = useState(0);
  const translate: Translate = (key, values) => (key.startsWith('pet.') ? shop(key, values) : t(key, values));

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: t('title') }} />
      <ScrollView contentContainerStyle={styles.content}>
        <PillButton label={t('replay')} variant="outline" onPress={() => setReplay((current) => current + 1)} />
        {GALLERY_GROUPS.map((group) => (
          <View key={group} style={styles.group}>
            <DisplaySm>{t(`groups.${group}`)}</DisplaySm>
            {GALLERY_SECTIONS.filter((section) => section.group === group).map((section) => {
              const Demo = DEMOS[section.id];
              return (
                <View key={section.id} style={styles.section}>
                  <View style={styles.heading}>
                    <CardTitle>{t(`sections.${section.id}`)}</CardTitle>
                    <Meta>{section.covers.join(' · ')}</Meta>
                  </View>
                  <Demo t={translate} replay={replay} />
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: spacing[4], gap: spacing[10], paddingBottom: spacing[16] },
  group: { gap: spacing[8] },
  section: { gap: spacing[4] },
  heading: { gap: spacing[1], paddingBottom: spacing[2], borderBottomWidth: 1, borderBottomColor: colors.border },
  stack: { gap: spacing[3] },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[3] },
  innerBand: { borderRadius: radius.xl, paddingVertical: spacing[6] },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  swatchEntry: { width: '47%', flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  swatchText: { flex: 1 },
  typeEntry: { gap: spacing[1] },
  iconBox: { width: size.touchTarget, height: size.touchTarget, alignItems: 'center', justifyContent: 'center' },
  sheetBody: { padding: spacing[4], gap: spacing[3] },
  tab: { alignItems: 'center', gap: spacing[1], alignSelf: 'flex-start', padding: spacing[2] },
  centre: { alignItems: 'center' },
  grow: { flex: 1 },
  parallax: { height: PARALLAX_VIEW, borderRadius: radius.xl },
  parallaxImage: { height: PARALLAX_LAYER * 2 },
  parallaxBody: { padding: spacing[4], gap: spacing[2] },
});
