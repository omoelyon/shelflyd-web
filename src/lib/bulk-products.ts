/**
 * Reading a seller's spreadsheet of products (Excel, CSV, or cells pasted from Excel / Google Sheets) into rows the
 * bulk upload page can show, fix and send. The server checks everything again (duplicates, categories, limits);
 * this file only turns cells into values and catches what can't be sent at all (a price that isn't a number).
 */

/** The most rows one upload can carry. Mirrored by BulkProducts.MAX_ROWS on the server. */
export const MAX_BULK_ROWS = 500;

export interface DraftRow {
  /** Local key for React and photo uploads; not sent. */
  id: string;
  name: string;
  price: string;
  unit: string;
  stock: string;
  cost: string;
  category: string;
  description: string;
  images: string[];
  /** True when some photos are links from the sheet (used as they are, from the site they're on). */
  linked?: boolean;
}

export type DraftField = Exclude<keyof DraftRow, 'id' | 'images' | 'linked'>;

/** The columns, in template order, and the header names we recognise for each (after lower-casing and dropping symbols). */
export const COLUMNS: { field: DraftField; title: string; hint: string; required?: boolean; aliases: string[] }[] = [
  { field: 'name', title: 'Product name', hint: 'Required. Each name once per store.', required: true, aliases: ['productname', 'name', 'product', 'item', 'itemname', 'title'] },
  { field: 'price', title: 'Price', hint: 'Required, in naira. 1500 or ₦1,500.', required: true, aliases: ['price', 'pricengn', 'pricenaira', 'sellingprice', 'amount', 'costtocustomer'] },
  { field: 'unit', title: 'Sold per', hint: 'Piece, Kg, Bag, Carton… Blank means Piece.', aliases: ['soldper', 'unit', 'per', 'unitname', 'measure'] },
  { field: 'stock', title: 'In stock', hint: 'How many you have. Blank if you don’t count.', aliases: ['instock', 'stock', 'quantity', 'qty', 'available', 'stockquantity'] },
  { field: 'cost', title: 'Cost price', hint: 'What one costs you. Only you see it.', aliases: ['costprice', 'cost', 'whatitcostsyou', 'buyingprice', 'unitcost'] },
  { field: 'category', title: 'Category', hint: 'E.g. Cakes. New ones are created.', aliases: ['category', 'categories', 'type', 'group'] },
  { field: 'description', title: 'Description', hint: 'Up to 1,000 characters.', aliases: ['description', 'details', 'about', 'desc'] },
];

/** The optional Photos column: links to photos online, used as they are. */
export const PHOTO_COLUMN = {
  title: 'Photos',
  hint: 'Links to photos online, up to 5, separated by commas. The first is the cover.',
  aliases: ['photos', 'photo', 'photolinks', 'photolink', 'photourl', 'photourls', 'images', 'image', 'imageurl', 'imageurls', 'imagelinks', 'imagelink', 'pictures', 'picture', 'pics'],
};

/** Splits a cell of photo links: commas, spaces, semicolons, pipes or line breaks between them. */
export function photoLinks(cell: string): string[] {
  return cell.split(/[\s,;|]+/).map((s) => s.trim()).filter(Boolean);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');

let counter = 0;
export const newRowId = () => `r${Date.now().toString(36)}${(counter++).toString(36)}`;

export function emptyRow(): DraftRow {
  return { id: newRowId(), name: '', price: '', unit: '', stock: '', cost: '', category: '', description: '', images: [] };
}

type Cell = string | number | boolean | Date | null | undefined;

function cellText(c: Cell): string {
  if (c == null) return '';
  if (c instanceof Date) return c.toISOString().slice(0, 10);
  if (typeof c === 'number') return Number.isInteger(c) ? String(c) : String(Math.round(c * 100) / 100);
  return String(c).trim();
}

export class SheetError extends Error {}

/**
 * Rows of cells (first row = headers) → draft rows. Matches columns by header name, in any order, ignoring extra
 * columns and blank rows. Throws SheetError with a message for the seller when it can't make sense of the sheet.
 */
export function rowsFromCells(cells: Cell[][]): DraftRow[] {
  const nonEmpty = cells.filter((r) => r.some((c) => cellText(c) !== ''));
  if (nonEmpty.length === 0) throw new SheetError('The file is empty.');
  // The header row is the first one that names a product column (some sheets have a title row above it).
  const headerIndex = nonEmpty.findIndex((r) => r.some((c) => COLUMNS[0].aliases.includes(norm(cellText(c)))));
  if (headerIndex < 0) {
    throw new SheetError('We couldn’t find a “Product name” column. Use the template, or make sure the first row has the column names.');
  }
  const header = nonEmpty[headerIndex].map((c) => norm(cellText(c)));
  const columnOf: Partial<Record<DraftField, number>> = {};
  for (const col of COLUMNS) {
    const i = header.findIndex((h) => col.aliases.includes(h));
    if (i >= 0) columnOf[col.field] = i;
  }
  const photoColumn = header.findIndex((h) => PHOTO_COLUMN.aliases.includes(h));
  if (columnOf.price === undefined) throw new SheetError('We couldn’t find a “Price” column. Use the template, or name the column “Price”.');

  const body = nonEmpty.slice(headerIndex + 1);
  if (body.length === 0) throw new SheetError('There are no products under the column names.');
  if (body.length > MAX_BULK_ROWS) {
    throw new SheetError(`That’s ${body.length} products. Upload up to ${MAX_BULK_ROWS} at a time: split the sheet and upload it in parts.`);
  }
  return body.map((r) => {
    const get = (f: DraftField) => (columnOf[f] === undefined ? '' : cellText(r[columnOf[f]!]));
    const images = photoColumn < 0 ? [] : photoLinks(cellText(r[photoColumn]));
    return { id: newRowId(), name: get('name'), price: get('price'), unit: get('unit'), stock: get('stock'), cost: get('cost'), category: get('category'), description: get('description'), images, linked: images.length > 0 };
  });
}

/** CSV or tab-separated text (pasted cells) → rows of cells. Handles quoted cells with commas, quotes and line breaks. */
export function parseDelimited(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = firstLine.includes('\t') ? '\t' : (firstLine.split(';').length > firstLine.split(',').length ? ';' : ',');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Reads an uploaded .xlsx or .csv file. */
export async function readSpreadsheet(file: File): Promise<DraftRow[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.txt') || file.type === 'text/csv') {
    return rowsFromCells(parseDelimited(await file.text()));
  }
  if (name.endsWith('.xlsx')) {
    const { readSheet } = await import('read-excel-file/browser');
    try {
      return rowsFromCells(await readSheet(file));
    } catch (e) {
      if (e instanceof SheetError) throw e;
      throw new SheetError('We couldn’t read that Excel file. Save it again as .xlsx or .csv and try again.');
    }
  }
  if (name.endsWith('.xls') || name.endsWith('.numbers') || name.endsWith('.ods')) {
    throw new SheetError('Save the file as Excel (.xlsx) or CSV first: File → Save as / Download.');
  }
  throw new SheetError('Upload an Excel (.xlsx) or CSV file.');
}

/** "₦1,500", "N1500", "1 500.50" → 1500.5; "" → null; anything else → NaN. */
export function parseAmount(raw: string): number | null {
  const t = raw.trim().replace(/^(₦|ngn|n)\s*/i, '').replace(/[,\s]/g, '');
  if (t === '') return null;
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

/** Problems the page can see without asking the server: values that aren't numbers, and missing essentials. */
export function localProblems(row: DraftRow): string[] {
  const out: string[] = [];
  if (!row.name.trim()) out.push('Add a product name');
  const price = parseAmount(row.price);
  if (price === null) out.push('Add a price');
  else if (Number.isNaN(price)) out.push('Price isn’t a number');
  if (Number.isNaN(parseAmount(row.stock))) out.push('“In stock” isn’t a number');
  if (Number.isNaN(parseAmount(row.cost))) out.push('Cost price isn’t a number');
  return out;
}

export interface BulkRowRequest {
  name: string;
  price: number | null;
  unitName: string | null;
  stock: number | null;
  costPrice: number | null;
  category: string | null;
  description: string | null;
  images: string[] | null;
}

const orNull = (s: string) => (s.trim() === '' ? null : s.trim());
const num = (s: string) => { const n = parseAmount(s); return n === null || Number.isNaN(n) ? null : n; };

export function toRequest(row: DraftRow): BulkRowRequest {
  return {
    name: row.name.trim(),
    price: num(row.price),
    unitName: orNull(row.unit),
    stock: num(row.stock),
    costPrice: num(row.cost),
    category: orNull(row.category),
    description: orNull(row.description),
    images: row.images.length ? row.images : null,
  };
}

/** The template: column names only, so nothing in it gets uploaded by mistake. Opens in Excel and Google Sheets. */
export function downloadTemplate() {
  // ﻿ (byte order mark) tells Excel the file is UTF-8, so ₦ and accents show correctly.
  const csv = '﻿' + [...COLUMNS.map((c) => c.title), PHOTO_COLUMN.title].join(',') + '\r\n';
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'shelflyd-products.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
