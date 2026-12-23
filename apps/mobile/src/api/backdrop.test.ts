import { isBackdropKey, type BackdropKey } from '../theme/backdrops';
import { withBackdrop, withPageBackdrops } from './backdrop';

const fromApi = { id: 'ef549918-061d-4f41-9dcc-37b3ab24a78b' } as { id: string; backdrop: BackdropKey };

describe('withBackdrop', () => {
  it('gives an API product a stable backdrop', () => {
    const first = withBackdrop(fromApi).backdrop;
    expect(isBackdropKey(first)).toBe(true);
    expect(withBackdrop(fromApi).backdrop).toBe(first);
  });

  it('keeps a backdrop that is already set', () => {
    expect(withBackdrop({ id: 'a', backdrop: 'sky' as const }).backdrop).toBe('sky');
  });

  it('covers every item of a page', () => {
    const page = { content: [fromApi], page: 0, size: 1, totalElements: 1, totalPages: 1 };
    expect(isBackdropKey(withPageBackdrops(page).content[0]?.backdrop)).toBe(true);
  });
});
