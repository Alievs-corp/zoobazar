import { backdropKeys, isBackdropKey, type BackdropKey } from '../theme/backdrops';
import type { Page } from './types';

interface Backdropped {
  readonly id: string;
  readonly backdrop: BackdropKey;
}

function backdropFor(id: string): BackdropKey {
  const sum = Array.from(id).reduce((total, character) => total + character.charCodeAt(0), 0);
  return backdropKeys[sum % backdropKeys.length] ?? 'cream';
}

export function withBackdrop<T extends Backdropped>(product: T): T {
  return isBackdropKey(product.backdrop) ? product : { ...product, backdrop: backdropFor(product.id) };
}

export function withPageBackdrops<T extends Backdropped>(page: Page<T>): Page<T> {
  return { ...page, content: page.content.map(withBackdrop) };
}

export function withItemBackdrop<T extends { readonly productId: string | null; readonly name: string; readonly backdrop: BackdropKey }>(
  item: T,
): T {
  return isBackdropKey(item.backdrop) ? item : { ...item, backdrop: backdropFor(item.productId ?? item.name) };
}
