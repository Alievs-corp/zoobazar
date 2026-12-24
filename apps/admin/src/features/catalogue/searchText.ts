export function searchKey(value: string): string {
  return value.trim().toLowerCase().replace(/\u0307/g, '').replace(/ı/g, 'i')
}
