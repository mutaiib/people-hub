// CSV text for a download (006 Story 9 check 8). Pure: no database, clock or network.

/** A cell that would start with one of these is read as a formula by a spreadsheet. */
const FORMULA_START = /^[=+\-@\t\r]/;

/** One cell: a leading = + - @ gets a ' in front, and a cell with a quote, comma or new line is quoted. */
export function csvCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Rows of cells as CSV, with a new line after each row (CRLF, as RFC 4180 says). */
export function toCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map(csvCell).join(",") + "\r\n").join("");
}
