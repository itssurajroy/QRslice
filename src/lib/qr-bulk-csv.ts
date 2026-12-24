/**
 * Phase 2: Safe CSV export/import helpers for Dynamic QR codes.
 * - Guards against CSV formula injection (=, +, -, @, tab, CR).
 * - Validates destination URLs (http/https only; blocks javascript:, data:, file:, localhost).
 */

export interface BulkQrRowInput {
  code: string;
  label?: string;
  destinationUrl: string;
  folder?: string;
  tags?: string[];
}

export interface BulkQrParseResult {
  valid: BulkQrRowInput[];
  errors: { row: number; message: string }[];
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? "");
  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildQrCsv(
  rows: Array<{
    code: string;
    label?: string | null;
    destinationUrl?: string | null;
    status?: string | null;
    scanCount?: number | null;
    folder?: string | null;
    tags?: string[] | null;
  }>,
): string {
  const header = ["code", "label", "destination_url", "status", "scans", "folder", "tags"];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        escapeCsvCell(r.code),
        escapeCsvCell(r.label ?? ""),
        escapeCsvCell(r.destinationUrl ?? ""),
        escapeCsvCell(r.status ?? ""),
        escapeCsvCell(r.scanCount ?? 0),
        escapeCsvCell(r.folder ?? ""),
        escapeCsvCell((r.tags ?? []).join("|")),
      ].join(","),
    );
  }
  return lines.join("\n");
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseBulkQrCsv(csvText: string, maxRows = 500): BulkQrParseResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) {
    return { valid: [], errors: [{ row: 1, message: "CSV is empty." }] };
  }

  const headers = splitCsvLine(lines[0] ?? "").map((h) => h.toLowerCase());
  const codeIdx = headers.indexOf("code");
  const urlIdx =
    headers.indexOf("destination_url") >= 0
      ? headers.indexOf("destination_url")
      : headers.indexOf("url");
  const labelIdx = headers.indexOf("label");
  const folderIdx = headers.indexOf("folder");
  const tagsIdx = headers.indexOf("tags");

  if (codeIdx === -1 || urlIdx === -1) {
    return {
      valid: [],
      errors: [{ row: 1, message: "Required headers missing: code, destination_url." }],
    };
  }

  const valid: BulkQrRowInput[] = [];
  const errors: { row: number; message: string }[] = [];
  const dataLines = lines.slice(1, maxRows + 1);

  dataLines.forEach((line, idx) => {
    const rowNum = idx + 2;
    const cols = splitCsvLine(line);
    const code = (cols[codeIdx] ?? "").trim();
    const destinationUrl = (cols[urlIdx] ?? "").trim();
    if (!code) {
      errors.push({ row: rowNum, message: "Missing code." });
      return;
    }
    if (!isSafeHttpUrl(destinationUrl)) {
      errors.push({
        row: rowNum,
        message: "Invalid destination URL (must be public http/https).",
      });
      return;
    }
    const label = labelIdx >= 0 ? cols[labelIdx] : undefined;
    const folder = folderIdx >= 0 ? cols[folderIdx] : undefined;
    const rawTags = tagsIdx >= 0 ? cols[tagsIdx] : "";
    const tags = rawTags
      ? rawTags
          .split("|")
          .map((t) => t.trim())
          .filter(Boolean)
      : undefined;
    valid.push({ code, destinationUrl, label, folder, tags });
  });

  if (lines.length - 1 > maxRows) {
    errors.push({
      row: maxRows + 2,
      message: `CSV exceeds max limit of ${maxRows} rows; extra rows ignored.`,
    });
  }

  return { valid, errors };
}
