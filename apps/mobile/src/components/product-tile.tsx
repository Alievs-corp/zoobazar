import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Add } from 'iconsax-react-nativejs';
import * as Haptics from 'expo-haptics';
import type { ProductSummary } from '../api/types';
import { useT } from '../lib/i18n';
import { formatMoney } from '../lib/money';
import { useCart } from '../store/cart';
import { lineFromSummary } from '../store/lines';
import { colors, radius, size, spacing, type BackdropKey } from '../theme';
import { ImageBackdrop } from './image-backdrop';
import { PressableScale, useFlyToCart } from './motion';
import { PriceBadge } from './price-badge';
import { DisplaySm, Display } from './text';

const DARK_BACKDROPS: readonly BackdropKey[] = ['orange', 'purple', 'charcoal', 'ink'];
const TILE_ASPECT = 0.8;

export interface ProductTileProps {
  readonly product: ProductSummary;
  readonly width: number;
  readonly variant: 'shelf' | 'grid';
  readonly onOpen?: () => void;
}

export function ProductTile({ product, width, variant, onOpen }: ProductTileProps) {
  const t = useT();
  const router = useRouter();
  const add = useCart((state) => state.add);
  const { fly } = useFlyToCart();
  const anchor = useRef<View>(null);
  const dark = DARK_BACKDROPS.includes(product.backdrop);
  const NameText = variant === 'shelf' ? Display : DisplaySm;
  const priceLabel =
    variant === 'shelf'
      ? t('home.startingAt', { price: formatMoney(product.price) })
      : formatMoney(product.price);

  const open = () => {
    onOpen?.();
    router.push({ pathname: '/product/[slug]', params: { slug: product.slug } });
  };

  const quickAdd = () => {
    add(lineFromSummary(product), 1);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    fly(anchor, product.backdrop);
  };

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatMoney(product.price)}`}
      haptic
      onPress={open}
      style={{ width }}
    >
      <ImageBackdrop
        backdrop={product.backdrop}
        imageUrl={product.imageUrl}
        style={[styles.tile, { width, height: width / TILE_ASPECT }]}
      >
        <View style={styles.name}>
          <NameText tone={dark ? 'white' : 'ink'} numberOfLines={3}>
            {product.name}
          </NameText>
        </View>
        <View style={styles.footer}>
          <PriceBadge label={priceLabel} />
          {variant === 'grid' ? (
            <View ref={anchor} collapsable={false}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('shop.quickAdd', { name: product.name })}
                onPress={quickAdd}
                style={styles.quickAdd}
              >
                <Add size={size.iconMd} color={colors.white} variant="Linear" />
              </PressableScale>
            </View>
          ) : null}
        </View>
      </ImageBackdrop>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.xl, justifyContent: 'space-between', padding: spacing[4] },
  name: { alignSelf: 'stretch' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quickAdd: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
