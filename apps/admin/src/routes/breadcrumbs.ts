import { NAV_GROUPS } from './navigation'

export interface CrumbSpec {
  labelKey: string
  path: string
}

export function buildCrumbs(pathname: string): CrumbSpec[] {
  const crumbs: CrumbSpec[] = [{ labelKey: 'nav:items.dashboard', path: '/' }]
  const segments = pathname.split('/').filter(Boolean)
  const first = segments[0]
  if (!first) return crumbs

  const items = NAV_GROUPS.flatMap((group) => group.items)
  const item = items.find((candidate) => candidate.path === '/' + first)
  if (!item) return crumbs

  crumbs.push({ labelKey: item.labelKey, path: item.children?.[0]?.path ?? item.path })
  let consumed = 1

  if (item.children) {
    const child = item.children.find((candidate) => candidate.path === '/' + segments.slice(0, 2).join('/'))
    if (child) {
      crumbs.push({ labelKey: child.labelKey, path: child.path })
      consumed = 2
    }
  }

  segments.slice(consumed).forEach((segment, index) => {
    crumbs.push({
      labelKey: segment === 'new' || segment === 'import' ? `common:breadcrumbs.${segment}` : 'common:breadcrumbs.details',
      path: '/' + segments.slice(0, consumed + index + 1).join('/'),
    })
  })

  return crumbs
}
