import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/common/FormFields'
import { useAppDispatch } from '@/store'
import { extractErrorMessage } from '@/services/apiClient'
import { canAccessPanel } from '@/utils/permissions'
import { homePathFor } from '@/routes/navigation'
import { authService } from './authService'
import { signedIn } from './authSlice'
import {
  otpSchema,
  passwordLoginSchema,
  phoneSchema,
  type OtpValues,
  type PasswordLoginValues,
  type PhoneValues,
} from './schemas'
import type { AuthSession } from '@/types/api'
import { cn } from '@/lib/utils'

type Mode = 'phone' | 'email'

function useSignIn() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation('auth')

  return (session: AuthSession) => {
    if (!canAccessPanel(session.user.role)) {
      toast.error(t('noAccess'))
      return
    }
    dispatch(signedIn(session))
    const from = (location.state as { from?: string } | null)?.from
    navigate(from ?? homePathFor(session.user.role), { replace: true })
  }
}

function PhoneForm() {
  const { t } = useTranslation('auth')
  const signIn = useSignIn()
  const [requestedFor, setRequestedFor] = useState<string | null>(null)
  const phoneForm = useForm<PhoneValues>({ resolver: zodResolver(phoneSchema), defaultValues: { phone: '' } })
  const otpForm = useForm<OtpValues>({ resolver: zodResolver(otpSchema), defaultValues: { code: '' } })

  const requestCode = phoneForm.handleSubmit(async (values) => {
    try {
      await authService.requestOtp(values.phone)
      setRequestedFor(values.phone)
    } catch (error) {
      toast.error(extractErrorMessage(error, t('requestFailed')))
    }
  })

  const verifyCode = otpForm.handleSubmit(async (values) => {
    if (!requestedFor) return
    try {
      signIn(await authService.verifyOtp(requestedFor, values.code))
    } catch (error) {
      toast.error(extractErrorMessage(error, t('verifyFailed')))
    }
  })

  if (requestedFor) {
    return (
      <FormProvider {...otpForm}>
        <form onSubmit={verifyCode} className="flex flex-col gap-4" noValidate>
          <p className="text-sm text-graphite">{t('codeSent', { phone: requestedFor })}</p>
          <TextField name="code" label={t('code')} inputMode="numeric" autoComplete="one-time-code" required />
          <Button type="submit" disabled={otpForm.formState.isSubmitting}>
            {t('verify')}
          </Button>
          <Button variant="ghost" onClick={() => setRequestedFor(null)}>
            {t('changePhone')}
          </Button>
        </form>
      </FormProvider>
    )
  }

  return (
    <FormProvider {...phoneForm}>
      <form onSubmit={requestCode} className="flex flex-col gap-4" noValidate>
        <TextField name="phone" label={t('phone')} type="tel" inputMode="tel" placeholder="+994501234567" required />
        <Button type="submit" disabled={phoneForm.formState.isSubmitting}>
          {t('sendCode')}
        </Button>
      </form>
    </FormProvider>
  )
}

function EmailForm() {
  const { t } = useTranslation('auth')
  const signIn = useSignIn()
  const form = useForm<PasswordLoginValues>({
    resolver: zodResolver(passwordLoginSchema),
    defaultValues: { email: '', password: '' },
  })

  const submit = form.handleSubmit(async (values) => {
    try {
      signIn(await authService.loginWithPassword(values.email, values.password))
    } catch (error) {
      toast.error(extractErrorMessage(error, t('loginFailed')))
    }
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <TextField name="email" label={t('email')} type="email" autoComplete="username" required />
        <TextField name="password" label={t('password')} type="password" autoComplete="current-password" required />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('signIn')}
        </Button>
      </form>
    </FormProvider>
  )
}

export default function LoginPage() {
  const { t } = useTranslation('auth')
  const [mode, setMode] = useState<Mode>('phone')

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink p-4">
      <div className="w-full max-w-sm rounded-lg bg-cream p-6">
        <h1 className="font-display text-4xl uppercase tracking-wide text-ink">{t('title')}</h1>
        <p className="mb-5 mt-1 text-sm text-graphite">{t('subtitle')}</p>
        <div role="tablist" className="mb-5 grid grid-cols-2 gap-1 rounded-md bg-cream-deep p-1">
          {(['phone', 'email'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                'h-9 rounded-sm text-sm font-semibold',
                mode === value ? 'bg-surface text-ink' : 'text-graphite hover:text-ink',
              )}
            >
              {t(`mode.${value}`)}
            </button>
          ))}
        </div>
        {mode === 'phone' ? <PhoneForm /> : <EmailForm />}
      </div>
    </div>
  )
}
