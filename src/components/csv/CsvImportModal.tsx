import React, { useState, useRef } from 'react';
import { X, UploadCloud, Download, CheckCircle, AlertTriangle, FileSpreadsheet, ArrowRight } from 'lucide-react';
import {
  parseCsvText,
  validateAndMapCsvRows,
  downloadSampleCsvFile,
  ParsedCsvRow,
} from '../../lib/csv-helpers';
import { useStore } from '../../store/useStore';
import { formatINR } from '../../lib/business-logic';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const CsvImportModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const importInvoicesCsv = useStore((s) => s.importInvoicesCsv);
  const customers = useStore((s) => s.customers);

  const [step, setStep] = useState<'upload' | 'mapping' | 'preview'>('upload');
  const [rawText, setRawText] = useState('');
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);

  // Mapping state: fieldKey -> columnIndex
  const [mapping, setMapping] = useState<Record<string, number>>({
    customerName: 0,
    customerCity: 1,
    customerPhone: 2,
    invoiceNumber: 3,
    amount: 4,
    amountPaid: 5,
    invoiceDate: 6,
    dueDate: 7,
  });

  const [validRows, setValidRows] = useState<ParsedCsvRow[]>([]);
  const [invalidRows, setInvalidRows] = useState<ParsedCsvRow[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target?.result || '');
      processCsvContent(content);
    };
    reader.readAsText(file);
  };

  const processCsvContent = (content: string) => {
    setRawText(content);
    const rows = parseCsvText(content);
    if (rows.length < 2) {
      alert('CSV file must contain a header row and at least one data row.');
      return;
    }

    const detectedHeaders = rows[0];
    setHeaders(detectedHeaders);
    setParsedRows(rows);

    // Auto-detect column mapping
    const autoMapping: Record<string, number> = {};
    detectedHeaders.forEach((hdr, idx) => {
      const clean = hdr.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (clean.includes('customer') || clean.includes('client') || clean.includes('party')) autoMapping.customerName = idx;
      if (clean.includes('city') || clean.includes('location')) autoMapping.customerCity = idx;
      if (clean.includes('phone') || clean.includes('mobile')) autoMapping.customerPhone = idx;
      if (clean.includes('invoice') || clean.includes('bill') || clean.includes('invno')) autoMapping.invoiceNumber = idx;
      if (clean === 'amount' || clean.includes('total')) autoMapping.amount = idx;
      if (clean.includes('paid')) autoMapping.amountPaid = idx;
      if (clean.includes('invoicedate') || clean.includes('billdate') || clean === 'date') autoMapping.invoiceDate = idx;
      if (clean.includes('due') || clean.includes('duedate')) autoMapping.dueDate = idx;
    });

    setMapping((prev) => ({ ...prev, ...autoMapping }));
    setStep('mapping');
  };

  const handleProceedToPreview = () => {
    const result = validateAndMapCsvRows(parsedRows, mapping);
    setValidRows(result.validRows);
    setInvalidRows(result.invalidRows);
    setStep('preview');
  };

  const handleFinalImport = () => {
    if (validRows.length === 0) return;

    const newCustomersData = validRows.map((r) => ({
      name: r.customerName,
      city: r.customerCity || 'Local',
      phone: r.customerPhone,
    }));

    const newInvoicesData = validRows.map((r) => {
      // Find customer if exists
      const existing = customers.find((c) => c.name.toLowerCase().trim() === r.customerName.toLowerCase().trim());
      return {
        number: r.invoiceNumber,
        customerId: existing?.id || 'pending-assign', // resolved in store
        amount: r.amount,
        amountPaid: r.amountPaid,
        invoiceDate: r.invoiceDate,
        dueDate: r.dueDate,
      };
    });

    importInvoicesCsv(newInvoicesData, newCustomersData);
    handleReset();
    onClose();
  };

  const handleReset = () => {
    setStep('upload');
    setRawText('');
    setParsedRows([]);
    setHeaders([]);
    setValidRows([]);
    setInvalidRows([]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-surface border border-border rounded-card w-full max-w-2xl p-6 shadow-subtle max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
            <h2 id="csv-import-title" className="text-base font-bold text-text-primary">
              Import invoices from CSV
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary p-1 rounded-md"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Upload or Download Sample */}
        {step === 'upload' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-surface-subtle border border-border rounded-btn gap-3">
              <div>
                <p className="text-xs font-semibold text-text-primary">Need the standard spreadsheet format?</p>
                <p className="text-[11px] text-text-secondary">Download our pre-formatted sample CSV with realistic distributor data.</p>
              </div>
              <button
                type="button"
                onClick={downloadSampleCsvFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface text-primary border border-border hover:bg-primary-soft text-xs font-semibold rounded-btn focus-ring transition-colors tap-target flex-shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download sample CSV</span>
              </button>
            </div>

            {/* Drag & Drop / File Input Box */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border hover:border-primary rounded-card p-8 text-center cursor-pointer bg-surface hover:bg-surface-subtle/50 transition-colors"
            >
              <UploadCloud className="w-10 h-10 text-primary mx-auto mb-2 opacity-80" />
              <p className="text-sm font-semibold text-text-primary">Click to select CSV file</p>
              <p className="text-xs text-text-secondary mt-1">Supports UTF-8 CSV exports from Excel, Tally or Google Sheets</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          </div>
        )}

        {/* Step 2: Column Mapping */}
        {step === 'mapping' && (
          <div className="space-y-4">
            <p className="text-xs text-text-secondary">
              Match the columns in your CSV with PennyBack's invoice fields. Unknown or extra columns are safely ignored.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-surface-subtle border border-border rounded-btn">
              {[
                { key: 'customerName', label: 'Customer Name *', required: true },
                { key: 'invoiceNumber', label: 'Invoice Number *', required: true },
                { key: 'amount', label: 'Total Amount (₹) *', required: true },
                { key: 'amountPaid', label: 'Amount Paid (₹)', required: false },
                { key: 'invoiceDate', label: 'Invoice Date (YYYY-MM-DD) *', required: true },
                { key: 'dueDate', label: 'Due Date (YYYY-MM-DD) *', required: true },
                { key: 'customerCity', label: 'Customer City', required: false },
                { key: 'customerPhone', label: 'Customer Phone', required: false },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-semibold text-text-primary mb-1">
                    {field.label}
                  </label>
                  <select
                    value={mapping[field.key] ?? ''}
                    onChange={(e) =>
                      setMapping({
                        ...mapping,
                        [field.key]: e.target.value === '' ? -1 : Number(e.target.value),
                      })
                    }
                    className="w-full text-xs px-2.5 py-1.5 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus-ring"
                  >
                    <option value="">-- Not mapped --</option>
                    {headers.map((hdr, idx) => (
                      <option key={idx} value={idx}>
                        Column {idx + 1}: {hdr}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary rounded-btn"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleProceedToPreview}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover focus-ring shadow-xs transition-colors"
              >
                <span>Validate & preview</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Preview with Row Errors */}
        {step === 'preview' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-success-text bg-success-soft px-2.5 py-1 rounded-full border border-success/30">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{validRows.length} valid rows</span>
              </div>
              {invalidRows.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-danger-text bg-danger-soft px-2.5 py-1 rounded-full border border-danger/30">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{invalidRows.length} rows with errors (will be skipped)</span>
                </div>
              )}
            </div>

            {/* Error Rows Table if any */}
            {invalidRows.length > 0 && (
              <div className="border border-danger/30 rounded-btn bg-danger-soft p-3 max-h-36 overflow-y-auto">
                <p className="text-xs font-bold text-danger-text mb-1.5">Issues detected:</p>
                <ul className="space-y-1 text-xs text-danger-text">
                  {invalidRows.map((invRow, idx) => (
                    <li key={idx} className="flex items-start gap-1">
                      <span className="font-mono font-bold">Row {invRow.rowNumber}:</span>
                      <span>{invRow.error}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Valid Rows Preview Table */}
            <div className="border border-border rounded-btn overflow-hidden max-h-48 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b border-border text-text-secondary sticky top-0">
                  <tr>
                    <th className="p-2 font-semibold">Row</th>
                    <th className="p-2 font-semibold">Customer</th>
                    <th className="p-2 font-semibold">Invoice</th>
                    <th className="p-2 font-semibold">Amount</th>
                    <th className="p-2 font-semibold">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {validRows.slice(0, 15).map((vr) => (
                    <tr key={vr.rowNumber} className="hover:bg-surface-subtle">
                      <td className="p-2 text-text-secondary font-mono">{vr.rowNumber}</td>
                      <td className="p-2 font-medium text-text-primary">{vr.customerName}</td>
                      <td className="p-2 font-mono text-text-primary">#{vr.invoiceNumber}</td>
                      <td className="p-2 font-semibold text-text-primary tabular-nums">
                        {formatINR(vr.amount)}
                      </td>
                      <td className="p-2 text-text-secondary">{vr.dueDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {validRows.length > 15 && (
                <p className="p-2 text-[11px] text-text-secondary text-center bg-surface-subtle">
                  Showing first 15 of {validRows.length} valid rows
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setStep('mapping')}
                className="px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary rounded-btn"
              >
                Back to mapping
              </button>
              <button
                type="button"
                disabled={validRows.length === 0}
                onClick={handleFinalImport}
                className="px-5 py-2 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover focus-ring shadow-xs transition-colors disabled:opacity-50"
              >
                Import {validRows.length} invoices
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
