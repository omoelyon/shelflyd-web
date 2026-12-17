'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { readableTextOn, type JoinSection } from '@/lib/storefront/design';
import { joinList } from '@/lib/api/clients';
import { getApiError } from '@/lib/utils';
import { useStorefront } from '../storefront-context';

/** "Join the list": a visitor leaves their email (and phone, if the store asks) to hear about offers and new dates. */
export default function Join({ section }: { section: JoinSection }) {
  const { slug, design, preview } = useStorefront();
  const { heading, text, buttonLabel, askPhone } = section.props;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const join = useMutation({ mutationFn: () => joinList(slug, { name: name.trim() || undefined, email: email.trim(), phone: phone.trim() || undefined }) });
  const primary = design.theme.primary;
  const ink = readableTextOn(primary);
  const field = 'h-11 w-full min-w-0 rounded-lg border-0 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2';

  return (
    <section aria-label={heading.trim() || 'Join the list'} className="mx-auto max-w-7xl px-4 pt-10 sm:pt-16">
      <div className="rounded-2xl px-6 py-10 sm:px-10 sm:py-12" style={{ backgroundColor: primary, color: ink }}>
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-balance text-2xl font-semibold sm:text-3xl">{heading.trim() || 'Join the list'}</h2>
          {text.trim() && <p className="mt-2 opacity-90">{text}</p>}
          {join.isSuccess ? (
            <p role="status" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 font-semibold">
              <Check className="h-4 w-4" aria-hidden="true" /> You&apos;re on the list. Thank you!
            </p>
          ) : (
            <form
              className="mt-6 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                if (preview) return; // the editor preview never signs anyone up
                join.mutate();
              }}
            >
              <label className="sr-only" htmlFor={`${section.id}-name`}>Your name</label>
              <input id={`${section.id}-name`} className={field} placeholder="Your name" autoComplete="name" maxLength={120}
                value={name} onChange={(e) => setName(e.target.value)} />
              <label className="sr-only" htmlFor={`${section.id}-email`}>Email</label>
              <input id={`${section.id}-email`} className={field} type="email" required placeholder="Email" autoComplete="email" maxLength={160}
                value={email} onChange={(e) => setEmail(e.target.value)} />
              {askPhone && (
                <>
                  <label className="sr-only" htmlFor={`${section.id}-phone`}>Phone (optional)</label>
                  <input id={`${section.id}-phone`} className={`${field} sm:col-span-2`} type="tel" placeholder="Phone (optional)" autoComplete="tel" maxLength={40}
                    value={phone} onChange={(e) => setPhone(e.target.value)} />
                </>
              )}
              <button type="submit" disabled={join.isPending}
                className="h-11 rounded-lg px-6 text-sm font-semibold shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60 sm:row-start-1 sm:col-start-3"
                style={{ backgroundColor: ink, color: primary }}>
                {join.isPending ? 'Joining…' : buttonLabel.trim() || 'Join'}
              </button>
            </form>
          )}
          {join.isError && <p role="alert" className="mt-3 text-sm font-medium">{getApiError(join.error, 'Could not add you. Please try again.')}</p>}
          <p className="mt-4 text-xs opacity-75">We&apos;ll only use your details to tell you about this store.</p>
        </div>
      </div>
    </section>
  );
}
