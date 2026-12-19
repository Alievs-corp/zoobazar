import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Add, ArrowDown2, ArrowUp2, Edit2, Trash } from 'iconsax-react'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import PageHeader from '@/components/common/PageHeader'
import StatusBadge from '@/components/common/StatusBadge'
import type { BadgeTone } from '@/components/common/statusTones'
import { LOCALES, type Locale } from '@/components/common/formUtils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiQuery } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/services/apiClient'
import { formatDateTime } from '@/utils/format'
import type { ContentBlock, ContentType } from '@/types/content'
import BlockEditor from './BlockEditor'
import HomePreview, { PagePreview } from './HomePreview'
import { contentService } from './contentService'
import { blockToInput, fromLocalInput, toLocalInput } from './contentForm'
import {
  applyOrder,
  blockState,
  blockSummary,
  buildPreview,
  moveBlock,
  orderedOfType,
  withDraft,
  type BlockState,
} from './contentPreview'
import { missingTranslations, resolveText } from './contentText'

export type ContentScope = 'home' | 'announcement' | 'pages'

const SCOPE_TYPES: Record<ContentScope, ContentType[]> = {
  home: ['HERO', 'SHELF', 'MARQUEE', 'FOOTER'],
  announcement: ['ANNOUNCEMENT'],
  pages: ['PAGE'],
}

const STATE_TONES: Record<BlockState, BadgeTone> = {
  live: 'success',
  scheduled: 'info',
  ended: 'neutral',
  off: 'neutral',
}

interface Editing {
  type: ContentType
  block: ContentBlock | null
}

interface BlockRowProps {
  block: ContentBlock
  locale: Locale
  now: number
  isFirst: boolean
  isLast: boolean
  busy: boolean
  onMove: (offset: -1 | 1) => void
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}

function BlockRow({ block, locale, now, isFirst, isLast, busy, onMove, onToggle, onEdit, onDelete }: BlockRowProps) {
  const { t } = useTranslation('content')
  const state = blockState(block, now)
  const missing = missingTranslations(block.payload)
  const summary = blockSummary(block, locale) ?? t('untitled')
  const schedule = [
    block.startsAt === null ? null : t('schedule.from', { date: formatDateTime(block.startsAt, locale) }),
    block.endsAt === null ? null : t('schedule.until', { date: formatDateTime(block.endsAt, locale) }),
  ].filter((part): part is string => part !== null)

  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-border py-3 last:border-b-0">
      {block.type !== 'PAGE' && (
        <div className="flex flex-col">
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={t('actions.moveUp', { name: summary })}
            disabled={isFirst || busy}
            onClick={() => onMove(-1)}
          >
            <ArrowUp2 size={16} color="currentColor" />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={t('actions.moveDown', { name: summary })}
            disabled={isLast || busy}
            onClick={() => onMove(1)}
          >
            <ArrowDown2 size={16} color="currentColor" />
          </Button>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-medium text-ink">{summary}</p>
          <StatusBadge status={state} tone={STATE_TONES[state]} label={t(`states.${state}`)} />
          {missing.length > 0 && (
            <StatusBadge
              status="missing"
              tone="warning"
              label={t('missingTranslations', { languages: missing.map((code) => code.toUpperCase()).join(', ') })}
            />
          )}
        </div>
        <p className="mt-0.5 text-xs text-stone">
          {[block.key, ...schedule].join(' · ')}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          checked={block.active}
          disabled={busy}
          onCheckedChange={onToggle}
          aria-label={t('actions.toggle', { name: summary })}
        />
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Edit2 size={16} color="currentColor" />
          {t('actions.edit')}
        </Button>
        <Button variant="ghost" size="iconSm" aria-label={t('actions.delete', { name: summary })} onClick={onDelete}>
          <Trash size={16} color="currentColor" />
        </Button>
      </div>
    </li>
  )
}

function useBlocks() {
  const query = useApiQuery(['content', 'blocks'], () => contentService.list())
  const [local, setLocal] = useState<ContentBlock[] | null>(null)
  const blocks = local ?? query.data ?? null
  const update = useCallback(
    (change: (current: ContentBlock[]) => ContentBlock[]) => setLocal((current) => change(current ?? query.data ?? [])),
    [query.data],
  )
  return { blocks, query, update }
}

export default function ContentBuilderPage({ scope }: { scope: ContentScope }) {
  const { t, i18n } = useTranslation('content')
  const uiLocale = LOCALES.find((code) => code === i18n.resolvedLanguage) ?? 'az'
  const types = SCOPE_TYPES[scope]
  const { blocks, query, update } = useBlocks()
  const [editing, setEditing] = useState<Editing | null>(null)
  const [draft, setDraft] = useState<ContentBlock | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState<ContentBlock | null>(null)
  const [previewLocale, setPreviewLocale] = useState<Locale>(uiLocale)
  const [previewAt, setPreviewAt] = useState(() => toLocalInput(new Date().toISOString()))
  const [selectedPage, setSelectedPage] = useState<string | null>(null)

  const [openedAt] = useState(() => Date.now())
  const chosenAt = fromLocalInput(previewAt)
  const now = chosenAt === null ? openedAt : Date.parse(chosenAt)
  const scoped = useMemo(() => (blocks ?? []).filter((block) => types.includes(block.type)), [blocks, types])
  const previewBlocks = useMemo(() => withDraft(blocks ?? [], draft), [blocks, draft])
  const preview = useMemo(() => buildPreview(previewBlocks, previewLocale, now), [previewBlocks, previewLocale, now])

  const shownPage = useMemo(() => {
    const id = draft?.type === 'PAGE' ? draft.id : selectedPage
    return previewBlocks.find((block) => block.type === 'PAGE' && block.id === id) ?? null
  }, [draft, selectedPage, previewBlocks])

  const saveChange = async (action: () => Promise<void>, failure: string) => {
    setBusy(true)
    try {
      await action()
    } catch (error) {
      toast.error(extractErrorMessage(error, failure))
      query.refetch()
    } finally {
      setBusy(false)
    }
  }

  const move = (type: ContentType, id: string, offset: -1 | 1) => {
    const ordered = orderedOfType(blocks ?? [], type)
    const ids = moveBlock(ordered, id, offset)
    if (ids === null) return
    update((current) => applyOrder(current, ids))
    void saveChange(async () => {
      const saved = await contentService.reorder(type, ids)
      update((current) => current.map((block) => saved.find((entry) => entry.id === block.id) ?? block))
    }, t('reorderFailed'))
  }

  const toggle = (block: ContentBlock) => {
    void saveChange(async () => {
      const saved = await contentService.update(block.id, { ...blockToInput(block), active: !block.active })
      update((current) => current.map((entry) => (entry.id === saved.id ? saved : entry)))
      toast.success(saved.active ? t('enabled') : t('disabled'))
    }, t('saveFailed'))
  }

  const confirmDelete = () => {
    const target = deleting
    if (target === null) return
    void saveChange(async () => {
      await contentService.remove(target.id)
      update((current) => current.filter((entry) => entry.id !== target.id))
      toast.success(t('deleted'))
      setDeleting(null)
    }, t('deleteFailed'))
  }

  const onSaved = (saved: ContentBlock) => {
    update((current) =>
      current.some((entry) => entry.id === saved.id)
        ? current.map((entry) => (entry.id === saved.id ? saved : entry))
        : [...current, saved],
    )
    if (saved.type === 'PAGE') setSelectedPage(saved.id)
    setEditing(null)
  }

  const deletingName = deleting === null ? '' : (blockSummary(deleting, uiLocale) ?? deleting.key)

  return (
    <div>
      <PageHeader title={t(`scopes.${scope}.title`)} description={t(`scopes.${scope}.subtitle`)} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          {editing !== null ? (
            <BlockEditor
              key={editing.block?.id ?? `new-${editing.type}`}
              type={editing.type}
              block={editing.block}
              onDraft={setDraft}
              onSaved={onSaved}
              onCancel={() => setEditing(null)}
            />
          ) : query.isLoading && blocks === null ? (
            <Skeleton className="h-64 w-full" />
          ) : query.error !== undefined && blocks === null ? (
            <Card>
              <CardContent className="flex flex-col items-start gap-3 pt-6">
                <p className="text-sm text-graphite">{t('loadFailed')}</p>
                <Button variant="outline" onClick={query.refetch}>
                  {t('actions.retry', { ns: 'common' })}
                </Button>
              </CardContent>
            </Card>
          ) : (
            types.map((type) => {
              const ordered = orderedOfType(scoped, type)
              return (
                <Card key={type}>
                  <CardHeader>
                    <div>
                      <CardTitle>{t(`types.${type}.plural`)}</CardTitle>
                      <p className="mt-1 text-xs text-stone">{t(`types.${type}.help`)}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setEditing({ type, block: null })}>
                      <Add size={16} color="currentColor" />
                      {t('add', { type: t(`types.${type}.one`) })}
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {ordered.length === 0 ? (
                      <p className="py-3 text-sm text-stone">{t(`types.${type}.empty`)}</p>
                    ) : (
                      <ul aria-label={t(`types.${type}.plural`)}>
                        {ordered.map((block, index) => (
                          <BlockRow
                            key={block.id}
                            block={block}
                            locale={uiLocale}
                            now={openedAt}
                            isFirst={index === 0}
                            isLast={index === ordered.length - 1}
                            busy={busy}
                            onMove={(offset) => move(type, block.id, offset)}
                            onToggle={() => toggle(block)}
                            onEdit={() => {
                              if (block.type === 'PAGE') setSelectedPage(block.id)
                              setEditing({ type, block })
                            }}
                            onDelete={() => setDeleting(block)}
                          />
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>

        <aside className="xl:sticky xl:top-4 xl:self-start">
          <Card>
            <CardHeader>
              <CardTitle>{t('preview.title')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex gap-1" role="group" aria-label={t('preview.language')}>
                  {LOCALES.map((code) => (
                    <Button
                      key={code}
                      size="sm"
                      variant={code === previewLocale ? 'dark' : 'outline'}
                      aria-pressed={code === previewLocale}
                      onClick={() => setPreviewLocale(code)}
                    >
                      {code.toUpperCase()}
                    </Button>
                  ))}
                </div>
                {scope !== 'pages' && (
                  <div className="flex min-w-44 flex-1 flex-col gap-1.5">
                    <Label htmlFor="content-preview-at">{t('preview.at')}</Label>
                    <Input
                      id="content-preview-at"
                      type="datetime-local"
                      value={previewAt}
                      onChange={(event) => setPreviewAt(event.target.value)}
                    />
                  </div>
                )}
              </div>
              {scope === 'pages' ? (
                <PagePreview
                  title={shownPage === null ? null : resolveText(shownPage.payload.title, previewLocale)}
                  body={shownPage === null ? null : resolveText(shownPage.payload.body, previewLocale)}
                />
              ) : (
                <HomePreview preview={preview} />
              )}
              <p className="text-xs text-stone">{t(scope === 'pages' ? 'preview.pagesNote' : 'preview.note')}</p>
            </CardContent>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title={t('deleteTitle')}
        description={t('deleteDescription', { name: deletingName })}
        confirmLabel={t('actions.delete', { ns: 'common' })}
        destructive
        isLoading={busy}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
