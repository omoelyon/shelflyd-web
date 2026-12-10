import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { Lightbulb, TriangleAlert, ArrowRight } from 'lucide-react';
import type { GuideArticle, GuideBlock, GuideBook } from '@/lib/guide/types';
import { inReadingOrder } from '@/lib/guide/types';

/**
 * Renders guide content. `public` is the marketplace's light look (like the policy pages); `admin` follows the
 * dashboard's colour tokens so it works in light and dark mode inside the admin.
 */
export type GuideTone = 'public' | 'admin';

const TONE = {
  public: {
    ink: 'text-[#091426]',
    body: 'text-[#334155]',
    muted: 'text-muted-foreground',
    strong: 'font-semibold text-[#091426]',
    activeNav: 'bg-[#eff4ff] font-semibold text-[#0058be]',
    nav: 'text-muted-foreground hover:text-foreground',
    link: 'text-[#0058be] hover:underline',
    stepDot: 'bg-[#eff4ff] text-[#0058be]',
    tip: 'bg-[#eff4ff] text-[#1e3a6e]',
    warn: 'bg-amber-50 text-amber-900',
    line: 'border-slate-200',
    card: 'bg-white hover:bg-slate-50 border-slate-200',
  },
  admin: {
    ink: 'text-(--d-ink)',
    body: 'text-(--d-ink-2)',
    muted: 'text-(--d-muted)',
    strong: 'font-semibold text-(--d-ink)',
    activeNav: 'bg-(--d-accent-soft) font-semibold text-(--d-accent)',
    nav: 'text-(--d-muted) hover:text-(--d-ink)',
    link: 'text-(--d-accent) hover:underline',
    stepDot: 'bg-(--d-accent-soft) text-(--d-accent)',
    tip: 'bg-(--d-accent-soft) text-(--d-ink)',
    warn: 'bg-amber-500/10 text-(--d-ink)',
    line: 'border-(--d-line)',
    card: 'bg-(--d-surface) hover:bg-(--d-muted-bg) border-(--d-line)',
  },
} as const;

/** `**Orders**` → <strong>Orders</strong>; everything else as plain text. */
function inline(text: string, tone: GuideTone): ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className={TONE[tone].strong}>{part}</strong> : <Fragment key={i}>{part}</Fragment>,
  );
}

function Block({ block, tone }: { block: GuideBlock; tone: GuideTone }) {
  const t = TONE[tone];
  if ('p' in block) return <p className={`mt-3 leading-relaxed ${t.body}`}>{inline(block.p, tone)}</p>;
  if ('list' in block) {
    return (
      <ul className={`mt-3 list-disc space-y-1.5 pl-5 leading-relaxed ${t.body}`}>
        {block.list.map((item) => <li key={item}>{inline(item, tone)}</li>)}
      </ul>
    );
  }
  if ('steps' in block) {
    return (
      <ol className="mt-4 flex flex-col gap-3">
        {block.steps.map((step, i) => (
          <li key={step} className={`flex gap-3 leading-relaxed ${t.body}`}>
            <span aria-hidden="true" className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${t.stepDot}`}>{i + 1}</span>
            <span className="min-w-0">{inline(step, tone)}</span>
          </li>
        ))}
      </ol>
    );
  }
  if ('tip' in block || 'warn' in block) {
    const warn = 'warn' in block;
    const Icon = warn ? TriangleAlert : Lightbulb;
    return (
      <div role="note" className={`mt-4 flex gap-3 rounded-xl px-4 py-3 text-sm leading-relaxed ${warn ? t.warn : t.tip}`}>
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="min-w-0">{inline(warn ? block.warn : block.tip, tone)}</p>
      </div>
    );
  }
  if ('terms' in block) {
    return (
      <dl className={`mt-4 divide-y rounded-xl border ${t.line}`}>
        {block.terms.map(({ term, meaning }) => (
          <div key={term} className={`grid gap-1 px-4 py-3 sm:grid-cols-[160px_1fr] sm:gap-4 ${t.line}`}>
            <dt className={`text-sm ${t.strong}`}>{term}</dt>
            <dd className={`text-sm leading-relaxed ${t.body}`}>{inline(meaning, tone)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <p className="mt-3">
      <Link href={block.link.href} className={`inline-flex items-center gap-1 text-sm font-medium ${t.link}`}>
        {block.link.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </p>
  );
}

/** Contents sidebar + the article, with links to the previous and next article. */
export function GuideArticleView({ book, article, basePath, tone, home }: {
  book: GuideBook;
  article: GuideArticle;
  /** Where this book's articles live, e.g. /guide/sellers or /admin/guide. */
  basePath: string;
  tone: GuideTone;
  /** The guide's front page. */
  home: { label: string; href: string };
}) {
  const t = TONE[tone];
  const ordered = inReadingOrder(book);
  const index = ordered.findIndex((a) => a.slug === article.slug);
  const prev = ordered[index - 1];
  const next = ordered[index + 1];

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr] md:gap-10">
      <nav aria-label={book.title} className="md:sticky md:top-24 md:self-start">
        <Link href={home.href} className={`mb-4 block text-xs font-medium ${t.link}`}>← {home.label}</Link>
        {/* On phones the topic list folds away so the article comes first. */}
        <details className={`rounded-xl border px-4 py-3 md:hidden ${t.line}`}>
          <summary className={`cursor-pointer text-sm ${t.strong}`}>All topics in {book.title}</summary>
          <div className="mt-3"><Contents book={book} basePath={basePath} current={article.slug} tone={tone} /></div>
        </details>
        <div className="hidden md:block">
          <p className={`mb-3 text-xs font-semibold uppercase tracking-wider ${t.muted}`}>{book.title}</p>
          <Contents book={book} basePath={basePath} current={article.slug} tone={tone} />
        </div>
      </nav>

      <article className="min-w-0 max-w-[68ch]">
        <p className={`text-xs font-semibold uppercase tracking-wider ${t.muted}`}>{article.group}</p>
        <h1 className={`mt-1 text-3xl font-bold ${t.ink}`} style={{ textWrap: 'balance', fontFamily: 'var(--font-manrope)' }}>{article.title}</h1>
        <p className={`mt-2 ${t.muted}`}>{article.summary}</p>
        {article.sections.length > 2 && (
          <nav aria-label="On this page" className={`mt-6 rounded-xl border px-4 py-3 ${t.line}`}>
            <p className={`text-xs font-semibold uppercase tracking-wider ${t.muted}`}>On this page</p>
            <ul className="mt-2 flex flex-col gap-1">
              {article.sections.map((s) => (
                <li key={s.heading}><a href={`#${anchor(s.heading)}`} className={`text-sm ${t.link}`}>{s.heading}</a></li>
              ))}
            </ul>
          </nav>
        )}
        {article.sections.map((section) => (
          <section key={section.heading} id={anchor(section.heading)} className="mt-10 scroll-mt-24">
            <h2 className={`text-xl font-semibold ${t.ink}`} style={{ fontFamily: 'var(--font-manrope)' }}>{section.heading}</h2>
            {section.blocks.map((block, i) => <Block key={i} block={block} tone={tone} />)}
          </section>
        ))}

        <div className={`mt-12 grid gap-3 border-t pt-6 sm:grid-cols-2 ${t.line}`}>
          {prev ? (
            <Link href={`${basePath}/${prev.slug}`} className={`rounded-xl border px-4 py-3 ${t.card}`}>
              <span className={`block text-xs ${t.muted}`}>Previous</span>
              <span className={`block text-sm ${t.strong}`}>{prev.title}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link href={`${basePath}/${next.slug}`} className={`rounded-xl border px-4 py-3 text-right ${t.card}`}>
              <span className={`block text-xs ${t.muted}`}>Next</span>
              <span className={`block text-sm ${t.strong}`}>{next.title}</span>
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}

function Contents({ book, basePath, current, tone }: { book: GuideBook; basePath: string; current: string; tone: GuideTone }) {
  const t = TONE[tone];
  return (
    <div className="flex flex-col gap-4">
      {book.groups.map((group) => (
        <div key={group}>
          <p className={`mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider ${t.muted}`}>{group}</p>
          <ul className="flex flex-col gap-0.5">
            {book.articles.filter((a) => a.group === group).map((a) => (
              <li key={a.slug}>
                <Link href={`${basePath}/${a.slug}`} aria-current={a.slug === current ? 'page' : undefined}
                  className={`block rounded-lg px-3 py-1.5 text-sm ${a.slug === current ? t.activeNav : t.nav}`}>
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** A book's contents: its groups, each with its articles as cards. */
export function GuideContents({ book, basePath, tone }: { book: GuideBook; basePath: string; tone: GuideTone }) {
  const t = TONE[tone];
  return (
    <div className="flex flex-col gap-8">
      {book.groups.map((group) => (
        <section key={group}>
          <h3 className={`text-xs font-semibold uppercase tracking-wider ${t.muted}`}>{group}</h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {book.articles.filter((a) => a.group === group).map((a) => (
              <li key={a.slug}>
                <Link href={`${basePath}/${a.slug}`} className={`block h-full rounded-xl border px-4 py-3 transition-colors ${t.card}`}>
                  <span className={`block text-sm ${t.strong}`}>{a.title}</span>
                  <span className={`mt-1 block text-sm leading-snug ${t.muted}`}>{a.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function anchor(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
