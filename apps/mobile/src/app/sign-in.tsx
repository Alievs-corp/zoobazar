import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { PillButton } from '../components/button';
import { Body, DisplayLg } from '../components/text';
import { TextField } from '../components/text-field';
import { OTP_RESEND_COOLDOWN_MS } from '../content/constants';
import { requestOtp, verifyOtp } from '../lib/auth';
import { formatCountdown, useSecondsUntil } from '../lib/countdown';
import { useT } from '../lib/i18n';
import {
  OTP_LENGTH,
  formatPhone,
  isCompletePhone,
  isValidCode,
  maskPhoneInput,
  nationalDigits,
  otpDigits,
  toE164,
} from '../lib/phone';
import { needsNewCode, requestProblem, verifyProblem, type SignInProblem } from '../lib/sign-in-errors';
import { colors, spacing } from '../theme';

type Step = 'phone' | 'code';

export default function SignInScreen() {
  const t = useT('auth');
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<SignInProblem | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const verifying = useRef(false);
  const resendIn = useSecondsUntil(resendAt);

  const national = nationalDigits(phone);
  const error = problem === null ? null : t(`problem.${problem}`);

  const sendCode = async () => {
    if (!isCompletePhone(national)) {
      setProblem('invalidPhone');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await requestOtp(toE164(national));
      setCode('');
      setResendAt(Date.now() + OTP_RESEND_COOLDOWN_MS);
      setStep('code');
    } catch (cause) {
      setProblem(requestProblem(cause));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value: string) => {
    if (verifying.current) return;
    if (!isValidCode(value)) {
      setProblem('invalidCode');
      return;
    }
    verifying.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await verifyOtp(toE164(national), value);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (cause) {
      const next = verifyProblem(cause);
      setProblem(next);
      if (needsNewCode(next)) {
        setCode('');
        setResendAt(0);
      }
    } finally {
      verifying.current = false;
      setBusy(false);
    }
  };

  const changeCode = (input: string) => {
    const digits = otpDigits(input);
    setCode(digits);
    if (problem !== null) setProblem(null);
    if (digits.length === OTP_LENGTH && digits !== code) void verify(digits);
  };

  const changePhone = (input: string) => {
    setPhone(maskPhoneInput(input));
    if (problem !== null) setProblem(null);
  };

  const backToPhone = () => {
    setCode('');
    setProblem(null);
    setStep('phone');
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
              onChangeText={changePhone}
              placeholder={t('phonePlaceholder')}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={() => void sendCode()}
              error={error}
            />
            <PillButton label={t('sendCode')} onPress={() => void sendCode()} busy={busy} />
          </View>
        ) : (
          <View style={styles.form}>
            <Body tone="muted">{t('codeSubtitle', { phone: formatPhone(national) })}</Body>
            <TextField
              label={t('codeLabel')}
              value={code}
              onChangeText={changeCode}
              placeholder={t('codePlaceholder')}
              keyboardType="number-pad"
              autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
              textContentType="oneTimeCode"
              autoFocus
              maxLength={OTP_LENGTH}
              editable={!busy}
              error={error}
            />
            <PillButton label={t('verify')} onPress={() => void verify(code)} busy={busy} />
            <PillButton
              label={resendIn > 0 ? t('resendIn', { time: formatCountdown(resendIn) }) : t('resend')}
              variant="outline"
              onPress={() => void sendCode()}
              disabled={busy || resendIn > 0}
            />
            <PillButton label={t('changeNumber')} variant="white" onPress={backToPhone} disabled={busy} />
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
