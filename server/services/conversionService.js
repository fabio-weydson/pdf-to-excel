import { Parser } from 'json2csv';
import * as XLSX from 'xlsx';

export const convertToCsv = (data) => {
  try {
    if (!data || data.length === 0) return '';
    const parser = new Parser();
    const csv = parser.parse(data);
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
 * Parses the date strings produced by parseBankStatementStr
 * ("dd/mm/yyyy", "dd-mm-yyyy", "dd Mon yyyy") into "YYYYMMDD". Returns null if unknown.
 */
export const toOfxDate = (raw) => {
  if (!raw) return null;
  const numeric = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (numeric) {
    const [, d, m, y] = numeric;
    return `${y}${m.padStart(2, '0')}${d.padStart(2, '0')}`;
  }
  const named = raw.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
  if (named) {
    const month = OFX_MONTHS[named[2].slice(0, 3).toLowerCase()];
    if (!month) return null;
    return `${named[3]}${String(month).padStart(2, '0')}${named[1].padStart(2, '0')}`;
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
 * Builds an OFX 1.0.2 (SGML) bank statement, readable by Quicken, GnuCash,
 * Money and most personal finance apps. The PDF does not carry the bank or
 * account identifiers, so BANKID/ACCTID are placeholders; importers ask the
 * user to map the account.
 *
 * Transactions without a parseable date inherit the previous date in the
 * statement, since OFX requires DTPOSTED on every entry.
 */
export const convertToOfx = (data, now = new Date()) => {
  const stamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const dated = [];
  let lastDate = null;
  for (const tx of data) {
    const parsed = toOfxDate(tx.date);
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
    '<LANGUAGE>POR',
    '</SONRS></SIGNONMSGSRSV1>',
    '<BANKMSGSRSV1><STMTTRNRS>',
    '<TRNUID>1',
    '<STATUS><CODE>0<SEVERITY>INFO</STATUS>',
    '<STMTRS>',
    '<CURDEF>BRL',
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
