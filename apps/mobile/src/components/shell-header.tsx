import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Menu, SearchNormal1, ShoppingCart } from 'iconsax-react-nativejs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHomeContent } from '../api/queries';
import { useT } from '../lib/i18n';
import { useCartCount } from '../store/cart';
import { useMenuSheet } from '../store/menu-sheet';
import { colors, fonts, radius, size, spacing } from '../theme';
import { CartBadge } from './cart-badge';
import { OfflineBanner } from './offline-banner';
import { Display, Label } from './text';

export function AnnouncementBar() {
  const { content } = useHomeContent();
  const { message, visible } = content.announcement;
  if (!visible) return null;
  return (
    <View style={styles.announcement}>
      <Label tone="white" numberOfLines={1} style={styles.announcementText}>
        {message}
      </Label>
    </View>
  );
}

export function ShellHeader() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const count = useCartCount();
  const showMenu = useMenuSheet((state) => state.show);

  return (
    <View>
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <AnnouncementBar />
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('header.openMenu')}
            onPress={showMenu}
            style={styles.iconButton}
          >
            <Menu size={size.iconMd} color={colors.ink} variant="Linear" />
          </Pressable>
          <Display accessibilityRole="header" style={styles.wordmark} numberOfLines={1}>
            {t('brand.name')}
          </Display>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('header.search')}
              onPress={() => router.navigate('/search')}
              style={styles.iconButton}
            >
              <SearchNormal1 size={size.iconMd} color={colors.ink} variant="Linear" />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('header.cartCount', { count })}
              onPress={() => router.navigate('/cart')}
              style={styles.iconButton}
            >
              <View>
                <ShoppingCart size={size.iconMd} color={colors.ink} variant="Linear" />
                <CartBadge count={count} />
              </View>
            </Pressable>
          </View>
        </View>
      </View>
      <OfflineBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: colors.orange400 },
  announcement: { height: size.announcementHeight, alignItems: 'center', justifyContent: 'center' },
  announcementText: { fontFamily: fonts.bodyMedium, fontSize: 12 },
  header: {
    height: size.headerHeight,
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[2],
  },
  wordmark: { flexShrink: 1, textAlign: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: size.touchTarget, height: size.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
