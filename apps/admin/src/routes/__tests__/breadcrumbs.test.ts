import { describe, expect, it } from 'vitest'
import { buildCrumbs } from '../breadcrumbs'

describe('breadcrumbs', () => {
  it('names the new, import and detail pages', () => {
    expect(buildCrumbs('/products/new').at(-1)?.labelKey).toBe('common:breadcrumbs.new')
    expect(buildCrumbs('/products/import').at(-1)?.labelKey).toBe('common:breadcrumbs.import')
    expect(buildCrumbs('/products/abc').at(-1)?.labelKey).toBe('common:breadcrumbs.details')
  })
})
