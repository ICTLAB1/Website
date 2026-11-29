/**
 * The hand-off to a distributor's portal and back.
 *
 * Neither Ingram Micro nor Savex is connected by API, so staff work between this
 * panel and their web portals. These two functions make that less error-prone:
 * one produces a sheet of orders to key in or upload there, the other reads back
 * what staff paste in (distributor order numbers, subscription IDs, status).
 */

const quote = (value: string | number | null | undefined) => {
  const text = String(value ?? "");
  // A cell that starts with = + - @ would be read as a formula by a spreadsheet.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Any rows to CSV, with formula-neutralised, quoted cells. */
export function toCsv(rows: Array<Array<string | number | null | undefined>>): string {
  return rows.map((row) => row.map(quote).join(",")).join("\r\n") + "\r\n";
}

export type SheetLine = {
  reference: string;
  reseller: string;
  customer: string;
  tenantDomain: string;
  sku: string;
  product: string;
  seats: number;
  costUnitMinor: number | null;
};

export function orderSheetCsv(lines: SheetLine[]): string {
  const header = ["Order", "Reseller", "Customer", "Tenant domain", "SKU", "Product", "Seats", "Cost per seat (INR)"];
  const rows = lines.map((l) => [l.reference, l.reseller, l.customer, l.tenantDomain, l.sku, l.product, l.seats, l.costUnitMinor == null ? "" : (l.costUnitMinor / 100).toFixed(2)]);
  return [header, ...rows].map((row) => row.map(quote).join(",")).join("\r\n") + "\r\n";
}

export type ImportRow = { reference: string; status: "SUBMITTED" | "PROVISIONED" | "NEEDS_ATTENTION" | null; channelOrderRef: string | null; sku: string | null; subscriptionRef: string | null; renewsAt: string | null; message: string | null };

/** Splits one CSV record, honouring double-quoted cells. */
function splitRecord(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i += 1; } else if (ch === '"') inQuotes = false; else current += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === "," || ch === "\t") { cells.push(current.trim()); current = ""; } else current += ch;
  }
  cells.push(current.trim());
  return cells;
}

const STATUS: Record<string, ImportRow["status"]> = { submitted: "SUBMITTED", provisioned: "PROVISIONED", "needs attention": "NEEDS_ATTENTION", "needs_attention": "NEEDS_ATTENTION", "": null };

/**
 * Columns, in any order, matched by header: order, status, distributor order,
 * sku, subscription, renews, message. Unknown columns are ignored.
 */
export function parseImport(text: string): { rows: ImportRow[]; errors: string[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 2) return { rows: [], errors: ["Paste a header row and at least one data row."] };
  const header = splitRecord(lines[0]!).map((h) => h.toLowerCase());
  const col = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const idx = { ref: col("order", "reference"), status: col("status"), dist: col("distributor order", "channel order", "channel ref"), sku: col("sku"), sub: col("subscription", "subscription id"), renews: col("renews", "renews on"), message: col("message") };
  if (idx.ref === -1) return { rows: [], errors: ['The header row needs an "Order" column.'] };
  const rows: ImportRow[] = [];
  const errors: string[] = [];
  lines.slice(1).forEach((line, n) => {
    const cells = splitRecord(line);
    const get = (i: number) => (i === -1 ? "" : (cells[i] ?? "").trim());
    const status = STATUS[get(idx.status).toLowerCase()];
    if (status === undefined) { errors.push(`Row ${n + 2}: unknown status "${get(idx.status)}".`); return; }
    if (!get(idx.ref)) { errors.push(`Row ${n + 2}: no order reference.`); return; }
    rows.push({ reference: get(idx.ref), status, channelOrderRef: get(idx.dist) || null, sku: get(idx.sku) || null, subscriptionRef: get(idx.sub) || null, renewsAt: get(idx.renews) || null, message: get(idx.message) || null });
  });
  return { rows, errors };
}
