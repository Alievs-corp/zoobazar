import { describe, expect, it } from 'vitest'
import type { AxiosResponse } from 'axios'
import { isApiEnvelope, unwrapEnvelope } from '../apiClient'

function responseOf(data: unknown): AxiosResponse {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: {} } as AxiosResponse['config'] }
}

describe('ApiResponse unwrapping', () => {
  it('returns the data of an envelope', () => {
    const result = unwrapEnvelope(responseOf({ success: true, message: 'ok', data: { id: 1 } }))
    expect(result.data).toEqual({ id: 1 })
  })

  it('leaves non-envelope bodies alone', () => {
    const body = new Blob(['a,b'])
    expect(unwrapEnvelope(responseOf(body)).data).toBe(body)
    expect(unwrapEnvelope(responseOf(null)).data).toBeNull()
    expect(isApiEnvelope({ success: 'yes', data: 1 })).toBe(false)
  })
})
