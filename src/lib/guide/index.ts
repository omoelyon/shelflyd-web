import type { GuideBook } from './types';
import { SELLER_GUIDE } from './sellers';
import { ORGANISER_GUIDE } from './organisers';

/** The guides anyone can read, at /guide/<key>. The team's guide is separate (./admin.ts) and only in the admin. */
export const PUBLIC_GUIDES: GuideBook[] = [SELLER_GUIDE, ORGANISER_GUIDE];

export function publicGuide(key: string): GuideBook | undefined {
  return PUBLIC_GUIDES.find((b) => b.key === key);
}

/** Every public guide page, for the sitemap. */
export function publicGuidePaths(): string[] {
  return ['/guide', ...PUBLIC_GUIDES.flatMap((b) => [`/guide/${b.key}`, ...b.articles.map((a) => `/guide/${b.key}/${a.slug}`)])];
}
