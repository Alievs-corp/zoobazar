import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight2 } from 'iconsax-react'
import { buildCrumbs } from '@/routes/breadcrumbs'

export default function Breadcrumbs() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const crumbs = buildCrumbs(pathname)
  if (crumbs.length < 2) return null

  return (
    <nav aria-label={t('common:breadcrumbs.label')} className="mb-3">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-stone">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1
          return (
            <li key={crumb.path + index} className="flex items-center gap-1">
              {last ? (
                <span aria-current="page" className="font-medium text-ink">
                  {t(crumb.labelKey)}
                </span>
              ) : (
                <Link to={crumb.path} className="hover:text-orange-600">
                  {t(crumb.labelKey)}
                </Link>
              )}
              {!last && <ArrowRight2 size={12} color="currentColor" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
