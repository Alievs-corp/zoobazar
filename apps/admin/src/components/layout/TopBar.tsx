import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HambergerMenu, Notification, SearchNormal1, Global, LogoutCurve, ArrowDown2 } from 'iconsax-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { APP_LANGUAGES } from '@/i18n/languages'
import { useAppDispatch, useAppSelector } from '@/store'
import { signedOut } from '@/features/auth/authSlice'
import { setMobileNavOpen } from '@/store/uiSlice'
import { authService } from '@/features/auth/authService'
import { can } from '@/utils/permissions'

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

export default function TopBar() {
  const { t, i18n } = useTranslation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const user = useAppSelector((state) => state.auth.user)
  const refreshToken = useAppSelector((state) => state.auth.refreshToken)
  const [term, setTerm] = useState('')

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    const query = term.trim()
    if (!query) return
    const target = can(user?.role, 'products') ? '/products' : '/orders'
    navigate(`${target}?q=${encodeURIComponent(query)}`)
  }

  const signOut = () => {
    if (refreshToken) {
      authService.logout(refreshToken).catch(() => undefined)
    }
    dispatch(signedOut())
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label={t('nav:openMenu')}
        onClick={() => dispatch(setMobileNavOpen(true))}
      >
        <HambergerMenu size={22} color="currentColor" />
      </Button>

      <form onSubmit={submitSearch} role="search" className="relative max-w-md flex-1">
        <SearchNormal1
          size={16}
          color="currentColor"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone"
        />
        <Input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder={t('topbar.searchPlaceholder')}
          aria-label={t('topbar.searchPlaceholder')}
          className="pl-9"
        />
      </form>

      <div className="ml-auto flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" aria-label={t('topbar.language')}>
              <Global size={18} color="currentColor" />
              <span className="uppercase">{i18n.resolvedLanguage}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {APP_LANGUAGES.map((language) => (
              <DropdownMenuItem key={language.code} onSelect={() => void i18n.changeLanguage(language.code)}>
                {language.nativeName}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={t('topbar.notifications')}>
              <Notification size={20} color="currentColor" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>{t('topbar.notifications')}</DropdownMenuLabel>
            <p className="px-2 py-4 text-center text-sm text-stone">{t('topbar.noNotifications')}</p>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2" aria-label={t('topbar.userMenu')}>
              <span className="flex size-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                {initialsOf(user?.name ?? '')}
              </span>
              <ArrowDown2 size={14} color="currentColor" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              <span className="block text-sm font-semibold text-ink">{user?.name}</span>
              <span className="block text-xs font-normal text-stone">{t(`roles.${user?.role ?? 'USER'}`)}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={signOut}>
              <LogoutCurve size={18} color="currentColor" />
              {t('actions.signOut')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
