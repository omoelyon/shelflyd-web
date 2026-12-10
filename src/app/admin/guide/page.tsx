import { ADMIN_GUIDE } from '@/lib/guide/admin';
import { GuideContents } from '@/components/features/guide/guide-article';

/** The Shelflyd team's own guide: how to run the platform from the admin. Only reachable when signed in as admin. */
export default function AdminGuidePage() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold text-(--d-ink)" style={{ textWrap: 'balance', fontFamily: 'var(--font-manrope)' }}>{ADMIN_GUIDE.title}</h1>
      <p className="mt-2 max-w-[60ch] text-(--d-muted)">{ADMIN_GUIDE.summary}</p>
      <div className="mt-8">
        <GuideContents book={ADMIN_GUIDE} basePath="/admin/guide" tone="admin" />
      </div>
    </div>
  );
}
