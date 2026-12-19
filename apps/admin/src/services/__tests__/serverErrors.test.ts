import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { mapServerErrors, serverMessageKey, toFieldPath } from '../serverErrors'

function apiError(status: number, message: string, data: unknown): AxiosError {
  const response: AxiosResponse = {
    status,
    statusText: '',
    data: { success: false, message, data },
    headers: {},
    config: { headers: new AxiosHeaders() },
  }
  return new AxiosError(message, 'ERR_BAD_REQUEST', undefined, undefined, response)
}

const keepAll = (path: string) => path

describe('server errors', () => {
  it('turns server paths into form paths', () => {
    expect(toFieldPath('variants[1].name.az')).toBe('variants.1.name.az')
    expect(toFieldPath('images[0].<list element>')).toBe('images.0.<list element>')
  })

  it('translates the common validation messages and keeps the rest', () => {
    expect(serverMessageKey('must not be blank')).toBe('validation.required')
    expect(serverMessageKey('size must be between 0 and 80')).toBe('validation.tooLong')
    expect(serverMessageKey('must be greater than or equal to 0.01')).toBe('validation.tooSmall')
    expect(serverMessageKey('Something specific')).toBe('Something specific')
  })

  it('maps each field of a validation error and lists what it cannot place', () => {
    const error = apiError(400, 'Validation failed', {
      'name.az': 'must not be blank',
      'variants[0].price': 'must be greater than or equal to 0.01',
      'images[0].<list element>': 'must not be blank',
    })
    const mapped = mapServerErrors(error, (path) => (path.startsWith('images') ? null : path))
    expect(mapped.fields).toEqual([
      { path: 'name.az', message: 'validation.required' },
      { path: 'variants.0.price', message: 'validation.tooSmall' },
    ])
    expect(mapped.unmatched).toEqual(['images[0].<list element>: must not be blank'])
  })

  it('places a conflict by its message', () => {
    const rules = [{ pattern: /slug already in use/i, path: 'slug', message: 'validation.slugTaken' }]
    expect(mapServerErrors(apiError(409, 'Slug already in use', null), keepAll, rules).fields).toEqual([
      { path: 'slug', message: 'validation.slugTaken' },
    ])
    expect(mapServerErrors(apiError(409, 'Something else', null), keepAll, rules).fields).toEqual([])
  })

  it('ignores errors that did not come from the API', () => {
    expect(mapServerErrors(new Error('boom'), keepAll)).toEqual({ fields: [], unmatched: [] })
    expect(mapServerErrors(new AxiosError('Network Error'), keepAll)).toEqual({ fields: [], unmatched: [] })
  })
})
