/** Turn an uploaded .csv or .txt file into newline-separated identifiers. */

const IDENTIFIER = /^[A-Z0-9][A-Z0-9-]{3,24}$/i;
const HEADER_WORDS =
  /^(cin|llpin|identifier|identifiers|company|company name|entity|type|status)$/i;

/** Minimal RFC-4180 parser: quoted fields, embedded commas, CRLF. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Pull identifier-looking cells out of a CSV, or return a .txt file verbatim. */
export function extractIdentifiers(fileName: string, text: string): string {
  if (!/\.csv$/i.test(fileName)) return text;

  const found = parseCsvRows(text)
    .flat()
    .map((cell) => cell.trim().replace(/^['"]|['"]$/g, ''))
    .filter((cell) => cell !== '' && !HEADER_WORDS.test(cell) && IDENTIFIER.test(cell));

  return found.length > 0 ? found.join('\n') : text;
}

export const ACCEPTED_FILE_TYPES = '.csv,.txt,text/csv,text/plain';
