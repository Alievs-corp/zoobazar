import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.css'])
const BACKSLASH = String.fromCharCode(92)
const DOUBLE_QUOTE = String.fromCharCode(34)
const SINGLE_QUOTE = String.fromCharCode(39)
const BACKTICK = String.fromCharCode(96)

export function listSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) listSourceFiles(full, out)
    else if (SOURCE_EXTENSIONS.has(extname(entry))) out.push(full)
  }
  return out
}

export function findCommentLines(source: string): number[] {
  const hits: number[] = []
  let line = 1
  let index = 0
  let quote: string | null = null
  while (index < source.length) {
    const char = source.charAt(index)
    const next = source.charAt(index + 1)
    if (char === '\n') line++
    if (quote) {
      if (char === BACKSLASH) {
        index += 2
        continue
      }
      if (char === quote) quote = null
      index++
      continue
    }
    if (char === DOUBLE_QUOTE || char === SINGLE_QUOTE || char === BACKTICK) {
      quote = char
      index++
      continue
    }
    if (char === '/' && next === '/') {
      hits.push(line)
      while (index < source.length && source.charAt(index) !== '\n') index++
      continue
    }
    if (char === '/' && next === '*') {
      hits.push(line)
      index += 2
      while (index < source.length && !(source.charAt(index) === '*' && source.charAt(index + 1) === '/')) {
        if (source.charAt(index) === '\n') line++
        index++
      }
      index += 2
      continue
    }
    index++
  }
  return hits
}

export function readSource(path: string): string {
  return readFileSync(path, 'utf8')
}
