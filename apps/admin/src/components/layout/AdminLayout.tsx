import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import AppSidebar, { SidebarBrand, SidebarNav } from './AppSidebar'
import Breadcrumbs from './Breadcrumbs'
import TopBar from './TopBar'
import { useAppDispatch, useAppSelector } from '@/store'
import { setMobileNavOpen } from '@/store/uiSlice'

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const open = useAppSelector((state) => state.ui.mobileNavOpen)
  const role = useAppSelector((state) => state.auth.user?.role)

  return (
    <div className="flex min-h-screen bg-surface-alt">
      <AppSidebar />
      <Dialog open={open} onOpenChange={(next) => dispatch(setMobileNavOpen(next))}>
        <DialogContent
          closeLabel={t('actions.close')}
          className="left-0 top-0 h-full max-w-64 translate-x-0 translate-y-0 content-start gap-0 rounded-none border-0 bg-ink p-0"
        >
          <DialogTitle className="sr-only">{t('nav:label')}</DialogTitle>
          <SidebarBrand collapsed={false} />
          {role && <SidebarNav role={role} collapsed={false} onNavigate={() => dispatch(setMobileNavOpen(false))} />}
        </DialogContent>
      </Dialog>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="flex-1 p-4 lg:p-6">
          <Breadcrumbs />
          {children}
        </main>
      </div>
    </div>
  )
}
