import { useTranslation } from 'react-i18next'
import type { PreviewHome, PreviewShelf } from './contentPreview'

function Bundled({ label }: { label: string }) {
  const { t } = useTranslation('content')
  return (
    <div className="mx-3 my-2 rounded-sm border border-dashed border-border-strong px-3 py-2 text-xs text-stone">
      {t('preview.bundled', { section: label })}
    </div>
  )
}

function shelfQuery(shelf: PreviewShelf, t: (key: string, options?: { ns: string }) => string): string {
  const parts = [
    shelf.petType === null ? null : t(`petType.${shelf.petType}`, { ns: 'common' }),
    shelf.category,
    shelf.brand,
    t(`sorts.${shelf.sort}`),
  ]
  return parts.filter((part): part is string => part !== null).join(' · ')
}

export default function HomePreview({ preview }: { preview: PreviewHome }) {
  const { t } = useTranslation('content')
  const firstSlide = preview.heroSlides[0]

  return (
    <div
      aria-label={t('preview.label')}
      className="mx-auto w-full max-w-80 overflow-hidden rounded-xl border-8 border-ink bg-cream"
    >
      {preview.announcement !== null && (
        <div className="truncate bg-orange-400 px-3 py-1.5 text-center text-xs font-medium text-white">
          {preview.announcement}
        </div>
      )}

      <section aria-label={t('types.HERO.plural')}>
        {firstSlide === undefined ? (
          <Bundled label={t('types.HERO.plural')} />
        ) : (
          <div className="relative flex min-h-36 flex-col justify-end gap-1 bg-orange-500 p-4 text-white">
            {firstSlide.imageUrl !== null && (
              <img src={firstSlide.imageUrl} alt="" className="absolute inset-y-0 right-0 h-full w-1/2 object-cover" />
            )}
            {firstSlide.eyebrow !== null && <p className="relative text-xs font-medium">{firstSlide.eyebrow}</p>}
            <p className="relative font-display text-2xl uppercase leading-tight">{firstSlide.headline}</p>
            {firstSlide.accent !== null && <p className="relative font-script text-xl text-ink">{firstSlide.accent}</p>}
            {preview.heroSlides.length > 1 && (
              <div className="relative mt-2 flex gap-1" aria-label={t('preview.slides', { count: preview.heroSlides.length })}>
                {preview.heroSlides.map((slide, index) => (
                  <span key={slide.id} className={index === 0 ? 'size-1.5 rounded-full bg-white' : 'size-1.5 rounded-full bg-white/60'} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <section aria-label={t('types.SHELF.plural')} className="flex flex-col gap-3 py-3">
        {preview.shelves.length === 0 ? (
          <Bundled label={t('types.SHELF.plural')} />
        ) : (
          preview.shelves.map((shelf) => (
            <div key={shelf.id} className="px-3">
              <p className="font-display text-lg uppercase leading-tight text-ink">{shelf.title}</p>
              <p className="text-xs text-stone">{shelfQuery(shelf, t)}</p>
              <div className="mt-2 flex gap-2 overflow-hidden" aria-label={t('preview.products', { count: shelf.size })}>
                {Array.from({ length: Math.min(shelf.size, 3) }, (_, index) => (
                  <div key={index} className="h-20 w-24 shrink-0 rounded-md bg-surface" />
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <section aria-label={t('types.MARQUEE.plural')} className="py-2">
        {preview.marquee === null ? (
          <Bundled label={t('types.MARQUEE.plural')} />
        ) : (
          <div className="flex flex-col gap-1">
            {preview.marquee.dark.length > 0 && (
              <p className="-rotate-2 truncate bg-ink px-3 py-1 font-display text-sm uppercase text-white">
                {preview.marquee.dark.join(' • ')}
              </p>
            )}
            {preview.marquee.blue.length > 0 && (
              <p className="rotate-1 truncate bg-sky-500 px-3 py-1 font-display text-sm uppercase text-white">
                {preview.marquee.blue.join(' • ')}
              </p>
            )}
          </div>
        )}
      </section>

      <section aria-label={t('types.FOOTER.plural')}>
        {preview.footer === null ? (
          <Bundled label={t('types.FOOTER.plural')} />
        ) : (
          <div className="flex flex-col gap-2 bg-ink p-4 text-xs text-white">
            {preview.footer.tagline !== null && <p className="font-display text-base uppercase">{preview.footer.tagline}</p>}
            {preview.footer.links.length > 0 && (
              <ul className="flex flex-wrap gap-x-3 gap-y-1">
                {preview.footer.links.map((link) => (
                  <li key={link.url + link.label} className="underline">
                    {link.label}
                  </li>
                ))}
              </ul>
            )}
            {(preview.footer.phone !== null || preview.footer.email !== null) && (
              <p>{[preview.footer.phone, preview.footer.email].filter(Boolean).join(' · ')}</p>
            )}
            {preview.footer.copyright !== null && <p className="text-white/60">{preview.footer.copyright}</p>}
          </div>
        )}
      </section>
    </div>
  )
}

export function PagePreview({ title, body }: { title: string | null; body: string | null }) {
  const { t } = useTranslation('content')
  return (
    <div aria-label={t('preview.label')} className="mx-auto w-full max-w-80 overflow-hidden rounded-xl border-8 border-ink bg-surface p-4">
      {title === null && body === null ? (
        <p className="text-sm text-stone">{t('preview.noPage')}</p>
      ) : (
        <>
          <p className="font-display text-2xl uppercase leading-tight text-ink">{title}</p>
          {body
            ?.split(/\n{2,}/)
            .map((paragraph, index) => (
              <p key={index} className="mt-3 whitespace-pre-line text-sm text-graphite">
                {paragraph}
              </p>
            ))}
        </>
      )}
    </div>
  )
}
