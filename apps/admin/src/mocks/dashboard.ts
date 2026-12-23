import { addMoney, multiplyMoney } from '@/utils/money'
import type { DashboardSummary, DateRange, LowStockItem, SalesPoint, TopProduct } from '@/types/dashboard'

export function mockSummary(): DashboardSummary {
  return {
    revenue: '48215.40',
    revenueChange: 12.4,
    orders: 1284,
    ordersChange: 8.1,
    customers: 5392,
    customersChange: 3.6,
    averageOrder: '37.55',
    averageOrderChange: -1.8,
  }
}

const DAY_MS = 86400000

export function mockSales(range: DateRange): SalesPoint[] {
  const start = new Date(range.from).getTime()
  const end = new Date(range.to).getTime()
  const days = Math.min(Math.max(Math.round((end - start) / DAY_MS) + 1, 1), 90)
  const points: SalesPoint[] = []
  for (let index = 0; index < days; index++) {
    const date = new Date(start + index * DAY_MS).toISOString().slice(0, 10)
    const orders = 28 + ((index * 7) % 19) + (index % 7 === 5 ? 14 : 0)
    points.push({ date, orders, revenue: multiplyMoney('36.80', orders) })
  }
  return points
}

export function mockTopProducts(): TopProduct[] {
  const rows: Array<[string, number, string]> = [
    ['Royal Canin Medium Adult 15 kg', 214, '58.90'],
    ['Whiskas Pouch Chicken 85 g x24', 188, '21.50'],
    ['Cat Litter Clumping 10 L', 161, '14.20'],
    ['Kong Classic Dog Toy L', 129, '17.00'],
    ['Pro Plan Puppy Lamb 3 kg', 117, '31.40'],
    ['Aquarium Filter 300 L/h', 96, '26.80'],
  ]
  return rows.map(([name, units, price], index) => ({
    productId: `00000000-0000-4000-8000-00000000010${index}`,
    name,
    units,
    revenue: multiplyMoney(price, units),
  }))
}

export function mockLowStock(): LowStockItem[] {
  const rows: Array<[string, string, string, number]> = [
    ['Royal Canin Medium Adult', '15 kg', 'RC-MA-15', 3],
    ['Whiskas Pouch Chicken', '24 pack', 'WH-PC-24', 5],
    ['Cat Litter Clumping', '10 L', 'CL-10', 2],
    ['Hamster Cage Deluxe', 'Large', 'HC-DL-L', 1],
    ['Fish Food Flakes', '250 ml', 'FF-250', 4],
  ]
  return rows.map(([productName, variantName, sku, stock], index) => ({
    variantId: `00000000-0000-4000-8000-00000000020${index}`,
    productName,
    variantName,
    sku,
    stock,
    threshold: 10,
  }))
}

export function mockRevenueTotal(points: SalesPoint[]): string {
  return addMoney(...points.map((point) => point.revenue))
}
