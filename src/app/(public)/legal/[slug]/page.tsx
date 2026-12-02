import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LEGAL_DOCUMENTS, legalDocument } from '@/lib/legal/documents';

export function generateStaticParams() {
  return LEGAL_DOCUMENTS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const doc = legalDocument((await params).slug);
  return doc ? { title: `${doc.title} · Shelflyd`, description: doc.summary } : {};
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const doc = legalDocument((await params).slug);
  if (!doc) notFound();
  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 md:grid-cols-[200px_1fr]">
      <nav aria-label="Policies" className="md:sticky md:top-24 md:self-start">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Policies</p>
        <ul className="flex flex-wrap gap-2 md:flex-col md:gap-1">
          {LEGAL_DOCUMENTS.map((d) => (
            <li key={d.slug}>
              <Link href={`/legal/${d.slug}`} aria-current={d.slug === doc.slug ? 'page' : undefined}
                className={`block rounded-lg px-3 py-1.5 text-sm ${d.slug === doc.slug ? 'bg-[#eff4ff] font-semibold text-[#0058be]' : 'text-muted-foreground hover:text-foreground'}`}>
                {d.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="min-w-0 max-w-[68ch]">
        <h1 className="text-3xl font-bold text-[#091426]" style={{ textWrap: 'balance' }}>{doc.title}</h1>
        <p className="mt-2 text-muted-foreground">{doc.summary}</p>
        <p className="mt-1 text-xs text-muted-foreground">Last updated: {doc.updated}</p>
        {doc.sections.map((section) => (
          <section key={section.heading} className="mt-8">
            <h2 className="text-lg font-semibold text-[#091426]">{section.heading}</h2>
            {section.blocks.map((block, i) =>
              'p' in block ? (
                <p key={i} className="mt-3 leading-relaxed text-[#334155]">{block.p}</p>
              ) : (
                <ul key={i} className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed text-[#334155]">
                  {block.list.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ),
            )}
          </section>
        ))}
      </article>
    </div>
  );
}
