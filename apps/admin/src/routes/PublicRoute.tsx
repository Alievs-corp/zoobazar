import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAppSelector } from '@/store'
import { canAccessPanel } from '@/utils/permissions'
import { homePathFor } from './navigation'

export default function PublicRoute({ children }: { children: ReactNode }) {
  const user = useAppSelector((state) => state.auth.user)
  if (user && canAccessPanel(user.role)) {
    return <Navigate to={homePathFor(user.role)} replace />
  }
  return <>{children}</>
}
