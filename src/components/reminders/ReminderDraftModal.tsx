import React, { useState, useEffect, useMemo } from 'react';
import { X, Send, Copy, Check, MessageSquare, ExternalLink, Bookmark, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Customer, Invoice, PromiseRecord, ReminderTone, ReminderLanguage } from '../../types';
import { generateReminderDraft, formatINR, getOutstanding } from '../../lib/business-logic';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  invoices: Invoice[];
  customer: Customer | null;
  associatedPromise?: PromiseRecord;
}

export const ReminderDraftModal: React.FC<Props> = ({
  isOpen,
  onClose,
  invoices,
  customer,
  associatedPromise,
}) => {
  const settings = useStore((s) => s.settings);
  const allStoreInvoices = useStore((s) => s.invoices);
  const updateSettings = useStore((s) => (s.settings ? s.updateSettings : () => {}));
  const addActivity = useStore((s) => s.addActivity);
  const showToast = useStore((s) => s.showToast);

  const [tone, setTone] = useState<ReminderTone>(settings.tone || 'firm');
  const [language, setLanguage] = useState<ReminderLanguage>(settings.language || 'hinglish');
  const [includePaymentDetails, setIncludePaymentDetails] = useState<boolean>(!!settings.paymentDetails);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draftText, setDraftText] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedCustom, setSavedCustom] = useState(false);

  // Put clicked/initial invoices first, then any other unpaid invoices for this customer sorted by oldest due date
  const orderedOpenInvoices = useMemo(() => {
    if (!customer) return [];
    const initialIds = new Set(invoices.map((i) => i.id));
    const allOpen = allStoreInvoices.filter(
      (inv) => inv.customerId === customer.id && getOutstanding(inv) > 0
    );
    const initialList = allOpen.filter((inv) => initialIds.has(inv.id));
    const otherList = allOpen
      .filter((inv) => !initialIds.has(inv.id))
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    // Fallback to passed invoices if store doesn't contain them for any reason
    const combined = [...initialList, ...otherList];
    return combined.length > 0 ? combined : invoices;
  }, [allStoreInvoices, customer, invoices]);

  const regenerateDraft = (
    nextInvoices: Invoice[],
    nextTone: ReminderTone,
    nextLang: ReminderLanguage,
    nextIncludePayment: boolean
  ) => {
    if (!customer || nextInvoices.length === 0) return;
    const usePromise =
      nextInvoices.length === 1 && invoices.length === 1 && nextInvoices[0].id === invoices[0].id
        ? associatedPromise
        : undefined;

    const generated = generateReminderDraft({
      tone: nextTone,
      language: nextLang,
      invoices: nextInvoices,
      customer,
      businessName: settings.businessName,
      associatedPromise: usePromise,
      paymentDetails: nextIncludePayment ? settings.paymentDetails : undefined,
    });
    setDraftText(generated.text);
  };

  useEffect(() => {
    if (isOpen && customer && invoices.length > 0) {
      const initInclude = !!settings.paymentDetails;
      const initTone = settings.tone || 'firm';
      const initLang = settings.language || 'hinglish';
      const initIds = invoices.map((i) => i.id);

      setTone(initTone);
      setLanguage(initLang);
      setIncludePaymentDetails(initInclude);
      setSelectedIds(initIds);
      setCopied(false);
      setSavedCustom(false);

      const generated = generateReminderDraft({
        tone: initTone,
        language: initLang,
        invoices,
        customer,
        businessName: settings.businessName,
        associatedPromise,
        paymentDetails: initInclude ? settings.paymentDetails : undefined,
      });
      setDraftText(generated.text);
    }
  }, [isOpen, customer, invoices, associatedPromise, settings]);

  if (!isOpen || !customer || invoices.length === 0) return null;

  const selectedInvoices = orderedOpenInvoices.filter((inv) => selectedIds.includes(inv.id));
  const activeInvoices = selectedInvoices.length > 0 ? selectedInvoices : invoices;

  const handleSliderChange = (count: number) => {
    const nextInvoices = orderedOpenInvoices.slice(0, count);
    setSelectedIds(nextInvoices.map((i) => i.id));
    regenerateDraft(nextInvoices, tone, language, includePaymentDetails);
  };

  const handleToggleBillChip = (invId: string) => {
    let nextIds: string[];
    if (selectedIds.includes(invId)) {
      if (selectedIds.length <= 1) return; // Always keep at least 1 bill selected
      nextIds = selectedIds.filter((id) => id !== invId);
    } else {
      nextIds = [...selectedIds, invId];
    }
    setSelectedIds(nextIds);
    const nextInvoices = orderedOpenInvoices.filter((inv) => nextIds.includes(inv.id));
    regenerateDraft(nextInvoices, tone, language, includePaymentDetails);
  };

  const handleToneChange = (newTone: ReminderTone) => {
    setTone(newTone);
    regenerateDraft(activeInvoices, newTone, language, includePaymentDetails);
  };

  const handleLanguageChange = (newLang: ReminderLanguage) => {
    setLanguage(newLang);
    regenerateDraft(activeInvoices, tone, newLang, includePaymentDetails);
  };

  const handleTogglePaymentDetails = (checked: boolean) => {
    setIncludePaymentDetails(checked);
    regenerateDraft(activeInvoices, tone, language, checked);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
      showToast('Reminder copied to clipboard');
      addActivity(customer.id, `Copied reminder draft for ${customer.name}`, 'reminder', activeInvoices[0]?.id);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('Could not copy automatically. Please copy the text above.');
    }
  };

  const handleSaveCustomTemplate = () => {
    const key = `${tone}_${language}`;
    const customTemplates = {
      ...(settings.customTemplates || {}),
      [key]: draftText,
    };
    updateSettings({ customTemplates });
    setSavedCustom(true);
    showToast('Custom template saved as default for this tone & language');
    setTimeout(() => setSavedCustom(false), 3000);
  };

  // Clean phone number for WhatsApp wa.me link
  let cleanPhone = customer.phone ? customer.phone.replace(/[^0-9]/g, '') : '';
  if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(draftText)}`;

  const totalOutstanding = activeInvoices.reduce((sum, inv) => sum + getOutstanding(inv), 0);
  const sliderPercent =
    orderedOpenInvoices.length > 1
      ? Math.round((activeInvoices.length / orderedOpenInvoices.length) * 100)
      : 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-draft-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-text-primary/50 backdrop-blur-xs animate-backdrop"
    >
      <div className="bg-surface border border-border rounded-card w-full max-w-2xl p-5 sm:p-6 shadow-subtle max-h-[92vh] overflow-y-auto animate-in fade-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-btn bg-primary-soft text-primary flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 id="reminder-draft-title" className="text-base sm:text-lg font-bold text-text-primary leading-tight">
                Draft payment reminder
              </h2>
              <p className="text-[11px] text-text-secondary">
                Select bills, choose tone &amp; language, then send on WhatsApp
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary p-1.5 rounded-btn hover:bg-surface-subtle transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customer & Invoice Banner (no truncation, wraps cleanly) */}
        <div className="p-3.5 bg-surface-subtle border border-border rounded-btn mb-4 text-xs space-y-2">
          <div className="flex justify-between items-center gap-2 flex-wrap">
            <span className="text-text-secondary font-medium">Recipient:</span>
            <span className="font-bold text-text-primary">
              {customer.name} {customer.phone ? `(${customer.phone})` : ''}
            </span>
          </div>
          <div className="flex justify-between items-start gap-3">
            <span className="text-text-secondary font-medium flex-shrink-0 pt-0.5">
              Bills ({activeInvoices.length}):
            </span>
            <div className="flex flex-wrap justify-end gap-1.5">
              {activeInvoices.map((inv) => (
                <span
                  key={inv.id}
                  className="font-mono font-semibold text-text-primary bg-surface px-2 py-0.5 rounded border border-border/70"
                >
                  #{inv.number}
                </span>
              ))}
            </div>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-border/60 font-medium">
            <span className="text-text-secondary">Amount requested:</span>
            <span className="text-danger-text font-bold text-base tabular-nums transition-all duration-200">
              {formatINR(totalOutstanding)}
            </span>
          </div>
        </div>

        {/* Multi-Bill Selector Slider (animated track + wrap chips, zero horizontal scroll) */}
        {orderedOpenInvoices.length > 1 && (
          <div className="p-4 bg-primary-soft/45 border border-primary/20 rounded-card mb-4 space-y-3">
            <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
              <span className="font-bold text-text-primary flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-primary" />
                <span>How many bills to include?</span>
              </span>
              <span className="font-bold text-primary bg-surface px-2.5 py-0.5 rounded-full border border-primary/25 shadow-2xs transition-all duration-200">
                {activeInvoices.length} of {orderedOpenInvoices.length} {activeInvoices.length === 1 ? 'bill' : 'bills'}
              </span>
            </div>

            {/* Smooth Animated Slider Track */}
            <div className="pt-1 pb-0.5">
              <div className="relative h-5 flex items-center">
                {/* Base Track */}
                <div className="w-full h-2.5 bg-border/80 rounded-full overflow-hidden">
                  {/* Smoothly Animated Gradient Fill */}
                  <div
                    className="h-full bg-gradient-to-r from-primary to-info rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${sliderPercent}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={1}
                  max={orderedOpenInvoices.length}
                  step={1}
                  value={activeInvoices.length}
                  onChange={(e) => handleSliderChange(Number(e.target.value))}
                  aria-label="Select number of bills to include in reminder"
                  className="custom-range-slider absolute inset-0 w-full h-full m-0"
                />
              </div>

              {/* Quick clickable count labels */}
              <div className="flex justify-between items-center text-[11px] text-text-secondary mt-1.5 font-medium">
                <button
                  type="button"
                  onClick={() => handleSliderChange(1)}
                  className={`hover:text-primary transition-colors ${activeInvoices.length === 1 ? 'text-primary font-bold' : ''}`}
                >
                  1 bill only
                </button>
                {orderedOpenInvoices.length > 2 && (
                  <span className="text-[10px] opacity-75">Slide or tap bills below</span>
                )}
                <button
                  type="button"
                  onClick={() => handleSliderChange(orderedOpenInvoices.length)}
                  className={`hover:text-primary transition-colors ${
                    activeInvoices.length === orderedOpenInvoices.length ? 'text-primary font-bold' : ''
                  }`}
                >
                  All {orderedOpenInvoices.length} bills
                </button>
              </div>
            </div>

            {/* Wrapped Bill Chips (no horizontal scrolling) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {orderedOpenInvoices.map((inv) => {
                const isSelected = activeInvoices.some((s) => s.id === inv.id);
                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => handleToggleBillChip(inv.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 ease-out active:scale-95 ${
                      isSelected
                        ? 'bg-primary text-text-on-primary border-primary shadow-2xs'
                        : 'bg-surface text-text-secondary border-border hover:border-primary/40 hover:text-text-primary'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                    <span>#{inv.number}</span>
                    <span className="opacity-85 tabular-nums">({formatINR(getOutstanding(inv))})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Controls: Tone & Language */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1">Tone</label>
            <div className="flex rounded-btn border border-border overflow-hidden p-0.5 bg-surface-subtle">
              {(
                [
                  { id: 'friendly', label: 'Friendly' },
                  { id: 'firm', label: 'Firm' },
                  { id: 'final', label: 'Final notice' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleToneChange(t.id as ReminderTone)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-btn transition-colors ${
                    tone === t.id
                      ? 'bg-surface text-primary shadow-xs font-semibold'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1">Language</label>
            <div className="flex rounded-btn border border-border overflow-hidden p-0.5 bg-surface-subtle">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'hi', label: 'हिंदी' },
                  { id: 'hinglish', label: 'Hinglish' },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => handleLanguageChange(l.id)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-btn transition-colors ${
                    language === l.id
                      ? 'bg-surface text-primary shadow-xs font-semibold'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Editable Message Box */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="draft-edit" className="text-xs font-semibold text-text-primary">
              Message text (editable)
            </label>
            <button
              type="button"
              onClick={handleSaveCustomTemplate}
              className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{savedCustom ? 'Template saved!' : 'Save as custom template'}</span>
            </button>
          </div>
          <textarea
            id="draft-edit"
            rows={6}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            className="w-full text-sm p-3.5 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-info/30 leading-relaxed transition-all"
          />

          {/* Bank / UPI Details Toggle */}
          <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
            {settings.paymentDetails ? (
              <label className="inline-flex items-center gap-2 text-xs text-text-primary font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includePaymentDetails}
                  onChange={(e) => handleTogglePaymentDetails(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                <span>Include saved Bank / UPI details</span>
              </label>
            ) : (
              <span className="text-[11px] text-text-secondary">
                Tip: Save your UPI ID or Bank details in <strong>Settings</strong> to auto-attach them here.
              </span>
            )}
          </div>

          <p className="text-[11px] text-text-secondary mt-1.5">
            Human-in-the-loop: Review and personalize before sending. PennyBack never sends messages automatically.
          </p>
        </div>

        {/* Action Buttons: Copy & Open in WhatsApp */}
        <div className="flex flex-col sm:flex-row items-center gap-2 pt-3 border-t border-border">
          <button
            type="button"
            onClick={handleCopy}
            className="w-full sm:w-auto flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 bg-surface-subtle hover:bg-border/60 text-text-primary border border-border rounded-btn text-sm font-semibold transition-colors tap-target focus-ring"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-success-text" />
                <span className="text-success-text">Copied to clipboard</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-text-secondary" />
                <span>Copy message</span>
              </>
            )}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              addActivity(customer.id, `Opened WhatsApp reminder for ${customer.name}`, 'reminder', activeInvoices[0]?.id);
            }}
            className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-text-on-primary hover:bg-primary-hover rounded-btn text-sm font-semibold shadow-xs transition-colors tap-target focus-ring"
          >
            <Send className="w-4 h-4" />
            <span>Send on WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-75" />
          </a>
        </div>
      </div>
    </div>
  );
};
