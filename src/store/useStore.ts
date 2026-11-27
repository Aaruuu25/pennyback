import { create } from 'zustand';
import {
  Customer,
  Invoice,
  PromiseRecord,
  Activity,
  Settings,
  ThemePreference,
  PromiseOutcome,
} from '../types';
import {
  loadInitialData,
  saveDataToStorage,
  saveDemoNoticeDismissed,
  saveDoneToday,
  clearAllStorageData,
} from '../lib/storage';
import { generateSeedData } from '../lib/seed-data';
import { format, addDays } from 'date-fns';
import { formatINR, getOutstanding } from '../lib/business-logic';

export type InvoiceFilterType = 'unpaid' | 'overdue' | 'missed' | 'due_this_week' | 'paid' | 'all';

interface ToastState {
  id: string;
  message: string;
  undoAction?: () => void;
  undoLabel?: string;
}

interface AppStore {
  customers: Customer[];
  invoices: Invoice[];
  promises: PromiseRecord[];
  activities: Activity[];
  settings: Settings;
  demoNoticeDismissed: boolean;
  doneTodayIds: string[];
  
  // UI filter states
  invoiceFilter: InvoiceFilterType;
  selectedCustomerIdFilter: string | null;
  searchQuery: string;

  // Toast / Undo notification
  currentToast: ToastState | null;

  // Actions
  setInvoiceFilter: (filter: InvoiceFilterType) => void;
  setSelectedCustomerIdFilter: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  showToast: (message: string, undoAction?: () => void, undoLabel?: string) => void;
  dismissToast: () => void;
  dismissDemoNotice: () => void;

  // Today tracking
  toggleDoneToday: (id: string) => void;

  // Invoice actions
  addInvoice: (invoiceData: Omit<Invoice, 'id'>) => Invoice;
  updateInvoice: (id: string, updates: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;
  restoreInvoice: (invoice: Invoice) => void;
  markPaid: (invoiceId: string, paymentAmount: number, note?: string) => void;
  snoozeInvoice: (invoiceId: string, days: number) => void;
  unSnoozeInvoice: (invoiceId: string) => void;

  // Promise actions
  recordPromise: (data: {
    customerId: string;
    invoiceIds: string[];
    amount: number;
    promisedDate: string;
    note?: string;
  }) => PromiseRecord;
  updatePromiseOutcome: (promiseId: string, outcome: PromiseOutcome) => void;

  // Customer actions
  addCustomer: (data: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  addActivity: (customerId: string, text: string, type: Activity['type'], invoiceId?: string) => void;

  // Settings & Data actions
  updateSettings: (updates: Partial<Settings>) => void;
  setTheme: (theme: ThemePreference) => void;
  resetDemoData: () => void;
  loadSampleData: () => void;
  deleteAllData: () => void;
  restoreBackupData: (data: {
    customers: Customer[];
    invoices: Invoice[];
    promises?: PromiseRecord[];
    activities?: Activity[];
    settings?: Partial<Settings>;
  }) => void;
  importInvoicesCsv: (newInvoices: Omit<Invoice, 'id'>[], newCustomers: Omit<Customer, 'id' | 'createdAt'>[]) => {
    importedCount: number;
  };
}

const initial = loadInitialData();

export const useStore = create<AppStore>((set, get) => ({
  customers: initial.customers,
  invoices: initial.invoices,
  promises: initial.promises,
  activities: initial.activities,
  settings: initial.settings,
  demoNoticeDismissed: initial.demoNoticeDismissed,
  doneTodayIds: initial.doneTodayIds,

  invoiceFilter: 'unpaid',
  selectedCustomerIdFilter: null,
  searchQuery: '',
  currentToast: null,

  setInvoiceFilter: (filter) => set({ invoiceFilter: filter }),
  setSelectedCustomerIdFilter: (id) => set({ selectedCustomerIdFilter: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),

  showToast: (message, undoAction, undoLabel = 'Undo') => {
    const id = `toast-${Date.now()}`;
    set({ currentToast: { id, message, undoAction, undoLabel } });
    setTimeout(() => {
      if (get().currentToast?.id === id) {
        set({ currentToast: null });
      }
    }, 6000);
  },

  dismissToast: () => set({ currentToast: null }),

  dismissDemoNotice: () => {
    saveDemoNoticeDismissed(true);
    set({ demoNoticeDismissed: true });
  },

  toggleDoneToday: (id) => {
    const current = get().doneTodayIds;
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    saveDoneToday(next);
    set({ doneTodayIds: next });
  },

  addInvoice: (invoiceData) => {
    const newInvoice: Invoice = {
      ...invoiceData,
      id: `inv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    const nextInvoices = [newInvoice, ...get().invoices];
    set({ invoices: nextInvoices });
    saveDataToStorage(get().customers, nextInvoices, get().promises, get().activities, get().settings);
    
    // Add activity
    get().addActivity(
      newInvoice.customerId,
      `Created invoice #${newInvoice.number} for ${formatINR(newInvoice.amount)}. Due on ${format(new Date(newInvoice.dueDate), 'dd MMM yyyy')}.`,
      'note',
      newInvoice.id
    );

    return newInvoice;
  },

  updateInvoice: (id, updates) => {
    const nextInvoices = get().invoices.map((inv) => (inv.id === id ? { ...inv, ...updates } : inv));
    set({ invoices: nextInvoices });
    saveDataToStorage(get().customers, nextInvoices, get().promises, get().activities, get().settings);
  },

  deleteInvoice: (id) => {
    const toDelete = get().invoices.find((inv) => inv.id === id);
    if (!toDelete) return;

    const nextInvoices = get().invoices.filter((inv) => inv.id !== id);
    set({ invoices: nextInvoices });
    saveDataToStorage(get().customers, nextInvoices, get().promises, get().activities, get().settings);

    get().showToast(`Deleted invoice #${toDelete.number}`, () => {
      get().restoreInvoice(toDelete);
    });
  },

  restoreInvoice: (invoice) => {
    const nextInvoices = [invoice, ...get().invoices];
    set({ invoices: nextInvoices });
    saveDataToStorage(get().customers, nextInvoices, get().promises, get().activities, get().settings);
    get().showToast(`Restored invoice #${invoice.number}`);
  },

  markPaid: (invoiceId, paymentAmount, note) => {
    const invoice = get().invoices.find((inv) => inv.id === invoiceId);
    if (!invoice) return;

    const currentPaid = invoice.amountPaid || 0;
    const newAmountPaid = Math.min(invoice.amount, currentPaid + paymentAmount);
    const isFullyPaid = newAmountPaid >= invoice.amount;

    const nextInvoices = get().invoices.map((inv) =>
      inv.id === invoiceId ? { ...inv, amountPaid: newAmountPaid } : inv
    );

    // If fully paid, update any pending or missed promises to kept!
    const nextPromises = get().promises.map((p) => {
      if (p.invoiceIds.includes(invoiceId) && (p.outcome === 'pending' || p.outcome === 'missed')) {
        return { ...p, outcome: 'kept' as const };
      }
      return p;
    });

    const paymentText = isFullyPaid
      ? `Full payment of ${formatINR(paymentAmount)} received for #${invoice.number}.${note ? ` Note: ${note}` : ''}`
      : `Part payment of ${formatINR(paymentAmount)} received for #${invoice.number}. Remaining balance: ${formatINR(invoice.amount - newAmountPaid)}.${note ? ` Note: ${note}` : ''}`;

    const newActivity: Activity = {
      id: `act-${Date.now()}`,
      customerId: invoice.customerId,
      invoiceId: invoice.id,
      type: 'payment',
      text: paymentText,
      createdAt: new Date().toISOString(),
    };

    const nextActivities = [newActivity, ...get().activities];

    set({
      invoices: nextInvoices,
      promises: nextPromises,
      activities: nextActivities,
    });

    saveDataToStorage(get().customers, nextInvoices, nextPromises, nextActivities, get().settings);
    get().showToast(`Payment recorded: ${formatINR(paymentAmount)} for #${invoice.number}`);
  },

  snoozeInvoice: (invoiceId, days) => {
    const snoozeDate = format(addDays(new Date(), days), 'yyyy-MM-dd');
    get().updateInvoice(invoiceId, { snoozedUntil: snoozeDate });
    get().showToast(`Snoozed for ${days} day${days === 1 ? '' : 's'}`);
  },

  unSnoozeInvoice: (invoiceId) => {
    get().updateInvoice(invoiceId, { snoozedUntil: null });
    get().showToast(`Removed snooze`);
  },

  recordPromise: (data) => {
    const newPromise: PromiseRecord = {
      id: `prom-${Date.now()}`,
      customerId: data.customerId,
      invoiceIds: data.invoiceIds,
      amount: data.amount,
      promisedDate: data.promisedDate,
      outcome: 'pending',
      note: data.note,
      createdAt: new Date().toISOString(),
    };

    const nextPromises = [newPromise, ...get().promises];

    // If snoozed, unsnooze since active promise is established
    data.invoiceIds.forEach((invId) => {
      get().updateInvoice(invId, { snoozedUntil: null });
    });

    const customer = get().customers.find((c) => c.id === data.customerId);
    const activityText = `Payment promise recorded: ${formatINR(data.amount)} promised for ${format(new Date(data.promisedDate), 'dd MMM')}.${data.note ? ` Note: ${data.note}` : ''}`;

    const newActivity: Activity = {
      id: `act-${Date.now()}`,
      customerId: data.customerId,
      invoiceId: data.invoiceIds[0],
      type: 'promise',
      text: activityText,
      createdAt: new Date().toISOString(),
    };

    const nextActivities = [newActivity, ...get().activities];

    set({ promises: nextPromises, activities: nextActivities });
    saveDataToStorage(get().customers, get().invoices, nextPromises, nextActivities, get().settings);
    get().showToast(`Promise recorded for ${format(new Date(data.promisedDate), 'dd MMM')}`);

    return newPromise;
  },

  updatePromiseOutcome: (promiseId, outcome) => {
    const promise = get().promises.find((p) => p.id === promiseId);
    if (!promise) return;

    const nextPromises = get().promises.map((p) => (p.id === promiseId ? { ...p, outcome } : p));
    const nextActivities = [
      {
        id: `act-${Date.now()}`,
        customerId: promise.customerId,
        invoiceId: promise.invoiceIds[0],
        type: 'promise' as const,
        text: `Promise for ${formatINR(promise.amount)} on ${format(new Date(promise.promisedDate), 'dd MMM')} marked as ${outcome}.`,
        createdAt: new Date().toISOString(),
      },
      ...get().activities,
    ];

    set({ promises: nextPromises, activities: nextActivities });
    saveDataToStorage(get().customers, get().invoices, nextPromises, nextActivities, get().settings);
    get().showToast(`Promise marked as ${outcome}`);
  },

  addCustomer: (data) => {
    const newCustomer: Customer = {
      ...data,
      id: `cust-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const nextCustomers = [newCustomer, ...get().customers];
    set({ customers: nextCustomers });
    saveDataToStorage(nextCustomers, get().invoices, get().promises, get().activities, get().settings);
    get().showToast(`Added customer "${newCustomer.name}"`);
    return newCustomer;
  },

  updateCustomer: (id, updates) => {
    const nextCustomers = get().customers.map((c) => (c.id === id ? { ...c, ...updates } : c));
    set({ customers: nextCustomers });
    saveDataToStorage(nextCustomers, get().invoices, get().promises, get().activities, get().settings);
    get().showToast('Customer details updated');
  },

  addActivity: (customerId, text, type, invoiceId) => {
    const newActivity: Activity = {
      id: `act-${Date.now()}`,
      customerId,
      invoiceId,
      type,
      text,
      createdAt: new Date().toISOString(),
    };
    const nextActivities = [newActivity, ...get().activities];
    set({ activities: nextActivities });
    saveDataToStorage(get().customers, get().invoices, get().promises, nextActivities, get().settings);
  },

  updateSettings: (updates) => {
    const nextSettings = { ...get().settings, ...updates };
    set({ settings: nextSettings });
    saveDataToStorage(get().customers, get().invoices, get().promises, get().activities, nextSettings);
    
    // Apply theme change to HTML element
    if (updates.theme) {
      applyThemeToDocument(updates.theme);
    }

    get().showToast('Settings saved');
  },

  setTheme: (theme) => {
    get().updateSettings({ theme });
  },

  resetDemoData: () => {
    clearAllStorageData();
    const seed = generateSeedData();
    saveDataToStorage(seed.customers, seed.invoices, seed.promises, seed.activities, seed.settings);
    set({
      customers: seed.customers,
      invoices: seed.invoices,
      promises: seed.promises,
      activities: seed.activities,
      settings: seed.settings,
      demoNoticeDismissed: false,
      doneTodayIds: [],
    });
    applyThemeToDocument(seed.settings.theme);
    get().showToast('Reset to demo sample data');
  },

  loadSampleData: () => {
    get().resetDemoData();
  },

  deleteAllData: () => {
    clearAllStorageData();
    const emptySettings: Settings = {
      businessName: 'My Distribution Firm',
      tone: 'firm',
      language: 'en',
      theme: 'system',
      paymentTermsDays: 30,
    };
    saveDataToStorage([], [], [], [], emptySettings);
    set({
      customers: [],
      invoices: [],
      promises: [],
      activities: [],
      settings: emptySettings,
      demoNoticeDismissed: true,
      doneTodayIds: [],
    });
    get().showToast('All data deleted successfully');
  },

  restoreBackupData: (data) => {
    const nextCustomers = Array.isArray(data.customers) ? data.customers : [];
    const nextInvoices = Array.isArray(data.invoices) ? data.invoices : [];
    const nextPromises = Array.isArray(data.promises) ? data.promises : [];
    const nextActivities = Array.isArray(data.activities) ? data.activities : [];
    const nextSettings: Settings = {
      ...get().settings,
      ...(data.settings || {}),
    };

    saveDataToStorage(nextCustomers, nextInvoices, nextPromises, nextActivities, nextSettings);
    saveDoneToday([]);
    applyThemeToDocument(nextSettings.theme || 'system');

    set({
      customers: nextCustomers,
      invoices: nextInvoices,
      promises: nextPromises,
      activities: nextActivities,
      settings: nextSettings,
      doneTodayIds: [],
    });
    get().showToast(`Backup restored: ${nextCustomers.length} customers, ${nextInvoices.length} invoices`);
  },

  importInvoicesCsv: (newInvoicesData, newCustomersData) => {
    const currentCustomers = [...get().customers];
    const createdCustomers: Customer[] = [];

    // Create or find customers
    for (const cData of newCustomersData) {
      const existing = currentCustomers.find((c) => c.name.toLowerCase().trim() === cData.name.toLowerCase().trim());
      if (!existing) {
        const created: Customer = {
          ...cData,
          id: `cust-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          createdAt: new Date().toISOString(),
        };
        currentCustomers.push(created);
        createdCustomers.push(created);
      }
    }

    // Create invoices
    const createdInvoices: Invoice[] = newInvoicesData.map((inv, idx) => ({
      ...inv,
      id: `inv-csv-${Date.now()}-${idx}`,
    }));

    const nextInvoices = [...createdInvoices, ...get().invoices];
    set({
      customers: currentCustomers,
      invoices: nextInvoices,
    });

    saveDataToStorage(currentCustomers, nextInvoices, get().promises, get().activities, get().settings);
    get().showToast(`Successfully imported ${createdInvoices.length} invoices`);

    return { importedCount: createdInvoices.length };
  },
}));

export function applyThemeToDocument(theme: ThemePreference): void {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else if (theme === 'light') {
    root.classList.remove('dark');
  } else {
    // system preference
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (prefersDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
}
