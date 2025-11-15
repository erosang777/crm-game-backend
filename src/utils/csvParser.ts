import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";

export interface MemberCsvRow {
  id: string;
  phone: string;
  last_deposit_date?: string;
  last_deposit_amount?: string;
  status?: string;
  badge?: string;
  total_deposit_last_month?: string;
}

export interface TransactionCsvRow {
  member_id: string;
  amount: string;
  transaction_date: string;
}

// Detect delimiter from CSV content
const detectDelimiter = (content: string): string => {
  const firstLine = content.split("\n")[0];
  const delimiters = [",", ";", "|", "\t"];

  let maxCount = 0;
  let detectedDelimiter = ",";

  for (const delimiter of delimiters) {
    const count = (firstLine.match(new RegExp(`\\${delimiter}`, "g")) || [])
      .length;
    if (count > maxCount) {
      maxCount = count;
      detectedDelimiter = delimiter;
    }
  }

  return detectedDelimiter;
};

// Convert dd/mm/yyyy to yyyy-mm-dd for MySQL
const convertDateFormat = (dateStr: string): string => {
  if (!dateStr) return dateStr;

  // Match dd/mm/yyyy or d/m/yyyy format
  const match = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) {
    const [, day, month, year] = match;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  // Return as-is if already in correct format or invalid
  return dateStr;
};

// Check if first line is header or data
const hasHeader = (content: string, delimiter: string): boolean => {
  const firstLine = content.split("\n")[0].trim();
  const parts = firstLine.split(delimiter);

  // If first column looks like "id" or "member_id", it's a header
  if (parts[0] && /^(id|member_id)$/i.test(parts[0].trim())) {
    return true;
  }

  // If it looks like data (e.g., "GAME001"), it's not a header
  return false;
};

export const parseMembersCsv = (filePath: string): MemberCsvRow[] => {
  const fileContent = readFileSync(filePath, "utf-8");
  const delimiter = detectDelimiter(fileContent);
  const header = hasHeader(fileContent, delimiter);

  const records = parse(fileContent, {
    columns: header
      ? true
      : [
          "id",
          "phone",
          "last_deposit_date",
          "last_deposit_amount",
          "status",
          "badge",
          "total_deposit_last_month",
        ],
    skip_empty_lines: true,
    trim: true,
    delimiter: delimiter,
    relax_column_count: true,
  });

  // Convert date formats for members
  return (records as MemberCsvRow[]).map((record) => ({
    ...record,
    last_deposit_date: record.last_deposit_date
      ? convertDateFormat(record.last_deposit_date)
      : record.last_deposit_date,
  }));
};

export const parseTransactionsCsv = (filePath: string): TransactionCsvRow[] => {
  const fileContent = readFileSync(filePath, "utf-8");
  const delimiter = detectDelimiter(fileContent);
  const header = hasHeader(fileContent, delimiter);

  const records = parse(fileContent, {
    columns: header ? true : ["member_id", "amount", "transaction_date"],
    skip_empty_lines: true,
    trim: true,
    delimiter: delimiter,
    relax_column_count: true,
  });

  // Convert date formats for transactions
  return (records as TransactionCsvRow[]).map((record) => ({
    ...record,
    transaction_date: convertDateFormat(record.transaction_date),
  }));
};
