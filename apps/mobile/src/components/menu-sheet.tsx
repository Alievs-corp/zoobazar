import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Category, Global, Heart, Location, Login, Logout, MessageQuestion, Receipt } from 'iconsax-react-nativejs';
import { signOut } from '../lib/auth';
import { useT } from '../lib/i18n';
import { LOCALES, setLocale, useLocale } from '../lib/locale';
import { useSignedIn } from '../lib/session';
import { useMenuSheet } from '../store/menu-sheet';
import { colors, size, spacing } from '../theme';
import { Chip } from './button';
import { PressableScale, Sheet } from './motion';
import { BodyStrong, CardTitle } from './text';

interface IconProps {
  readonly size?: number;
  readonly color?: string;
  readonly variant?: 'Linear';
}

function Row({
  icon: Icon,
  label,
  onPress,
}: {
  readonly icon: ComponentType<IconProps>;
  readonly label: string;
  readonly onPress: () => void;
}) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.row}>
      <Icon size={size.iconMd} color={colors.ink} variant="Linear" />
      <BodyStrong>{label}</BodyStrong>
    </PressableScale>
  );
}

export function MenuSheet() {
  const t = useT();
  const router = useRouter();
  const open = useMenuSheet((state) => state.open);
  const hide = useMenuSheet((state) => state.hide);
  const locale = useLocale();
  const signedIn = useSignedIn();

  const go = (action: () => void) => () => {
    hide();
    action();
  };

  return (
    <Sheet visible={open} onClose={hide} closeLabel={t('common.close')}>
      <CardTitle style={styles.title}>{t('menu.title')}</CardTitle>
      <Row icon={Category} label={t('menu.categories')} onPress={go(() => router.navigate('/shop'))} />
      <Row icon={Heart} label={t('menu.wishlist')} onPress={go(() => router.navigate('/shop'))} />
      <Row icon={Receipt} label={t('menu.orders')} onPress={go(() => router.push('/orders'))} />
      <Row icon={Location} label={t('menu.addresses')} onPress={go(() => router.push('/checkout'))} />
      <View style={styles.languageBlock}>
        <View style={styles.languageHead}>
          <Global size={size.iconMd} color={colors.ink} variant="Linear" />
          <BodyStrong>{t('menu.language')}</BodyStrong>
        </View>
        <View style={styles.chips}>
          {LOCALES.map((code) => (
            <Chip key={code} label={t(`language.${code}`)} selected={locale === code} onPress={() => setLocale(code)} />
          ))}
        </View>
      </View>
      <Row icon={MessageQuestion} label={t('menu.help')} onPress={go(() => router.navigate('/'))} />
      {signedIn ? (
        <Row icon={Logout} label={t('menu.signOut')} onPress={go(() => void signOut())} />
      ) : (
        <Row icon={Login} label={t('menu.signIn')} onPress={go(() => router.push('/sign-in'))} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: spacing[2] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    minHeight: size.touchTarget + spacing[2],
  },
  languageBlock: { gap: spacing[3], paddingVertical: spacing[2] },
  languageHead: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  chips: { flexDirection: 'row', gap: spacing[2], flexWrap: 'wrap', paddingLeft: spacing[8] + spacing[2] },
});
