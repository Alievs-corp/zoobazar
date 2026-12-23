import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft2, ArrowRight2 } from 'iconsax-react'
import { cn } from '@/lib/utils'
import { NAV_GROUPS, type NavItem } from '@/routes/navigation'
import { can, type Role } from '@/utils/permissions'
import { useAppDispatch, useAppSelector } from '@/store'
import { toggleSidebar } from '@/store/uiSlice'

interface SidebarNavProps {
  role: Role
  collapsed: boolean
  onNavigate?: () => void
}

function itemClassName(active: boolean, collapsed: boolean): string {
  return cn(
    'flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
    collapsed && 'justify-center px-0',
    active ? 'bg-orange-500 text-white' : 'text-mist hover:bg-charcoal hover:text-white',
  )
}

function SidebarItem({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const { t } = useTranslation()
  const location = useLocation()
  const Icon = item.icon
  const label = t(item.labelKey)
  const sectionActive =
    item.path === '/' ? location.pathname === '/' : location.pathname === item.path || location.pathname.startsWith(item.path + '/')

  const target = item.children?.[0]?.path ?? item.path

  return (
    <li>
      <NavLink
        to={target}
        onClick={onNavigate}
        title={collapsed ? label : undefined}
        aria-label={label}
        className={itemClassName(sectionActive, collapsed)}
      >
        <Icon size={20} variant={sectionActive ? 'Bold' : 'Linear'} color="currentColor" />
        {!collapsed && <span className="truncate">{label}</span>}
      </NavLink>
      {!collapsed && item.children && sectionActive && (
        <ul className="mt-1 flex flex-col gap-0.5 border-l border-charcoal pl-3 ml-5">
          {item.children.map((child) => (
            <li key={child.path}>
              <NavLink
                to={child.path}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'block rounded-sm px-2 py-1.5 text-sm',
                    isActive ? 'font-semibold text-orange-400' : 'text-mist hover:text-white',
                  )
                }
              >
                {t(child.labelKey)}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export function SidebarNav({ role, collapsed, onNavigate }: SidebarNavProps) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('nav:label')} className="flex-1 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((item) => can(role, item.section))
        if (items.length === 0) return null
        return (
          <div key={group.labelKey} className="mb-4">
            {!collapsed && (
              <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-stone">{t(group.labelKey)}</p>
            )}
            <ul className="flex flex-col gap-0.5">
              {items.map((item) => (
                <SidebarItem key={item.section} item={item} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

export function SidebarBrand({ collapsed }: { collapsed: boolean }) {
  const { t } = useTranslation()
  return (
    <div className={cn('flex h-14 items-center px-4', collapsed && 'justify-center px-0')}>
      <span className="font-display text-xl uppercase tracking-wide text-white">{collapsed ? 'ZB' : t('app.name')}</span>
    </div>
  )
}

export default function AppSidebar() {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed)
  const role = useAppSelector((state) => state.auth.user?.role)
  if (!role) return null

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-screen shrink-0 flex-col bg-ink transition-[width] duration-200 md:flex',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      <SidebarBrand collapsed={collapsed} />
      <SidebarNav role={role} collapsed={collapsed} />
      <button
        type="button"
        onClick={() => dispatch(toggleSidebar())}
        aria-label={collapsed ? t('nav:expand') : t('nav:collapse')}
        className="flex h-12 items-center justify-center border-t border-charcoal text-mist hover:text-white"
      >
        {collapsed ? <ArrowRight2 size={20} color="currentColor" /> : <ArrowLeft2 size={20} color="currentColor" />}
      </button>
    </aside>
  )
}
