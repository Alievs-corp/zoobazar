import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useT } from '../lib/i18n';
import { formatMoney } from '../lib/money';
import type { ReorderPlan } from '../lib/reorder';
import { colors, radius, spacing } from '../theme';
import { PillButton } from './button';
import { BodyStrong, Label } from './text';

export function ReorderResult({ plan }: { readonly plan: ReorderPlan }) {
  const t = useT('reorder');
  const router = useRouter();
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <BodyStrong>{plan.addedCount > 0 ? t('addedCount', { count: plan.addedCount }) : t('nothingAdded')}</BodyStrong>
      {plan.priceChanges.map((change, index) => (
        <Label key={`price-${index}`}>
          {t('priceChanged', { name: change.name, from: formatMoney(change.from), to: formatMoney(change.to) })}
        </Label>
      ))}
      {plan.limited.map((item, index) => (
        <Label key={`limited-${index}`}>
          {item.added === 0
            ? t('alreadyInCart', { name: item.name })
            : t('limited', { name: item.name, added: item.added, wanted: item.wanted })}
        </Label>
      ))}
      {plan.unavailable.map((name, index) => (
        <Label key={`unavailable-${index}`} tone="danger">
          {t('notAdded', { name })}
        </Label>
      ))}
      {plan.addedCount > 0 ? <PillButton label={t('goToCart')} arrow onPress={() => router.navigate('/cart')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing[2], padding: spacing[4], borderRadius: radius.xl, backgroundColor: colors.cream },
});
