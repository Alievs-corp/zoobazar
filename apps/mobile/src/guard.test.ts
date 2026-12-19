import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const SRC = __dirname;
const EXTENSIONS = new Set(['.ts', '.tsx']);
const HEX = new RegExp('#[0-9a-fA-F]{3,8}\\b');
const BACKSLASH = String.fromCharCode(92);
const SLASH = String.fromCharCode(47);
const STAR = String.fromCharCode(42);

function collect(dir: string, out: string[]): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collect(full, out);
    else if (EXTENSIONS.has(extname(entry))) out.push(full);
  }
  return out;
}

function commentLines(source: string): number[] {
  const hits: number[] = [];
  let line = 1;
  let i = 0;
  let quote: string | null = null;
  while (i < source.length) {
    const c = source.charAt(i);
    const n = source.charAt(i + 1);
    if (c === '\n') line += 1;
    if (quote !== null) {
      if (c === BACKSLASH) {
        i += 2;
        continue;
      }
      if (c === quote) quote = null;
      i += 1;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      quote = c;
      i += 1;
      continue;
    }
    if (c === SLASH && n === SLASH) {
      hits.push(line);
      while (i < source.length && source.charAt(i) !== '\n') i += 1;
      continue;
    }
    if (c === SLASH && n === STAR) {
      hits.push(line);
      i += 2;
      while (i < source.length && !(source.charAt(i) === STAR && source.charAt(i + 1) === SLASH)) {
        if (source.charAt(i) === '\n') line += 1;
        i += 1;
      }
      i += 2;
      continue;
    }
    i += 1;
  }
  return hits;
}

const files = collect(SRC, []);

describe('source guard', () => {
  it('finds source files', () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it('has no hex colour literals', () => {
    const offenders = files.filter((file) => HEX.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('has no comments', () => {
    const offenders = files
      .map((file) => ({ file, lines: commentLines(readFileSync(file, 'utf8')) }))
      .filter((entry) => entry.lines.length > 0)
      .map((entry) => `${entry.file}:${entry.lines.join(',')}`);
    expect(offenders).toEqual([]);
  });

  it('has no lint or type suppressions', () => {
    const banned = ['eslint-disable', 'ts-ignore', 'ts-nocheck', 'ts-expect-error'];
    const offenders = files.filter((file) => {
      if (file === __filename) return false;
      const text = readFileSync(file, 'utf8');
      return banned.some((word) => text.includes(word));
    });
    expect(offenders).toEqual([]);
  });
});
