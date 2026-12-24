import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import { toast } from 'sonner'
import { Add, ArrowDown2, ArrowRight2, Export } from 'iconsax-react'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import PageHeader from '@/components/common/PageHeader'
import StatusBadge from '@/components/common/StatusBadge'
import { LOCALES } from '@/components/common/formUtils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { resolveText } from '@/features/content/contentText'
import { cn } from '@/lib/utils'
import { extractErrorMessage } from '@/services/apiClient'
import type { Category } from '@/types/catalog'
import { downloadCsv, toCsv } from '@/utils/csv'
import CategoryDialog from './CategoryDialog'
import { Thumbnail } from './ImageAddressField'
import { EditControls, MoveControls } from './RowControls'
import { catalogueService } from './catalogueService'
import {
  changedPositions,
  dropPosition,
  filterCategories,
  flattenTree,
  moveCategory,
  shiftCategory,
  type VisibilityFilter,
} from './categoryTree'
import { useEditableList } from './useEditableList'
import { useRowDrag } from './useRowDrag'

interface Editing {
  category: Category | null
  parentId: string | null
}

const INDENT_REM = 1.75

export default function CategoriesPage() {
  const { t, i18n } = useTranslation('catalogue')
  const locale = LOCALES.find((code) => code === i18n.resolvedLanguage) ?? 'az'
  const { items, busy, query, reorder, remove, put } = useEditableList('categories', () => catalogueService.categories())
  const [search, setSearch] = useState('')
  const [visibility, setVisibility] = useState<VisibilityFilter>('')
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())
  const [editing, setEditing] = useState<Editing | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)

  const categories = useMemo(() => items ?? [], [items])
  const filtered = search.trim() !== '' || visibility !== ''
  const canReorder = !filtered && !busy
  const nameOf = (category: Category) => resolveText(category.name, locale) ?? category.slug

  const tree = useMemo(() => flattenTree(categories), [categories])
  const rows = useMemo(() => {
    if (filtered) {
      const visible = filterCategories(categories, search, visibility)
      return tree.filter((row) => visible.has(row.category.id))
    }
    let hiddenBelow = Infinity
    return tree.filter((row) => {
      if (row.depth > hiddenBelow) return false
      hiddenBelow = collapsed.has(row.category.id) ? row.depth : Infinity
      return true
    })
  }, [tree, categories, filtered, search, visibility, collapsed])

  const saveOrder = (next: Category[] | null) => {
    if (next === null) return
    const positions = changedPositions(categories, next)
    void reorder(next, () => catalogueService.reorderCategories(positions), t('reorderFailed'))
  }

  const dragProps = useRowDrag(
    canReorder,
    dropPosition,
    (id, target) => moveCategory(categories, id, target) !== null,
    (id, target) => saveOrder(moveCategory(categories, id, target)),
  )

  const toggleCollapsed = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

  const askDelete = (category: Category, hasChildren: boolean) => {
    const name = nameOf(category)
    if (hasChildren) toast.error(t('categories.hasChildren', { name }))
    else if (category.productCount > 0) toast.error(t('categories.hasProducts', { name, count: category.productCount }))
    else setDeleting(category)
  }

  const describeDeleteError = (error: unknown) => {
    const conflict = axios.isAxiosError(error) && error.response?.status === 409
    const message = extractErrorMessage(error, t('deleteFailed'))
    if (conflict && /has products/i.test(message)) return t('categories.conflictProducts')
    if (conflict && /child categories/i.test(message)) return t('categories.conflictChildren')
    return message
  }

  const confirmDelete = async () => {
    if (deleting === null) return
    const removed = await remove(deleting.id, () => catalogueService.removeCategory(deleting.id), describeDeleteError)
    if (removed) toast.success(t('deleted'))
    setDeleting(null)
  }

  const exportCsv = () =>
    downloadCsv(
      'categories',
      toCsv<Category>(
        [
          { header: 'slug', value: (category) => category.slug },
          { header: 'parent', value: (category) => categories.find((entry) => entry.id === category.parentId)?.slug },
          { header: 'name_az', value: (category) => category.name.az },
          { header: 'name_en', value: (category) => category.name.en },
          { header: 'name_ru', value: (category) => category.name.ru },
          { header: 'pet_type', value: (category) => category.petType },
          { header: 'active', value: (category) => category.active },
          { header: 'products', value: (category) => category.productCount },
        ],
        rows.map((row) => row.category),
      ),
    )

  return (
    <div>
      <PageHeader
        title={t('categories.title')}
        description={t('categories.subtitle')}
        actions={
          <Button disabled={items === null} onClick={() => setEditing({ category: null, parentId: null })}>
            <Add size={16} color="currentColor" />
            {t('categories.add')}
          </Button>
        }
      />
      <div className="rounded-md border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('categories.search')}
            aria-label={t('categories.search')}
            className="h-9 max-w-xs"
          />
          <Select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as VisibilityFilter)}
            aria-label={t('visibility.label')}
            className="h-9 w-52"
          >
            <option value="">{t('visibility.all')}</option>
            <option value="active">{t('visibility.active')}</option>
            <option value="hidden">{t('visibility.hidden')}</option>
          </Select>
          <Button variant="outline" size="sm" className="ml-auto" disabled={rows.length === 0} onClick={exportCsv}>
            <Export size={16} color="currentColor" />
            {t('table.exportCsv', { ns: 'common' })}
          </Button>
        </div>

        {items === null && query.error !== undefined ? (
          <div role="alert" className="flex flex-col items-center gap-3 p-10">
            <p className="text-sm text-graphite">{t('states.errorDescription', { ns: 'common' })}</p>
            <Button variant="outline" size="sm" onClick={query.refetch}>
              {t('actions.retry', { ns: 'common' })}
            </Button>
          </div>
        ) : items === null ? (
          <Skeleton className="m-3 h-64" />
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-stone">{t(filtered ? 'noMatches' : 'categories.empty')}</p>
        ) : (
          <ul aria-label={t('categories.title')}>
            {rows.map(({ category, depth, isFirst, isLast, hasChildren }) => {
              const name = nameOf(category)
              const open = !collapsed.has(category.id)
              const { className, ...drag } = dragProps(category.id)
              const details = [
                category.slug,
                category.petType === null ? null : t(`petTypes.${category.petType}`),
                t('productCount', { count: category.productCount }),
              ].filter((part) => part !== null)
              return (
                <li
                  key={category.id}
                  data-name={name}
                  {...drag}
                  className={cn('flex items-center gap-2 border-b border-border px-3 py-2 last:border-b-0', className)}
                >
                  {!filtered && (
                    <MoveControls
                      name={name}
                      isFirst={isFirst}
                      isLast={isLast}
                      busy={busy}
                      onMove={(offset) => saveOrder(shiftCategory(categories, category.id, offset))}
                    />
                  )}
                  <div className="flex min-w-0 flex-1 items-center gap-2" style={{ paddingInlineStart: `${depth * INDENT_REM}rem` }}>
                    {hasChildren && !filtered ? (
                      <Button
                        variant="ghost"
                        size="iconSm"
                        aria-expanded={open}
                        aria-label={t(open ? 'actions.collapse' : 'actions.expand', { name })}
                        onClick={() => toggleCollapsed(category.id)}
                      >
                        {open ? <ArrowDown2 size={16} color="currentColor" /> : <ArrowRight2 size={16} color="currentColor" />}
                      </Button>
                    ) : (
                      <span className="w-8 shrink-0" />
                    )}
                    <Thumbnail url={category.imageUrl} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-medium text-ink">{name}</p>
                        {!category.active && <StatusBadge status="hidden" tone="neutral" label={t('visibility.badge')} />}
                      </div>
                      <div className="truncate text-xs text-stone">{details.join(' · ')}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <Button
                      variant="ghost"
                      size="iconSm"
                      aria-label={t('categories.addChild', { name })}
                      disabled={busy}
                      onClick={() => setEditing({ category: null, parentId: category.id })}
                    >
                      <Add size={16} color="currentColor" />
                    </Button>
                    <EditControls
                      name={name}
                      busy={busy}
                      onEdit={() => setEditing({ category, parentId: null })}
                      onDelete={() => askDelete(category, hasChildren)}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <p className="mt-2 text-xs text-stone">{t(filtered ? 'reorderLocked' : 'categories.reorderHint')}</p>

      {editing !== null && (
        <CategoryDialog
          category={editing.category}
          parentId={editing.parentId}
          categories={categories}
          locale={locale}
          onSaved={(saved) => {
            put(saved)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title={t('categories.deleteTitle')}
        description={t('deleteDescription', { name: deleting === null ? '' : nameOf(deleting) })}
        confirmLabel={t('actions.delete', { ns: 'common' })}
        destructive
        isLoading={busy}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
