import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { GALLERY_SECTIONS } from './gallery-sections';

const ROOT = join(__dirname, '..', '..', '..', '..');
const DESIGN_SPEC = join(ROOT, 'docs', 'design-spec.md');
const MOTION_INDEX = join(__dirname, '..', 'components', 'motion', 'index.ts');

const mockGalleryLoads = jest.fn();

jest.mock('expo-router', () => ({
  Redirect: function Redirect() {
    return null;
  },
}));

jest.mock('./component-gallery', () => {
  mockGalleryLoads();
  return { ComponentGallery: function ComponentGallery() { return null; } };
});

function specComponents(): string[] {
  const spec = readFileSync(DESIGN_SPEC, 'utf8');
  const start = spec.indexOf('## 6. Components');
  const end = spec.indexOf('\n## ', start + 1);
  return spec
    .slice(start, end)
    .split('\n')
    .filter((line) => line.startsWith('| ') && !line.startsWith('| Component') && !line.startsWith('|---'))
    .map((line) => line.split('|')[1]?.trim() ?? '')
    .filter((name) => name !== '');
}

function motionComponents(): string[] {
  const source = readFileSync(MOTION_INDEX, 'utf8');
  const names = [...source.matchAll(/export \{([^}]+)\}/g)].flatMap((match) =>
    (match[1] ?? '').split(',').map((name) => name.trim()),
  );
  return names.filter((name) => /^[A-Z]/.test(name) && !name.endsWith('Provider'));
}

interface LoadedRoute {
  readonly route: () => ReactElement;
  readonly redirect: unknown;
}

function loadRoute(dev: boolean): LoadedRoute {
  const previous: unknown = Reflect.get(globalThis, '__DEV__');
  Reflect.set(globalThis, '__DEV__', dev);
  const loaded: LoadedRoute[] = [];
  try {
    jest.isolateModules(() => {
      const route = require('../app/dev/gallery') as { default: () => ReactElement };
      const router = require('expo-router') as { Redirect: unknown };
      loaded.push({ route: route.default, redirect: router.Redirect });
    });
  } finally {
    Reflect.set(globalThis, '__DEV__', previous);
  }
  const [first] = loaded;
  if (first === undefined) throw new Error('route did not load');
  return first;
}

describe('component gallery', () => {
  beforeEach(() => mockGalleryLoads.mockClear());

  it('reads the component table from the design spec', () => {
    expect(specComponents().length).toBeGreaterThanOrEqual(8);
  });

  it('shows every component listed in design-spec section 6', () => {
    const shown = new Set<string>(GALLERY_SECTIONS.map((section) => section.spec));
    const missing = specComponents().filter((name) => !shown.has(name));
    expect(missing).toEqual([]);
  });

  it('shows every shared motion component', () => {
    const covered = new Set<string>(GALLERY_SECTIONS.flatMap((section) => [...section.covers]));
    const missing = motionComponents().filter((name) => !covered.has(name));
    expect(missing).toEqual([]);
  });

  it('has unique section ids', () => {
    const ids = GALLERY_SECTIONS.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renders the gallery in development', () => {
    const { route, redirect } = loadRoute(true);
    expect(mockGalleryLoads).toHaveBeenCalledTimes(1);
    expect(route().type).not.toBe(redirect);
  });

  it('redirects home and never loads the gallery in production', () => {
    const { route, redirect } = loadRoute(false);
    expect(mockGalleryLoads).not.toHaveBeenCalled();
    const element = route();
    expect(element.type).toBe(redirect);
    expect(element.props).toEqual({ href: '/' });
  });
});
