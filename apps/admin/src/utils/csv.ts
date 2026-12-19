export type CsvCell = string | number | boolean | null | undefined

export interface CsvColumn<T> {
  header: string
  value: (row: T) => CsvCell
}

const FORMULA_START = /^[=+\-@\t\r]/
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/
const NEEDS_QUOTING = /[",\n\r]/
const GUARD_PREFIX = "'"

function escapeCell(cell: CsvCell): string {
  if (cell === null || cell === undefined) return ''
  if (typeof cell === 'number' || typeof cell === 'boolean') return String(cell)
  const guarded = FORMULA_START.test(cell) && !PLAIN_NUMBER.test(cell) ? GUARD_PREFIX + cell : cell
  if (NEEDS_QUOTING.test(guarded)) return '"' + guarded.replace(/"/g, '""') + '"'
  return guarded
}

export function toCsv<T>(columns: CsvColumn<T>[], rows: T[]): string {
  const header = columns.map((column) => escapeCell(column.header)).join(',')
  const lines = rows.map((row) => columns.map((column) => escapeCell(column.value(row))).join(','))
  return [header, ...lines].join('\r\n')
}

export function downloadCsv(fileName: string, content: string): void {
  const blob = new Blob(['﻿', content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName.endsWith('.csv') ? fileName : fileName + '.csv'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
