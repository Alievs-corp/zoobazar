import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowDown2, ArrowLeft } from 'iconsax-react-nativejs';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProduct } from '../../api/queries';
import type { ProductDetail, ProductVariant } from '../../api/types';
import { PillButton, Chip } from '../../components/button';
import { ImageBackdrop } from '../../components/image-backdrop';
import { CountUp, FadeUp, Skeleton, useFlyToCart } from '../../components/motion';
import { QuantityStepper } from '../../components/quantity-stepper';
import { EmptyState } from '../../components/states';
import { Body, BodyStrong, DisplayLg, Label, Title } from '../../components/text';
import { useT } from '../../lib/i18n';
import { discountPercent, formatMoney, multiplyMoney } from '../../lib/money';
import { useCart } from '../../store/cart';
import { lineFromVariant } from '../../store/lines';
import { colors, fonts, radius, size, spacing } from '../../theme';

const GALLERY_ASPECT = 0.8;
const ADDED_MS = 1500;
const BACK_SIZE = 44;

function Gallery({ product }: { readonly product: ProductDetail }) {
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const pages: readonly (string | null)[] = product.images.length > 0 ? product.images : [product.imageUrl];
  const height = width / GALLERY_ASPECT;

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setPage(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={{ height }}>
      <FlatList
        data={pages}
        keyExtractor={(_, index) => String(index)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={settle}
        renderItem={({ item }) => (
          <ImageBackdrop backdrop={product.backdrop} imageUrl={item} contentFit="contain" style={{ width, height }} />
        )}
      />
      {pages.length > 1 ? (
        <View style={styles.dots}>
          {pages.map((_, index) => (
            <View key={index} style={[styles.dot, index === page ? styles.dotActive : null]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Section({ title, body }: { readonly title: string; readonly body: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={styles.sectionHead}
      >
        <BodyStrong>{title}</BodyStrong>
        <View style={open ? styles.flipped : null}>
          <ArrowDown2 size={size.iconMd} color={colors.ink} variant="Linear" />
        </View>
      </Pressable>
      {open ? <Body tone="muted">{body}</Body> : null}
    </View>
  );
}

function Detail({ product }: { readonly product: ProductDetail }) {
  const t = useT('product');
  const tCommon = useT('common');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const add = useCart((state) => state.add);
  const { fly } = useFlyToCart();
  const anchor = useRef<View>(null);
  const [variantId, setVariantId] = useState(product.defaultVariantId);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const variant: ProductVariant | undefined =
    product.variants.find((candidate) => candidate.id === variantId) ?? product.variants[0];

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), ADDED_MS);
    return () => clearTimeout(timer);
  }, [added]);

  if (variant === undefined) return <EmptyState title={t('notFound')} detail="" />;

  const percent = discountPercent(variant.price, variant.compareAtPrice);

  const addToCart = () => {
    add(lineFromVariant(product, variant), quantity);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    fly(anchor, product.backdrop);
    setAdded(true);
  };

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: size.tabBarHeight + insets.bottom + spacing[8] }}>
        <Gallery product={product} />
        <View style={styles.body}>
          <FadeUp>
            <DisplayLg>{product.name}</DisplayLg>
          </FadeUp>
          <FadeUp index={1} style={styles.priceRow}>
            <Title>{formatMoney(variant.price)}</Title>
            {variant.compareAtPrice !== null ? (
              <Body tone="muted" style={styles.strike}>
                {formatMoney(variant.compareAtPrice)}
              </Body>
            ) : null}
            {percent > 0 ? (
              <View style={styles.discount}>
                <CountUp to={percent} format={(value) => t('off', { percent: value })} style={styles.discountText} />
              </View>
            ) : null}
          </FadeUp>
          <Body tone="muted">{product.description}</Body>
          <View style={styles.block}>
            <Label>{t('variant')}</Label>
            <View style={styles.chips}>
              {product.variants.map((candidate) => (
                <Chip
                  key={candidate.id}
                  label={candidate.name}
                  selected={candidate.id === variant.id}
                  onPress={() => setVariantId(candidate.id)}
                />
              ))}
            </View>
          </View>
          <View style={styles.block}>
            <Label>{t('quantity')}</Label>
            <QuantityStepper value={quantity} onChange={setQuantity} />
          </View>
          <Section title={t('details')} body={product.description} />
          <Section title={t('ingredients')} body={t('ingredientsBody')} />
          <Section title={t('feeding')} body={t('feedingBody')} />
          <Section title={t('delivery')} body={t('deliveryBody')} />
        </View>
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tCommon('back')}
        onPress={() => router.back()}
        style={[styles.back, { top: insets.top + spacing[2] }]}
      >
        <ArrowLeft size={size.iconMd} color={colors.ink} variant="Linear" />
      </Pressable>

      <View style={[styles.bar, { paddingBottom: insets.bottom + spacing[3] }]}>
        <View style={styles.barTotal}>
          <Label tone="muted">{t('quantity')} {quantity}</Label>
          <Title>{formatMoney(multiplyMoney(variant.price, quantity))}</Title>
        </View>
        <View ref={anchor} collapsable={false} style={styles.barButton}>
          <PillButton label={added ? t('added') : t('addToCart')} onPress={addToCart} style={styles.fill} />
        </View>
      </View>
    </View>
  );
}

export default function ProductScreen() {
  const t = useT('product');
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { product, isLoading } = useProduct(slug ?? '');
  const { width } = useWindowDimensions();

  if (isLoading) {
    return (
      <View style={styles.screen}>
        <Skeleton height={width / GALLERY_ASPECT} radius={0} />
        <View style={styles.body}>
          <Skeleton height={48} />
          <Skeleton height={28} width="40%" />
        </View>
      </View>
    );
  }
  if (product === null) {
    return (
      <View style={styles.screen}>
        <EmptyState title={t('notFound')} detail="" />
      </View>
    );
  }
  return <Detail product={product} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  body: { padding: spacing[4], gap: spacing[4] },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], flexWrap: 'wrap' },
  strike: { textDecorationLine: 'line-through' },
  discount: { backgroundColor: colors.orange500, borderRadius: radius.full, paddingHorizontal: spacing[3], minHeight: 24, justifyContent: 'center' },
  discountText: { color: colors.white, fontFamily: fonts.bodyBold, fontSize: 11 },
  block: { gap: spacing[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  section: { borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: spacing[3], gap: spacing[2] },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: size.touchTarget },
  flipped: { transform: [{ rotate: '180deg' }] },
  dots: { position: 'absolute', bottom: spacing[3], alignSelf: 'center', flexDirection: 'row', gap: spacing[2] },
  dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: colors.ink, opacity: 0.3 },
  dotActive: { opacity: 1, width: 10, height: 10 },
  back: {
    position: 'absolute',
    left: spacing[4],
    width: BACK_SIZE,
    height: BACK_SIZE,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  barTotal: { flex: 1 },
  barButton: { flex: 1 },
  fill: { alignSelf: 'stretch' },
});
