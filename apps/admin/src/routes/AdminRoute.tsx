import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/store'
import { can, canAccessPanel, type Section } from '@/utils/permissions'
import { homePathFor } from './navigation'

interface AdminRouteProps {
  section: Section
  children: ReactNode
}

export default function AdminRoute({ section, children }: AdminRouteProps) {
  const user = useAppSelector((state) => state.auth.user)
  const location = useLocation()

  if (!user || !canAccessPanel(user.role)) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (!can(user.role, section)) {
    return <Navigate to={homePathFor(user.role)} replace />
  }
  return <>{children}</>
}
