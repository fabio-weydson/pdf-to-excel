import { Parser } from 'json2csv';
import * as XLSX from 'xlsx';

/**
 * CSV that opens straight in Excel. Excel in Portuguese splits columns on ";"
 * and reads "," as the decimal mark, so pt-BR (the default) uses both; English
 * keeps "," and ".". The UTF-8 BOM makes Excel show accents correctly.
 */
export const convertToCsv = (data, { locale = 'pt-BR' } = {}) => {
  try {
    if (!data || data.length === 0) return '';
    const portuguese = !String(locale).toLowerCase().startsWith('en');
    const rows = portuguese
      ? data.map((row) => {
          const amount = Number(row.amount);
          return Number.isFinite(amount) ? { ...row, amount: amount.toFixed(2).replace('.', ',') } : row;
        })
      : data;
    const parser = new Parser({ delimiter: portuguese ? ';' : ',', withBOM: true });
    const csv = parser.parse(rows);
    return csv;
  } catch (error) {
    console.error('Error converting to CSV:', error);
    throw new Error('Failed to convert to CSV');
  }
};

export const convertToExcel = (data) => {
  try {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Transactions');
    const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
    return buffer;
  } catch (error) {
    console.error('Error converting to Excel:', error);
    throw new Error('Failed to convert to Excel');
  }
};

export const convertToText = (data) => {
  return data.map(t => `${t.date}\t${t.description}\t${t.amount}`).join('\n');
};

const OFX_MONTHS = {
  jan: 1, fev: 2, feb: 2, mar: 3, abr: 4, apr: 4, mai: 5, may: 5, jun: 6,
  jul: 7, ago: 8, aug: 8, set: 9, sep: 9, out: 10, oct: 10, nov: 11, dez: 12, dec: 12,
};

/**
 * Parses the date strings produced by parseBankStatementStr into "YYYYMMDD".
 * Accepts "dd/mm/yyyy", "dd-mm-yyyy", "dd/mm/yy", "dd Mon yyyy", and, from credit
 * card bills, "dd/mm" or "dd Mon" without a year: the year is taken from `now`,
 * or the previous year when that date would be in the future. Returns null if unknown.
 */
export const toOfxDate = (raw, now = new Date(), { monthFirst = false } = {}) => {
  if (!raw) return null;
  const value = String(raw).trim();
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (y, m, d) => (m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}${pad(m)}${pad(d)}` : null);
  const inferYear = (m, d) => {
    const year = now.getUTCFullYear();
    const candidate = Date.UTC(year, m - 1, d);
    return candidate > now.getTime() + 24 * 3600 * 1000 ? year - 1 : year;
  };
  const monthOf = (word) => OFX_MONTHS[word.slice(0, 3).toLowerCase()];

  // Numeric "a/b": day/month by default, month/day for US statements.
  const dm = (a, b) => (monthFirst ? [+b, +a] : [+a, +b]);

  let m;
  if ((m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return ymd(m[1], +m[2], +m[3]);
  if ((m = value.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/))) {
    const [d, mo] = dm(m[1], m[2]);
    return ymd(m[3], mo, d);
  }
  if ((m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/))) {
    const [d, mo] = dm(m[1], m[2]);
    return ymd(`20${m[3]}`, mo, d);
  }
  if ((m = value.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/))) {
    const month = monthOf(m[1]);
    if (!month) return null;
    return ymd(m[3] ?? inferYear(month, +m[2]), month, +m[2]);
  }
  if ((m = value.match(/^(\d{1,2})\s+([A-Za-zçÇ]{3,9})\.?\s+(\d{4})$/))) {
    const month = monthOf(m[2]);
    return month ? ymd(m[3], month, +m[1]) : null;
  }
  if ((m = value.match(/^(\d{1,2})\/(\d{1,2})$/))) {
    const [d, mo] = dm(m[1], m[2]);
    return ymd(inferYear(mo, d), mo, d);
  }
  if ((m = value.match(/^(\d{1,2})\s+([A-Za-zçÇ]{3,9})\.?$/))) {
    const month = monthOf(m[2]);
    return month ? ymd(inferYear(month, +m[1]), month, +m[1]) : null;
  }
  return null;
};

const sgmlEscape = (value) =>
  String(value)
    .replace(/[\r\n]+/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const ofxAmount = (value) => Number(value).toFixed(2);

/**
 * US statements print month/day. A statement is read that way only when some
 * date proves it (second number above 12) and none contradicts it; otherwise
 * day/month, the Brazilian order.
 */
const isMonthFirst = (data) => {
  let monthFirst = false;
  for (const tx of data) {
    const m = String(tx.date ?? '').trim().match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-]\d{2,4})?$/);
    if (!m) continue;
    if (+m[1] > 12) return false;
    if (+m[2] > 12) monthFirst = true;
  }
  return monthFirst;
};

/**
 * Builds an OFX 1.0.2 (SGML) bank statement, readable by Quicken, GnuCash,
 * Money and most personal finance apps. The PDF does not carry the bank or
 * account identifiers, so BANKID/ACCTID are placeholders; importers ask the
 * user to map the account.
 *
 * `currency` is the ISO code detected in the statement (detectCurrency in
 * pdfService.js); BRL statements are labelled Portuguese, others English.
 *
 * Transactions without a parseable date inherit the previous date in the
 * statement, since OFX requires DTPOSTED on every entry.
 */
export const convertToOfx = (data, now = new Date(), { currency = 'BRL' } = {}) => {
  const stamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const monthFirst = isMonthFirst(data);
  const dated = [];
  let lastDate = null;
  for (const tx of data) {
    const parsed = toOfxDate(tx.date, now, { monthFirst });
    if (parsed) lastDate = parsed;
    if (lastDate) dated.push({ ...tx, ofxDate: lastDate });
  }
  const sorted = dated
    .map((tx, index) => ({ ...tx, index }))
    .sort((a, b) => (a.ofxDate < b.ofxDate ? -1 : a.ofxDate > b.ofxDate ? 1 : a.index - b.index));

  const first = sorted[0]?.ofxDate ?? stamp.slice(0, 8);
  const last = sorted[sorted.length - 1]?.ofxDate ?? stamp.slice(0, 8);
  const total = sorted.reduce((sum, tx) => sum + Number(tx.amount), 0);

  const transactions = sorted
    .map((tx, i) => {
      const amount = Number(tx.amount);
      const description = sgmlEscape(tx.description || 'Transaction');
      return [
        '<STMTTRN>',
        `<TRNTYPE>${amount < 0 ? 'DEBIT' : 'CREDIT'}`,
        `<DTPOSTED>${tx.ofxDate}120000[-3:BRT]`,
        `<TRNAMT>${ofxAmount(amount)}`,
        `<FITID>${tx.ofxDate}${String(i + 1).padStart(5, '0')}`,
        `<NAME>${description.slice(0, 32)}`,
        `<MEMO>${description.slice(0, 255)}`,
        '</STMTTRN>',
      ].join('\n');
    })
    .join('\n');

  return [
    'OFXHEADER:100',
    'DATA:OFXSGML',
    'VERSION:102',
    'SECURITY:NONE',
    'ENCODING:USASCII',
    'CHARSET:1252',
    'COMPRESSION:NONE',
    'OLDFILEUID:NONE',
    'NEWFILEUID:NONE',
    '',
    '<OFX>',
    '<SIGNONMSGSRSV1><SONRS>',
    '<STATUS><CODE>0<SEVERITY>INFO</STATUS>',
    `<DTSERVER>${stamp}`,
    `<LANGUAGE>${currency === 'BRL' ? 'POR' : 'ENG'}`,
    '</SONRS></SIGNONMSGSRSV1>',
    '<BANKMSGSRSV1><STMTTRNRS>',
    '<TRNUID>1',
    '<STATUS><CODE>0<SEVERITY>INFO</STATUS>',
    '<STMTRS>',
    `<CURDEF>${currency}`,
    '<BANKACCTFROM>',
    '<BANKID>0',
    '<ACCTID>0',
    '<ACCTTYPE>CHECKING',
    '</BANKACCTFROM>',
    '<BANKTRANLIST>',
    `<DTSTART>${first}120000[-3:BRT]`,
    `<DTEND>${last}120000[-3:BRT]`,
    transactions,
    '</BANKTRANLIST>',
    '<LEDGERBAL>',
    `<BALAMT>${ofxAmount(total)}`,
    `<DTASOF>${last}120000[-3:BRT]`,
    '</LEDGERBAL>',
    '</STMTRS>',
    '</STMTTRNRS></BANKMSGSRSV1>',
    '</OFX>',
    '',
  ].join('\n');
};

const SHEET_NAME_MAX = 31;

/** Excel sheet names: max 31 chars, no []:*?/\ and unique within the workbook. */
export const toSheetNames = (names) => {
  const used = new Set();
  return names.map((raw) => {
    const base = (String(raw).replace(/\.pdf$/i, '').replace(/[\[\]:*?\/\\]/g, ' ').trim() || 'Arquivo').slice(0, SHEET_NAME_MAX);
    let name = base;
    for (let i = 2; used.has(name.toLowerCase()); i++) {
      const suffix = ` (${i})`;
      name = base.slice(0, SHEET_NAME_MAX - suffix.length) + suffix;
    }
    used.add(name.toLowerCase());
    return name;
  });
};

/**
 * One workbook for several statements: a "Todos" sheet with every transaction
 * and its source file, then one sheet per file.
 * groups: [{ name, transactions: [{ date, description, amount }] }]
 */
export const convertBatchToExcel = (groups) => {
  const workbook = XLSX.utils.book_new();
  const all = groups.flatMap((g) => g.transactions.map((t) => ({ file: g.name, ...t })));
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(all), 'Todos');
  const names = toSheetNames(groups.map((g) => g.name)).map((n) => (n.toLowerCase() === 'todos' ? `${n} (arquivo)` : n));
  groups.forEach((g, i) => {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(g.transactions), names[i]);
  });
  return XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
};
