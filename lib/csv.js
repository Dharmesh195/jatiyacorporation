// Excel and Sheets treat a leading =, +, - or @ as a formula, so a field like
// "=cmd|'/c calc'!A1" runs when someone opens the export. Prefixing with an apostrophe
// forces it to be read as text. This is why exports get escaped, not just quoted.
const RISKY_FIRST_CHAR = /^[=+@\t\r-]/;

export function csvCell(value) {
  if (value === null || value === undefined) return '';
  let s = String(value);
  if (RISKY_FIRST_CHAR.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export const csvRow = (values) => values.map(csvCell).join(',');

/** Join rows with CRLF, which is what Excel expects. */
export const csvDocument = (rows) => rows.map(csvRow).join('\r\n');
