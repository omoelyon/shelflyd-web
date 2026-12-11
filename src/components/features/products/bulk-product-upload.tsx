'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, ImagePlus, Loader2, Plus, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ProductImagesField from '@/components/features/products/product-images-field';
import { getApiError, cn } from '@/lib/utils';
import type { BulkCheckResult, BulkProductsTarget } from '@/lib/api/products';
import {
  COLUMNS, PHOTO_COLUMN, MAX_BULK_ROWS, SheetError, emptyRow, localProblems, parseDelimited, readSpreadsheet, rowsFromCells, toRequest,
  downloadTemplate, type DraftField, type DraftRow,
} from '@/lib/bulk-products';

/**
 * Adding many products from a spreadsheet, for the seller's own store or (in the admin) any store:
 * 1. download the template or use your own sheet, 2. upload it or paste the cells, 3. fix any rows the check flags and
 * add photos, 4. add them all. Nothing is saved until the last step, and then every row is added or none.
 */
export default function BulkProductUpload({ target, productsHref, storeName }: {
  target: BulkProductsTarget;
  /** Where "See your products" goes afterwards. */
  productsHref: string;
  /** Shown when Shelflyd staff upload for someone else's store. */
  storeName?: string;
}) {
  const [rows, setRows] = useState<DraftRow[] | null>(null);
  const [created, setCreated] = useState<{ count: number; newCategories: string[] } | null>(null);

  if (created) {
    return (
      <div className="rounded-2xl bg-(--d-surface) p-8 text-center shadow-card-md">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-semibold text-(--d-ink)">
          {created.count} product{created.count === 1 ? '' : 's'} added{storeName ? ` to ${storeName}` : ''}
        </h2>
        <p className="mt-1 text-sm text-(--d-muted)">
          They’re live in the store now.{created.newCategories.length ? ` New categories: ${created.newCategories.join(', ')}.` : ''}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href={productsHref} className="inline-flex h-9 items-center rounded-lg bg-(--d-strong) px-4 text-sm font-semibold text-white hover:opacity-90">See the products</Link>
          <Button variant="outline" onClick={() => { setCreated(null); setRows(null); }}>Upload more</Button>
        </div>
      </div>
    );
  }

  if (!rows) return <PickSheet onRows={setRows} storeName={storeName} />;
  return (
    <ReviewRows rows={rows} setRows={setRows} target={target} storeName={storeName}
      onStartAgain={() => setRows(null)}
      onCreated={(count, newCategories) => setCreated({ count, newCategories })} />
  );
}

// ── Step 1: get the rows in ─────────────────────────────────────────────────────────────────────────────────────────

function PickSheet({ onRows, storeName }: { onRows: (rows: DraftRow[]) => void; storeName?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  const [dragging, setDragging] = useState(false);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    setReading(true);
    try {
      onRows(await readSpreadsheet(file));
    } catch (e) {
      setProblem(e instanceof SheetError ? e.message : 'We couldn’t read that file. Save it as .xlsx or .csv and try again.');
    } finally {
      setReading(false);
      if (input.current) input.current.value = '';
    }
  };

  const usePasted = () => {
    setProblem(null);
    try {
      onRows(rowsFromCells(parseDelimited(pasted)));
    } catch (e) {
      setProblem(e instanceof SheetError ? e.message : 'We couldn’t read those cells.');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-5 rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
        <div>
          <h2 className="text-base font-semibold text-(--d-ink)">Upload your spreadsheet</h2>
          <p className="mt-1 text-sm text-(--d-muted)">
            Excel (.xlsx) or CSV, up to {MAX_BULK_ROWS} products. You’ll check every row before anything is added{storeName ? ` to ${storeName}` : ''}.
          </p>
        </div>

        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); void read(e.dataTransfer.files[0]); }}
          className={cn('flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors',
            dragging ? 'border-(--d-accent) bg-(--d-accent-soft)' : 'border-(--d-line-strong) bg-(--d-surface-2)')}>
          <FileSpreadsheet className="h-8 w-8 text-(--d-muted)" aria-hidden="true" />
          <p className="text-sm text-(--d-ink-2)">Drop your file here, or</p>
          <Button type="button" onClick={() => input.current?.click()} disabled={reading}>
            {reading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Upload className="mr-1.5 h-4 w-4" />}
            {reading ? 'Reading…' : 'Choose a file'}
          </Button>
          <input ref={input} type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only"
            onChange={(e) => void read(e.target.files?.[0])} aria-label="Spreadsheet file" />
        </div>

        {problem && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {problem}
          </p>
        )}

        {pasting ? (
          <div className="space-y-2">
            <label htmlFor="bulk-paste" className="text-sm font-medium text-(--d-ink)">Paste the cells, column names included</label>
            <Textarea id="bulk-paste" rows={6} value={pasted} onChange={(e) => setPasted(e.target.value)}
              placeholder={'Product name\tPrice\tSold per\nChocolate cake\t15000\tPiece'} className="font-mono text-xs" />
            <div className="flex gap-2">
              <Button type="button" onClick={usePasted} disabled={!pasted.trim()}>Use these rows</Button>
              <Button type="button" variant="ghost" onClick={() => setPasting(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-(--d-muted)">
            Using Google Sheets or Excel on your phone?{' '}
            <button type="button" onClick={() => setPasting(true)} className="font-medium text-(--d-accent) hover:underline">Copy the cells and paste them instead</button>.
          </p>
        )}
      </section>

      <aside className="h-fit space-y-4 rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
        <div>
          <h2 className="text-sm font-semibold text-(--d-ink)">Start from the template</h2>
          <p className="mt-1 text-sm text-(--d-muted)">Fill one product per row. Only name and price are required.</p>
        </div>
        <Button type="button" variant="outline" className="w-full" onClick={downloadTemplate}>
          <Download className="mr-1.5 h-4 w-4" /> Download the template
        </Button>
        <dl className="space-y-2.5 text-sm">
          {COLUMNS.map((c) => (
            <div key={c.field}>
              <dt className="font-medium text-(--d-ink)">{c.title}{c.required && <span className="text-red-600"> *</span>}</dt>
              <dd className="text-(--d-muted)">{c.hint}</dd>
            </div>
          ))}
          <div>
            <dt className="font-medium text-(--d-ink)">{PHOTO_COLUMN.title}</dt>
            <dd className="text-(--d-muted)">{PHOTO_COLUMN.hint}</dd>
          </div>
        </dl>
        <p className="text-xs text-(--d-faint)">
          Using your own sheet? Name the columns like these, in any order. Extra columns are ignored. No photo links? Add photos to each row in the next step.
        </p>
      </aside>
    </div>
  );
}

// ── Step 2: check, fix, add photos, import ──────────────────────────────────────────────────────────────────────────

function ReviewRows({ rows, setRows, target, storeName, onStartAgain, onCreated }: {
  rows: DraftRow[];
  setRows: React.Dispatch<React.SetStateAction<DraftRow[] | null>>;
  target: BulkProductsTarget;
  storeName?: string;
  onStartAgain: () => void;
  onCreated: (count: number, newCategories: string[]) => void;
}) {
  // The server's answer, keyed by row id (the rows can be edited while it's on its way).
  const [server, setServer] = useState<{ problems: Map<string, string[]>; newCategories: string[] } | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);
  const [importing, setImporting] = useState(false);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [photosFor, setPhotosFor] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const sequence = useRef(0);

  const runCheck = useCallback(async (current: DraftRow[]) => {
    const seq = ++sequence.current;
    setChecking(true);
    try {
      const result: BulkCheckResult = await target.check(current.map(toRequest));
      if (seq !== sequence.current) return;
      const problems = new Map<string, string[]>();
      for (const p of result.problems) if (current[p.row]) problems.set(current[p.row].id, p.problems);
      setServer({ problems, newCategories: result.newCategories });
      setCheckFailed(false);
    } catch {
      if (seq === sequence.current) setCheckFailed(true);
    } finally {
      if (seq === sequence.current) setChecking(false);
    }
  }, [target]);

  // Check again a moment after the seller stops typing.
  useEffect(() => {
    if (rows.length === 0) return;
    const t = window.setTimeout(() => void runCheck(rows), 600);
    return () => window.clearTimeout(t);
  }, [rows, runCheck]);

  const problemsOf = useCallback((row: DraftRow): string[] => {
    const local = localProblems(row);
    const remote = (server?.problems.get(row.id) ?? []).filter((p) =>
      !local.includes(p) && !(p === 'Add a price' && local.some((l) => l.startsWith('Price'))));
    return [...local, ...remote];
  }, [server]);

  const withProblems = useMemo(() => rows.filter((r) => problemsOf(r).length > 0).length, [rows, problemsOf]);
  const ready = rows.length - withProblems;
  const shown = onlyProblems ? rows.filter((r) => problemsOf(r).length > 0) : rows;
  const hasLinks = rows.some((r) => r.linked && r.images.length > 0);
  const canImport = rows.length > 0 && withProblems === 0 && !!server && !checking && !checkFailed && !importing && !uploading;

  const edit = useCallback((id: string, field: DraftField, value: string) => {
    setRows((all) => all && all.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  }, [setRows]);
  const remove = useCallback((id: string) => setRows((all) => all && all.filter((r) => r.id !== id)), [setRows]);
  const setImages = (id: string, images: string[]) => setRows((all) => all && all.map((r) => (r.id === id ? { ...r, images } : r)));

  const addAll = async () => {
    setImporting(true);
    try {
      const result = await target.import(rows.map(toRequest));
      onCreated(result.created, result.newCategories);
    } catch (e) {
      const details = (e as { response?: { data?: { details?: BulkCheckResult } } }).response?.data?.details;
      if (details?.problems) {
        const problems = new Map<string, string[]>();
        for (const p of details.problems) if (rows[p.row]) problems.set(rows[p.row].id, p.problems);
        setServer({ problems, newCategories: details.newCategories ?? [] });
        setOnlyProblems(true);
      }
      toast.error(getApiError(e, 'We couldn’t add the products. Nothing was saved; try again.'));
    } finally {
      setImporting(false);
    }
  };

  const photoRow = rows.find((r) => r.id === photosFor);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-(--d-surface) px-5 py-4 shadow-card-md">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-(--d-ink)">
            {rows.length} product{rows.length === 1 ? '' : 's'}
            {storeName && <span className="font-normal text-(--d-muted)"> for {storeName}</span>}
          </p>
          <p className="mt-0.5 flex items-center gap-2 text-sm" aria-live="polite">
            {checking && !server ? (
              <span className="inline-flex items-center gap-1.5 text-(--d-muted)"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking…</span>
            ) : checkFailed ? (
              <span className="text-red-700 dark:text-red-300">We couldn’t check the rows. <button type="button" className="font-medium underline" onClick={() => void runCheck(rows)}>Try again</button></span>
            ) : (
              <>
                <span className="text-emerald-700 dark:text-emerald-400">{ready} ready</span>
                {withProblems > 0 && <span className="text-red-700 dark:text-red-300">· {withProblems} to fix</span>}
                {checking && <Loader2 className="h-3.5 w-3.5 animate-spin text-(--d-faint)" aria-label="Checking" />}
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {withProblems > 0 && (
            <label className="inline-flex items-center gap-2 text-sm text-(--d-ink-2)">
              <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} className="h-4 w-4 accent-(--d-strong)" />
              Only rows to fix
            </label>
          )}
          <Button type="button" variant="ghost" onClick={onStartAgain}>Start again</Button>
        </div>
      </div>

      {server && server.newCategories.length > 0 && (
        <p className="rounded-xl bg-(--d-accent-soft) px-4 py-3 text-sm text-(--d-ink)">
          New categories will be created: <strong>{server.newCategories.join(', ')}</strong>. If one is a typo, fix it below so it matches an existing category.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl bg-(--d-surface) shadow-card-md">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-(--d-line) text-left text-xs font-semibold uppercase tracking-wide text-(--d-muted)">
              <th scope="col" className="w-10 px-3 py-2.5">#</th>
              <th scope="col" className="w-16 px-2 py-2.5">Photos</th>
              {COLUMNS.map((c) => <th key={c.field} scope="col" className="px-2 py-2.5">{c.title}{c.required && <span className="text-red-600"> *</span>}</th>)}
              <th scope="col" className="w-10 px-2 py-2.5"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <RowEditor key={row.id} row={row} index={rows.indexOf(row)} problems={problemsOf(row)}
                onEdit={edit} onRemove={remove} onPhotos={setPhotosFor} />
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="px-5 py-8 text-center text-sm text-(--d-muted)">No rows to show.</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={rows.length >= MAX_BULK_ROWS}
          onClick={() => { setOnlyProblems(false); setRows((all) => all && [...all, emptyRow()]); }}>
          <Plus className="mr-1 h-4 w-4" /> Add a row
        </Button>
      </div>

      {/* Stays in view at the bottom of the page while the seller scrolls through the rows. */}
      <div className="sticky bottom-24 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--d-line) bg-(--d-surface) px-5 py-3 shadow-[0_8px_30px_rgba(9,20,38,0.12)] md:bottom-4">
        <p className="text-sm text-(--d-muted)">
          {withProblems > 0
            ? `Fix the ${withProblems} row${withProblems === 1 ? '' : 's'} marked in red, or remove ${withProblems === 1 ? 'it' : 'them'}.`
            : uploading ? 'Waiting for photos to finish uploading…'
            : hasLinks ? 'Everything is ready. Photos from links are shown straight from the site they’re on.'
            : 'Everything is ready. Products go live as soon as they’re added.'}
        </p>
        <Button type="button" onClick={addAll} disabled={!canImport}>
          {importing ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
          {importing ? 'Adding…' : `Add ${rows.length} product${rows.length === 1 ? '' : 's'}`}
        </Button>
      </div>

      <Dialog open={!!photoRow} onOpenChange={(open) => { if (!open && !uploading) setPhotosFor(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Photos for {photoRow?.name || 'this product'}</DialogTitle>
          </DialogHeader>
          {photoRow && (
            <ProductImagesField value={photoRow.images} onChange={(urls) => setImages(photoRow.id, urls)} onBusyChange={setUploading} />
          )}
          <div className="flex justify-end">
            <Button type="button" disabled={uploading} onClick={() => setPhotosFor(null)}>{uploading ? 'Uploading…' : 'Done'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const RowEditor = memo(function RowEditor({ row, index, problems, onEdit, onRemove, onPhotos }: {
  row: DraftRow;
  index: number;
  problems: string[];
  onEdit: (id: string, field: DraftField, value: string) => void;
  onRemove: (id: string) => void;
  onPhotos: (id: string) => void;
}) {
  const bad = problems.length > 0;
  const problemId = `row-${row.id}-problems`;
  // A photo link that doesn't load here (a web page, not a picture) won't copy either: say so now.
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null);
  const cover = row.images[0];
  const coverBroken = !!cover && brokenPhoto === cover;
  return (
    <>
      <tr className={cn('align-top', !bad && 'border-b border-(--d-line)', bad && 'bg-red-50/60 dark:bg-red-500/5')}>
        <td className="px-3 py-2 pt-3.5 font-mono text-xs tabular-nums text-(--d-faint)">{index + 1}</td>
        <td className="px-2 py-2">
          <button type="button" onClick={() => onPhotos(row.id)}
            aria-label={coverBroken ? `Row ${index + 1}: the photo link doesn't show a picture. Change the photos` : `Photos for row ${index + 1}`}
            title={coverBroken ? 'This link doesn’t show a picture. It needs to be a direct link to a photo.' : undefined}
            className={cn('relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border bg-(--d-surface-2) text-(--d-muted) hover:border-(--d-accent) hover:text-(--d-accent)',
              coverBroken ? 'border-red-500 text-red-600' : 'border-(--d-line)')}>
            {cover && !coverBroken ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" referrerPolicy="no-referrer" onError={() => setBrokenPhoto(cover)} className="h-full w-full object-cover" />
            ) : coverBroken ? <AlertTriangle className="h-4 w-4" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
            {row.images.length > 1 && <span className="absolute bottom-0 right-0 rounded-tl bg-black/60 px-1 text-[10px] font-semibold text-white">{row.images.length}</span>}
          </button>
        </td>
        {COLUMNS.map((c) => (
          <td key={c.field} className={cn('px-2 py-2', c.field === 'description' ? 'min-w-56' : c.field === 'name' ? 'min-w-48' : 'min-w-24')}>
            <input
              value={row[c.field]}
              onChange={(e) => onEdit(row.id, c.field, e.target.value)}
              aria-label={`${c.title}, row ${index + 1}`}
              aria-describedby={bad ? problemId : undefined}
              inputMode={c.field === 'price' || c.field === 'stock' || c.field === 'cost' ? 'decimal' : undefined}
              placeholder={c.field === 'unit' ? 'Piece' : undefined}
              className="h-9 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2.5 text-sm text-(--d-ink) outline-none placeholder:text-(--d-faint) focus:border-(--d-accent) focus:ring-2 focus:ring-(--d-accent)/20"
            />
          </td>
        ))}
        <td className="px-2 py-2">
          <button type="button" onClick={() => onRemove(row.id)} aria-label={`Remove row ${index + 1}`}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-(--d-muted) hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </td>
      </tr>
      {bad && (
        <tr className="border-b border-(--d-line) bg-red-50/60 dark:bg-red-500/5">
          <td />
          <td colSpan={COLUMNS.length + 2} id={problemId} className="px-2 pb-2.5 text-xs text-red-700 dark:text-red-300">
            {problems.join(' · ')}
          </td>
        </tr>
      )}
    </>
  );
});
