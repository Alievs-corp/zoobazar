import { describe, expect, it } from 'vitest'
import { join } from 'node:path'
import { findCommentLines, listSourceFiles, readSource } from './sourceScan'

const SRC = join(__dirname, '..')
const HEX_LITERAL = new RegExp('#[0-9a-fA-F]{3,8}' + String.fromCharCode(92) + 'b')
const FORBIDDEN_DIRECTIVES = ['ts-ignore', 'ts-nocheck', 'eslint-disable', 'ts-expect-error']
const SELF = 'sourceGuard.test.ts'

describe('source guard', () => {
  const files = listSourceFiles(SRC)

  it('finds source files to check', () => {
    expect(files.length).toBeGreaterThan(50)
  })

  it('detects comments in a sample', () => {
    expect(findCommentLines('const a = 1 // note')).toEqual([1])
    expect(findCommentLines('const a = 1\n/* note */')).toEqual([2])
    expect(findCommentLines('const url = "https://example.com"')).toEqual([])
  })

  it('has no comments in any source file', () => {
    const offenders = files.flatMap((file) => findCommentLines(readSource(file)).map((line) => file + ':' + line))
    expect(offenders).toEqual([])
  })

  it('has no hex colour literals in any source file', () => {
    const offenders = files.filter((file) => HEX_LITERAL.test(readSource(file)))
    expect(offenders).toEqual([])
  })

  it('has no suppression directives', () => {
    const offenders = files.filter((file) => {
      if (file.endsWith(SELF)) return false
      const source = readSource(file)
      return FORBIDDEN_DIRECTIVES.some((directive) => source.includes(directive))
    })
    expect(offenders).toEqual([])
  })

  it('does not import lucide-react', () => {
    const offenders = files.filter((file) => !file.endsWith(SELF) && readSource(file).includes('lucide-react'))
    expect(offenders).toEqual([])
  })
})
