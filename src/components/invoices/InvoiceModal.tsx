import React, { useState, useEffect } from 'react';
import { X, Receipt, Plus } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Invoice } from '../../types';
import { format, addDays } from 'date-fns';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  invoiceToEdit?: Invoice | null;
}

export const InvoiceModal: React.FC<Props> = ({ isOpen, onClose, invoiceToEdit }) => {
  const customers = useStore((s) => s.customers);
  const settings = useStore((s) => s.settings);
  const addInvoice = useStore((s) => s.addInvoice);
  const updateInvoice = useStore((s) => s.updateInvoice);
  const addCustomer = useStore((s) => s.addCustomer);

  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustCity, setNewCustCity] = useState('');

  const [customerId, setCustomerId] = useState('');
  const [number, setNumber] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [amountPaid, setAmountPaid] = useState<number | ''>(0);
  const [invoiceDate, setInvoiceDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dueDate, setDueDate] = useState(
    format(addDays(new Date(), settings.paymentTermsDays || 30), 'yyyy-MM-dd')
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (invoiceToEdit) {
      setCustomerId(invoiceToEdit.customerId);
      setNumber(invoiceToEdit.number);
      setAmount(invoiceToEdit.amount);
      setAmountPaid(invoiceToEdit.amountPaid || 0);
      setInvoiceDate(invoiceToEdit.invoiceDate);
      setDueDate(invoiceToEdit.dueDate);
      setIsCreatingCustomer(false);
    } else {
      setCustomerId(customers[0]?.id || '');
      // Generate clean sequential invoice no
      setNumber(`INV-${format(new Date(), 'yyyy')}-${Math.floor(100 + Math.random() * 900)}`);
      setAmount('');
      setAmountPaid(0);
      setInvoiceDate(format(new Date(), 'yyyy-MM-dd'));
      setDueDate(format(addDays(new Date(), settings.paymentTermsDays || 30), 'yyyy-MM-dd'));
      setIsCreatingCustomer(false);
    }
    setErrors({});
  }, [invoiceToEdit, isOpen, customers, settings]);

  if (!isOpen) return null;

  const validate = () => {
    const errs: Record<string, string> = {};
    if (isCreatingCustomer) {
      if (!newCustName.trim()) errs.newCustName = 'Customer name is required';
      if (!newCustCity.trim()) errs.newCustCity = 'City is required';
    } else {
      if (!customerId) errs.customerId = 'Select a customer';
    }

    if (!number.trim()) errs.number = 'Invoice number is required';
    if (!amount || Number(amount) <= 0) errs.amount = 'Valid amount is required (min ₹1)';
    if (Number(amountPaid) < 0) errs.amountPaid = 'Amount paid cannot be negative';
    if (Number(amountPaid) > Number(amount)) errs.amountPaid = 'Amount paid cannot exceed invoice amount';
    if (!invoiceDate) errs.invoiceDate = 'Invoice date is required';
    if (!dueDate) errs.dueDate = 'Due date is required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    let targetCustomerId = customerId;

    if (isCreatingCustomer) {
      const created = addCustomer({
        name: newCustName.trim(),
        phone: newCustPhone.trim() || undefined,
        city: newCustCity.trim(),
      });
      targetCustomerId = created.id;
    }

    if (invoiceToEdit) {
      updateInvoice(invoiceToEdit.id, {
        customerId: targetCustomerId,
        number: number.trim(),
        amount: Number(amount),
        amountPaid: Number(amountPaid) || 0,
        invoiceDate,
        dueDate,
      });
    } else {
      addInvoice({
        customerId: targetCustomerId,
        number: number.trim(),
        amount: Number(amount),
        amountPaid: Number(amountPaid) || 0,
        invoiceDate,
        dueDate,
      });
    }

    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs overflow-y-auto animate-in fade-in"
    >
      <div className="bg-surface border border-border rounded-card w-full max-w-lg p-6 shadow-subtle my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-primary" />
            <h2 id="invoice-modal-title" className="text-base font-bold text-text-primary">
              {invoiceToEdit ? 'Edit invoice' : 'New invoice'}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer Selection or Creation */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="customer-select" className="text-xs font-semibold text-text-primary">
                Customer *
              </label>
              {!invoiceToEdit && (
                <button
                  type="button"
                  onClick={() => setIsCreatingCustomer(!isCreatingCustomer)}
                  className="text-xs text-primary hover:underline font-medium flex items-center gap-1"
                >
                  {isCreatingCustomer ? 'Choose existing' : '+ Add new customer'}
                </button>
              )}
            </div>

            {isCreatingCustomer ? (
              <div className="space-y-2 p-3 bg-surface-subtle border border-border rounded-btn mb-2">
                <div>
                  <input
                    type="text"
                    placeholder="Business / Trade name *"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    className="w-full text-sm px-3 py-1.5 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
                  />
                  {errors.newCustName && (
                    <p className="text-xs text-danger-text mt-0.5">{errors.newCustName}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="City / Market *"
                    value={newCustCity}
                    onChange={(e) => setNewCustCity(e.target.value)}
                    className="w-full text-sm px-3 py-1.5 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
                  />
                  <input
                    type="tel"
                    placeholder="WhatsApp phone (10 digits)"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    className="w-full text-sm px-3 py-1.5 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            ) : (
              <div>
                <select
                  id="customer-select"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>
                    Select customer
                  </option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
                {errors.customerId && (
                  <p className="text-xs text-danger-text mt-1">{errors.customerId}</p>
                )}
              </div>
            )}
          </div>

          {/* Invoice Number & Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inv-no" className="block text-xs font-semibold text-text-primary mb-1">
                Invoice number *
              </label>
              <input
                id="inv-no"
                type="text"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="INV-2026-001"
                className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
              />
              {errors.number && <p className="text-xs text-danger-text mt-1">{errors.number}</p>}
            </div>

            <div>
              <label htmlFor="inv-amount" className="block text-xs font-semibold text-text-primary mb-1">
                Invoice amount (₹) *
              </label>
              <input
                id="inv-amount"
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="e.g. 50000"
                className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary tabular-nums focus:outline-none focus:border-primary"
              />
              {errors.amount && <p className="text-xs text-danger-text mt-1">{errors.amount}</p>}
            </div>
          </div>

          {/* Amount Paid (for partial payments) */}
          <div>
            <label htmlFor="inv-amount-paid" className="block text-xs font-semibold text-text-primary mb-1">
              Amount already paid (₹)
            </label>
            <input
              id="inv-amount-paid"
              type="number"
              min="0"
              step="1"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value === '' ? '' : Number(e.target.value))}
              placeholder="0 if unpaid"
              className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary tabular-nums focus:outline-none focus:border-primary"
            />
            {errors.amountPaid && <p className="text-xs text-danger-text mt-1">{errors.amountPaid}</p>}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inv-date" className="block text-xs font-semibold text-text-primary mb-1">
                Invoice date *
              </label>
              <input
                id="inv-date"
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
              />
              {errors.invoiceDate && <p className="text-xs text-danger-text mt-1">{errors.invoiceDate}</p>}
            </div>

            <div>
              <label htmlFor="inv-due" className="block text-xs font-semibold text-text-primary mb-1">
                Due date *
              </label>
              <input
                id="inv-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
              />
              {errors.dueDate && <p className="text-xs text-danger-text mt-1">{errors.dueDate}</p>}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary rounded-btn hover:bg-surface-subtle transition-colors tap-target focus-ring"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-text-on-primary bg-primary hover:bg-primary-hover rounded-btn shadow-xs transition-colors tap-target focus-ring"
            >
              {invoiceToEdit ? 'Save changes' : 'Create invoice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
