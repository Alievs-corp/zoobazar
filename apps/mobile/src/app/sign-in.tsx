import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { requestOtp, verifyOtp } from '../lib/auth';
import { ApiError } from '../api/http';
import { PillButton } from '../components/button';
import { Body, DisplayLg } from '../components/text';
import { TextField } from '../components/text-field';
import { useT } from '../lib/i18n';
import { isValidCode, isValidPhone, normalizePhone } from '../lib/phone';
import { colors, spacing } from '../theme';

type Step = 'phone' | 'code';

export default function SignInScreen() {
  const t = useT('auth');
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const failure = (cause: unknown) => {
    setError(cause instanceof ApiError && cause.message !== '' ? cause.message : t('failed'));
  };

  const sendCode = async () => {
    const normalized = normalizePhone(phone);
    if (!isValidPhone(normalized)) {
      setError(t('invalidPhone'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await requestOtp(normalized);
      setPhone(normalized);
      setStep('code');
    } catch (cause) {
      failure(cause);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!isValidCode(code)) {
      setError(t('invalidCode'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await verifyOtp(phone, code);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (cause) {
      failure(cause);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: t('title') }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <DisplayLg>{t('title')}</DisplayLg>
        {step === 'phone' ? (
          <View style={styles.form}>
            <Body tone="muted">{t('phoneSubtitle')}</Body>
            <TextField
              label={t('phoneLabel')}
              value={phone}
              onChangeText={setPhone}
              placeholder={t('phonePlaceholder')}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              error={error}
            />
            <PillButton label={t('sendCode')} onPress={() => void sendCode()} busy={busy} />
          </View>
        ) : (
          <View style={styles.form}>
            <Body tone="muted">{t('codeSubtitle', { phone })}</Body>
            <TextField
              label={t('codeLabel')}
              value={code}
              onChangeText={setCode}
              placeholder={t('codePlaceholder')}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
              error={error}
            />
            <PillButton label={t('verify')} onPress={() => void verify()} busy={busy} />
            <PillButton label={t('resend')} variant="outline" onPress={() => void sendCode()} disabled={busy} />
            <PillButton
              label={t('changeNumber')}
              variant="white"
              onPress={() => {
                setCode('');
                setError(null);
                setStep('phone');
              }}
              disabled={busy}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: spacing[4], gap: spacing[6] },
  form: { gap: spacing[4] },
});
