import { describe, expect, it } from 'vitest'
import { toCsv } from '../csv'

interface Row {
  name: string
  total: string | number | null
}

const columns = [
  { header: 'Name', value: (row: Row) => row.name },
  { header: 'Total', value: (row: Row) => row.total },
]

describe('toCsv', () => {
  it('writes a header and one line per row', () => {
    expect(toCsv(columns, [{ name: 'Leash', total: '12.50' }])).toBe('Name,Total\r\nLeash,12.50')
  })

  it('quotes commas, quotes and newlines', () => {
    const csv = toCsv(columns, [{ name: 'Bowl, large "XL"\nblue', total: 1 }])
    expect(csv).toBe('Name,Total\r\n"Bowl, large ""XL""\nblue",1')
  })

  it('renders null as empty', () => {
    expect(toCsv(columns, [{ name: 'Toy', total: null }])).toBe('Name,Total\r\nToy,')
  })

  it('neutralises spreadsheet formulas but keeps negative numbers', () => {
    const csv = toCsv(columns, [
      { name: '=SUM(A1:A2)', total: '-5.00' },
      { name: '@cmd', total: '+1' },
    ])
    expect(csv).toBe("Name,Total\r\n'=SUM(A1:A2),-5.00\r\n'@cmd,'+1")
  })
})
