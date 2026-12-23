import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { TicketDiscount } from 'iconsax-react-nativejs';
import { useT } from '../lib/i18n';
import { useSignedIn } from '../lib/session';
import type { CartPricing } from '../store/cart-pricing';
import { colors, radius, size, spacing } from '../theme';
import { PillButton } from './button';
import { BodyStrong, Label, Meta } from './text';
import { TextField } from './text-field';

export function CouponSection({ pricing }: { readonly pricing: CartPricing }) {
  const t = useT('cart');
  const router = useRouter();
  const signedIn = useSignedIn();
  const [code, setCode] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const { apply } = pricing;

  useEffect(() => {
    if (!signedIn || pending === null) return;
    setPending(null);
    apply(pending);
  }, [signedIn, pending, apply]);

  const error = pricing.problem === null ? null : t(`couponProblem.${pricing.problem}`);

  if (pricing.couponCode !== null) {
    return (
      <View style={styles.applied}>
        <TicketDiscount size={size.iconMd} color={colors.ink} variant="Linear" />
        <View style={styles.appliedBody}>
          <BodyStrong>{pricing.couponCode}</BodyStrong>
          {error !== null ? (
            <Label tone="danger">{error}</Label>
          ) : !signedIn ? (
            <Meta>{t('couponSignIn')}</Meta>
          ) : pricing.updating ? (
            <Meta>{t('couponChecking')}</Meta>
          ) : (
            <Meta>{t('couponApplied')}</Meta>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('couponRemove', { code: pricing.couponCode })}
          disabled={pricing.busy}
          onPress={pricing.remove}
          style={styles.removeButton}
        >
          <Label tone="muted">{t('couponRemoveShort')}</Label>
        </Pressable>
      </View>
    );
  }

  const submit = () => {
    const clean = code.trim();
    if (clean === '') return;
    if (signedIn) {
      apply(clean);
      return;
    }
    setPending(clean);
    router.push('/sign-in');
  };

  return (
    <View style={styles.form}>
      <View style={styles.row}>
        <View style={styles.field}>
          <TextField
            value={code}
            onChangeText={(next) => {
              setCode(next);
              if (pricing.problem !== null) pricing.clearProblem();
            }}
            placeholder={t('couponPlaceholder')}
            accessibilityLabel={t('couponLabel')}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={submit}
            error={error}
          />
        </View>
        <PillButton
          label={t('couponApply')}
          variant="outline"
          busy={pricing.busy}
          disabled={code.trim() === ''}
          onPress={submit}
        />
      </View>
      {signedIn ? null : <Meta>{t('couponSignIn')}</Meta>}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing[2] },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  field: { flex: 1 },
  applied: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  appliedBody: { flex: 1, gap: spacing[1] },
  removeButton: { minHeight: size.touchTarget, justifyContent: 'center', paddingHorizontal: spacing[2] },
});
