import React, { useState, useRef } from 'react';
import { useStore } from '../store/useStore';
import { ReminderTone, ReminderLanguage, ThemePreference } from '../types';
import {
  Sun,
  Moon,
  Laptop,
  Download,
  Upload,
  Trash2,
  RefreshCw,
  Save,
  AlertTriangle,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const setStoreTheme = useStore((s) => s.setTheme);
  const resetDemoData = useStore((s) => s.resetDemoData);
  const deleteAllData = useStore((s) => s.deleteAllData);
  const restoreBackupData = useStore((s) => s.restoreBackupData);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const promises = useStore((s) => s.promises);
  const activities = useStore((s) => s.activities);
  const showToast = useStore((s) => s.showToast);

  const [businessName, setBusinessName] = useState(settings.businessName);
  const [tone, setTone] = useState<ReminderTone>(settings.tone || 'firm');
  const [language, setLanguage] = useState<ReminderLanguage>(settings.language || 'hinglish');
  const [paymentTermsDays, setPaymentTermsDays] = useState(settings.paymentTermsDays || 30);
  const [paymentDetails, setPaymentDetails] = useState(settings.paymentDetails || '');

  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      businessName: businessName.trim(),
      tone,
      language,
      paymentTermsDays: Number(paymentTermsDays) || 30,
      paymentDetails: paymentDetails.trim() || undefined,
    });
  };

  const handleExportJson = () => {
    const fullBackup = {
      exportVersion: '1.0',
      exportedAt: new Date().toISOString(),
      businessName: settings.businessName,
      customers,
      invoices,
      promises,
      activities,
      settings,
    };

    const blob = new Blob([JSON.stringify(fullBackup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `collectiq_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('All data exported to JSON backup');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(String(event.target?.result || ''));
        if (!parsed || !Array.isArray(parsed.customers) || !Array.isArray(parsed.invoices)) {
          showToast('Invalid backup file. Please choose a valid CollectIQ JSON backup.');
          return;
        }
        restoreBackupData({
          customers: parsed.customers,
          invoices: parsed.invoices,
          promises: parsed.promises,
          activities: parsed.activities,
          settings: parsed.settings,
        });
        if (parsed.settings?.businessName) setBusinessName(parsed.settings.businessName);
        if (parsed.settings?.paymentDetails !== undefined) {
          setPaymentDetails(parsed.settings.paymentDetails || '');
        }
      } catch {
        showToast('Could not read backup file. Make sure it is valid JSON.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-text-primary tracking-tight">Settings</h1>
        <p className="text-sm text-text-secondary mt-0.5">
          Configure business details, communication defaults, and storage controls.
        </p>
      </div>

      <form onSubmit={handleSavePreferences} className="space-y-6">
        {/* Business Profile */}
        <section aria-label="Business Profile" className="bg-surface border border-border rounded-card p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-bold text-text-primary">Business Profile</h2>

          <div>
            <label htmlFor="biz-name" className="block text-xs font-semibold text-text-primary mb-1">
              Your business / trading firm name
            </label>
            <input
              id="biz-name"
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Radha Krishna Trading Co."
              className="w-full max-w-md text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
            />
            <p className="text-[11px] text-text-secondary mt-1">
              Appears in your reminder drafts and customer communication.
            </p>
          </div>

          <div>
            <label htmlFor="credit-terms" className="block text-xs font-semibold text-text-primary mb-1">
              Default credit payment terms (days)
            </label>
            <input
              id="credit-terms"
              type="number"
              min="1"
              max="180"
              value={paymentTermsDays}
              onChange={(e) => setPaymentTermsDays(Number(e.target.value))}
              className="w-32 text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary tabular-nums focus:outline-none focus:border-primary"
            />
            <p className="text-[11px] text-text-secondary mt-1">
              Automatically calculates due date when creating new invoices.
            </p>
          </div>

          <div>
            <label htmlFor="payment-details" className="block text-xs font-semibold text-text-primary mb-1">
              Bank / UPI details for reminders (optional)
            </label>
            <textarea
              id="payment-details"
              rows={2}
              value={paymentDetails}
              onChange={(e) => setPaymentDetails(e.target.value)}
              placeholder="e.g. UPI: radhakrishna@okicici&#10;HDFC Bank A/c: 50200012345678 | IFSC: HDFC0001234"
              className="w-full max-w-md text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
            />
            <p className="text-[11px] text-text-secondary mt-1">
              Auto-attached to your WhatsApp reminders so customers can pay right away without asking for account numbers.
            </p>
          </div>
        </section>

        {/* Reminder Defaults */}
        <section aria-label="Reminder Defaults" className="bg-surface border border-border rounded-card p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-bold text-text-primary">Reminder Defaults</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Default tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as ReminderTone)}
                className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="friendly">Friendly (Gentle touchpoint)</option>
                <option value="firm">Firm but polite (Standard follow-up)</option>
                <option value="final">Final notice (Urgent & strict)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Default language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as ReminderLanguage)}
                className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-btn text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="hinglish">Hinglish (Recommended for Indian B2B)</option>
                <option value="en">English</option>
                <option value="hi">हिंदी (Devanagari)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Theme Preference */}
        <section aria-label="Display Appearance" className="bg-surface border border-border rounded-card p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-text-primary">Display Appearance</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Applies immediately when selected.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {[
              { id: 'system', label: 'System default', icon: Laptop },
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
            ].map((opt) => {
              const Icon = opt.icon;
              const isActive = (settings.theme || 'system') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStoreTheme(opt.id as ThemePreference)}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-btn border transition-all tap-target focus-ring ${
                    isActive
                      ? 'bg-primary-soft text-primary border-primary shadow-2xs'
                      : 'bg-surface border-border text-text-secondary hover:text-text-primary hover:bg-surface-subtle'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Save button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover shadow-xs transition-colors tap-target focus-ring"
          >
            <Save className="w-4 h-4" />
            <span>Save settings</span>
          </button>
        </div>
      </form>

      {/* Data Management & Persistence Controls */}
      <section aria-label="Data Management" className="bg-surface border border-border rounded-card p-6 shadow-2xs space-y-4 mt-8">
        <h2 className="text-base font-bold text-text-primary">Data Management & Backup</h2>
        <p className="text-xs text-text-secondary">
          CollectIQ stores all records locally in your browser storage. You can backup your data or reset demo records at any time.
        </p>

        <div className="flex flex-wrap items-stretch sm:items-center gap-3 pt-2">
          {/* Export JSON */}
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-primary text-text-on-primary hover:bg-primary-hover text-xs font-semibold rounded-btn shadow-2xs transition-colors tap-target focus-ring"
          >
            <Download className="w-4 h-4" />
            <span>Export backup (JSON)</span>
          </button>

          {/* Restore JSON */}
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-surface hover:bg-surface-subtle text-text-primary border border-border text-xs font-semibold rounded-btn transition-colors tap-target focus-ring"
          >
            <Upload className="w-4 h-4 text-primary" />
            <span>Restore backup (JSON)</span>
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          {/* Reset Demo Data */}
          <button
            type="button"
            onClick={() => setIsResetConfirmOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-surface hover:bg-surface-subtle text-text-primary border border-border text-xs font-semibold rounded-btn transition-colors tap-target focus-ring"
          >
            <RefreshCw className="w-4 h-4 text-primary" />
            <span>Reset demo data</span>
          </button>

          {/* Delete All Data (Destructive button: coral fill with dark ink text) */}
          <button
            type="button"
            onClick={() => setIsDeleteConfirmOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-danger-soft hover:bg-danger/20 text-danger-text border border-danger/30 text-xs font-semibold rounded-btn transition-colors tap-target focus-ring"
          >
            <Trash2 className="w-4 h-4 text-danger-text" />
            <span>Delete all my data</span>
          </button>
        </div>
      </section>

      {/* Reset Confirmation Dialog */}
      {isResetConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsResetConfirmOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-surface border border-border rounded-card w-full max-w-sm p-6 shadow-subtle text-center">
            <RefreshCw className="w-8 h-8 text-primary mx-auto mb-2" />
            <h3 className="text-base font-bold text-text-primary mb-1">Reset to demo sample data?</h3>
            <p className="text-xs text-text-secondary mb-4">
              This will overwrite current records and restore 20 realistic distributor customers and 50 invoices.
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary rounded-btn focus-ring"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setIsResetConfirmOpen(false);
                }}
                className="px-4 py-2 bg-primary text-text-on-primary text-xs font-semibold rounded-btn hover:bg-primary-hover shadow-xs focus-ring"
              >
                Yes, reset demo data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Confirmation Dialog */}
      {isDeleteConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsDeleteConfirmOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-primary/50 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-surface border border-border rounded-card w-full max-w-sm p-6 shadow-subtle text-center">
            <div className="w-12 h-12 bg-danger-soft text-danger-text rounded-full flex items-center justify-center mx-auto mb-2">
              <AlertTriangle className="w-6 h-6 text-danger-text" />
            </div>
            <h3 className="text-base font-bold text-text-primary mb-1">Delete all application data?</h3>
            <p className="text-xs text-text-secondary mb-4">
              This action cannot be undone. All invoices, customers, promises and activity logs will be wiped clean.
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary rounded-btn focus-ring"
              >
                Cancel
              </button>
              {/* Coral fill with dark ink text as requested by component rules */}
              <button
                type="button"
                onClick={() => {
                  deleteAllData();
                  setIsDeleteConfirmOpen(false);
                }}
                className="px-4 py-2 bg-danger text-text-on-brand text-xs font-bold rounded-btn hover:bg-danger/90 shadow-xs focus-ring"
              >
                Yes, delete everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
