import az from './messages/az.json';
import en from './messages/en.json';
import ru from './messages/ru.json';

function flatten(value: unknown, prefix: string = ''): string[] {
  if (typeof value === 'string') return [prefix];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) => flatten(child, prefix === '' ? key : `${prefix}.${key}`));
}

function placeholders(message: string): string[] {
  const names: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of message) {
    if (char === '{') {
      if (depth === 0) current = '';
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) names.push(current.split(',')[0]?.trim() ?? '');
    } else if (depth === 1) {
      current += char;
    }
  }
  return names.sort();
}

function lookup(catalogue: unknown, key: string): string {
  let node: unknown = catalogue;
  for (const part of key.split('.')) {
    node = typeof node === 'object' && node !== null ? (node as Record<string, unknown>)[part] : undefined;
  }
  return typeof node === 'string' ? node : '';
}

describe('message catalogues', () => {
  const enKeys = flatten(en).sort();

  it('az has exactly the keys of en', () => {
    expect(flatten(az).sort()).toEqual(enKeys);
  });

  it('ru has exactly the keys of en', () => {
    expect(flatten(ru).sort()).toEqual(enKeys);
  });

  it('has no empty messages', () => {
    for (const catalogue of [az, en, ru]) {
      for (const key of enKeys) expect(lookup(catalogue, key).trim()).not.toBe('');
    }
  });

  it('uses the same placeholders in every language', () => {
    for (const key of enKeys) {
      const expected = placeholders(lookup(en, key));
      expect(placeholders(lookup(az, key))).toEqual(expected);
      expect(placeholders(lookup(ru, key))).toEqual(expected);
    }
  });
});
