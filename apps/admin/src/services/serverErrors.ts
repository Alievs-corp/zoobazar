import axios from 'axios'

export interface FieldProblem {
  path: string
  message: string
}

export interface MappedServerErrors {
  fields: FieldProblem[]
  unmatched: string[]
}

export interface ConflictRule {
  pattern: RegExp
  path: string
  message: string
}

const MESSAGE_KEYS: Array<[RegExp, string]> = [
  [/^must not be (blank|null|empty)$/i, 'validation.required'],
  [/^size must be between/i, 'validation.tooLong'],
  [/^must be greater than/i, 'validation.tooSmall'],
  [/^must be less than/i, 'validation.tooLarge'],
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function responseBody(error: unknown): { status: number; message: string; data: unknown } | null {
  if (!axios.isAxiosError(error) || error.response === undefined) return null
  const body: unknown = error.response.data
  if (!isRecord(body)) return null
  return {
    status: error.response.status,
    message: typeof body.message === 'string' ? body.message : '',
    data: body.data,
  }
}

export function toFieldPath(serverPath: string): string {
  return serverPath.replace(/\[(\d+)\]/g, '.$1')
}

export function serverMessageKey(message: string): string {
  return MESSAGE_KEYS.find(([pattern]) => pattern.test(message.trim()))?.[1] ?? message
}

export function mapServerErrors(
  error: unknown,
  resolvePath: (path: string) => string | null,
  conflicts: ConflictRule[] = [],
): MappedServerErrors {
  const body = responseBody(error)
  const result: MappedServerErrors = { fields: [], unmatched: [] }
  if (body === null) return result
  if (body.status === 400 && isRecord(body.data)) {
    for (const [serverPath, message] of Object.entries(body.data)) {
      if (typeof message !== 'string') continue
      const path = resolvePath(toFieldPath(serverPath))
      if (path === null) result.unmatched.push(`${serverPath}: ${message}`)
      else result.fields.push({ path, message: serverMessageKey(message) })
    }
    return result
  }
  const rule = conflicts.find((candidate) => candidate.pattern.test(body.message))
  if (rule !== undefined) result.fields.push({ path: rule.path, message: rule.message })
  return result
}
