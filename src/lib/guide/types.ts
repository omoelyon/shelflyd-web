/**
 * The Shelflyd guide: plain-language help for sellers and event organisers (public, at /guide) and for the Shelflyd
 * team (inside the admin, at /admin/guide). Content lives in the files next to this one; pages only render it.
 *
 * Text may use **bold** for the names of buttons, menus and pages, so readers can spot what to click.
 */

export type GuideBlock =
  /** A paragraph. */
  | { p: string }
  /** Steps to follow in order (numbered). */
  | { steps: string[] }
  /** Points in no particular order. */
  | { list: string[] }
  /** Something helpful to know. */
  | { tip: string }
  /** Something that can go wrong or cost money: read before you act. */
  | { warn: string }
  /** Term and meaning pairs, e.g. order statuses. */
  | { terms: { term: string; meaning: string }[] }
  /** A link to another guide page or a page in the product. */
  | { link: { label: string; href: string } };

export interface GuideSection {
  heading: string;
  blocks: GuideBlock[];
}

export interface GuideArticle {
  slug: string;
  title: string;
  /** One line under the title, also used on the guide's contents page. */
  summary: string;
  /** Heading the article is listed under on the contents page. */
  group: string;
  sections: GuideSection[];
}

export interface GuideBook {
  /** Path segment: /guide/<key>/<article>, or the admin's own /admin/guide/<article>. */
  key: string;
  title: string;
  summary: string;
  /** Groups in the order they're listed. */
  groups: string[];
  articles: GuideArticle[];
}

export function guideArticle(book: GuideBook, slug: string): GuideArticle | undefined {
  return book.articles.find((a) => a.slug === slug);
}

/** Articles in reading order: by group, then as written. */
export function inReadingOrder(book: GuideBook): GuideArticle[] {
  return book.groups.flatMap((g) => book.articles.filter((a) => a.group === g));
}
