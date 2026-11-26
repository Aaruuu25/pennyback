import { Invoice, Customer, InvoiceStatus } from '../types';
import { getOutstanding, getInvoiceStatus, formatINR } from './business-logic';

export interface ParsedCsvRow {
  rowNumber: number;
  customerName: string;
  customerCity?: string;
  customerPhone?: string;
  invoiceNumber: string;
  amount: number;
  amountPaid: number;
  invoiceDate: string;
  dueDate: string;
  isValid: boolean;
  error?: string;
}

export function generateSampleCsvContent(): string {
  return [
    'customer_name,customer_city,customer_phone,invoice_number,amount,amount_paid,invoice_date,due_date',
    'Sharma Hardware,Jaipur,9021078646,INV-2026-901,75000,0,2026-10-15,2026-11-15',
    'Apex Electrical Works,Bengaluru,9021078646,INV-2026-902,120000,20000,2026-10-20,2026-11-20',
    'Balaji Trading,Indore,9021078646,INV-2026-903,45000,0,2026-11-01,2026-12-01',
  ].join('\n');
}

export function downloadSampleCsvFile(): void {
  const content = generateSampleCsvContent();
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'collectiq_sample_invoices.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Robust CSV line tokenizer supporting quoted commas
 */
export function parseCsvText(text: string): string[][] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  return lines.map((line) => {
    const row: string[] = [];
    let insideQuotes = false;
    let field = '';

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        insideQuotes = !insideQuotes;
      } else if (char === ',' && !insideQuotes) {
        row.push(field.trim());
        field = '';
      } else {
        field += char;
      }
    }
    row.push(field.trim());
    return row.map((cell) => cell.replace(/^"(.*)"$/, '$1').trim());
  });
}

/**
 * Validates parsed CSV rows with column mapping
 */
export function validateAndMapCsvRows(
  rows: string[][],
  columnMapping: Record<string, number>
): {
  validRows: ParsedCsvRow[];
  invalidRows: ParsedCsvRow[];
} {
  const validRows: ParsedCsvRow[] = [];
  const invalidRows: ParsedCsvRow[] = [];

  // Skip header (row 0)
  for (let idx = 1; idx < rows.length; idx++) {
    const row = rows[idx];
    const rowNumber = idx + 1;

    const getVal = (colKey: string): string => {
      const colIndex = columnMapping[colKey];
      return colIndex !== undefined && colIndex >= 0 && colIndex < row.length ? row[colIndex] || '' : '';
    };

    const customerName = getVal('customerName');
    const customerCity = getVal('customerCity') || 'Local';
    const customerPhone = getVal('customerPhone');
    const invoiceNumber = getVal('invoiceNumber');
    const rawAmount = getVal('amount');
    const rawAmountPaid = getVal('amountPaid') || '0';
    const invoiceDate = getVal('invoiceDate');
    const dueDate = getVal('dueDate');

    const cleanAmount = Number(rawAmount.replace(/[^0-9.-]+/g, ''));
    const cleanAmountPaid = Number(rawAmountPaid.replace(/[^0-9.-]+/g, '')) || 0;

    let error = '';

    if (!customerName) {
      error = 'Missing customer name';
    } else if (!invoiceNumber) {
      error = 'Missing invoice number';
    } else if (isNaN(cleanAmount) || cleanAmount <= 0) {
      error = `Invalid amount "${rawAmount}" (must be positive number)`;
    } else if (cleanAmountPaid < 0 || cleanAmountPaid > cleanAmount) {
      error = `Amount paid (${cleanAmountPaid}) cannot exceed invoice amount (${cleanAmount})`;
    } else if (!invoiceDate || isNaN(Date.parse(invoiceDate))) {
      error = `Invalid invoice date "${invoiceDate}" (use YYYY-MM-DD)`;
    } else if (!dueDate || isNaN(Date.parse(dueDate))) {
      error = `Invalid due date "${dueDate}" (use YYYY-MM-DD)`;
    }

    const parsed: ParsedCsvRow = {
      rowNumber,
      customerName,
      customerCity,
      customerPhone,
      invoiceNumber,
      amount: cleanAmount,
      amountPaid: cleanAmountPaid,
      invoiceDate,
      dueDate,
      isValid: !error,
      error,
    };

    if (error) {
      invalidRows.push(parsed);
    } else {
      validRows.push(parsed);
    }
  }

  return { validRows, invalidRows };
}

/**
 * Export invoices view as CSV
 */
export function exportInvoicesToCsv(invoices: Invoice[], customers: Customer[]): void {
  const headers = [
    'Customer Name',
    'City',
    'Invoice Number',
    'Invoice Date',
    'Due Date',
    'Total Amount (INR)',
    'Amount Paid (INR)',
    'Outstanding Balance (INR)',
    'Derived Status',
  ];

  const rows = invoices.map((inv) => {
    const cust = customers.find((c) => c.id === inv.customerId);
    const outstanding = getOutstanding(inv);
    const status = getInvoiceStatus(inv);
    return [
      `"${(cust?.name || 'Unknown').replace(/"/g, '""')}"`,
      `"${(cust?.city || '').replace(/"/g, '""')}"`,
      `"${inv.number.replace(/"/g, '""')}"`,
      inv.invoiceDate,
      inv.dueDate,
      inv.amount,
      inv.amountPaid || 0,
      outstanding,
      status,
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `collectiq_invoices_export_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
