import { Customer, Invoice, PromiseRecord, Activity, Settings } from '../types';
import { generateSeedData } from './seed-data';
import { parseISO, isBefore, startOfDay } from 'date-fns';
import { getOutstanding } from './business-logic';

const STORAGE_KEYS = {
  CUSTOMERS: 'collectiq_customers_v1',
  INVOICES: 'collectiq_invoices_v1',
  PROMISES: 'collectiq_promises_v1',
  ACTIVITIES: 'collectiq_activities_v1',
  SETTINGS: 'collectiq_settings_v1',
  DEMO_NOTICE_DISMISSED: 'collectiq_demo_notice_dismissed_v1',
  DONE_TODAY: 'collectiq_done_today_v1',
  TEST_PHONE_MIGRATED: 'collectiq_test_phone_migrated_v1',
  CLEAN_SLATE_MIGRATED: 'collectiq_clean_slate_v1',
};

// Memory fallback in case localStorage is disabled or throws QuotaExceededError
const memoryStore: Record<string, string> = {};

function safeGetItem(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch (err) {
    console.warn(`[CollectIQ] localStorage read error for ${key}:`, err);
  }
  return memoryStore[key] || null;
}

function safeSetItem(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return;
    }
  } catch (err) {
    console.warn(`[CollectIQ] localStorage write error for ${key}:`, err);
  }
  memoryStore[key] = value;
}

function safeRemoveItem(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
  delete memoryStore[key];
}

export interface AppStateData {
  customers: Customer[];
  invoices: Invoice[];
  promises: PromiseRecord[];
  activities: Activity[];
  settings: Settings;
  demoNoticeDismissed: boolean;
  doneTodayIds: string[];
}

/**
 * Automatically inspects and marks any pending promises whose promised date has passed
 * as 'missed' if the associated invoice is still unpaid.
 */
export function autoFlagMissedPromises(
  promises: PromiseRecord[],
  invoices: Invoice[],
  referenceDate: Date = new Date()
): { updatedPromises: PromiseRecord[]; modifiedCount: number } {
  const today = startOfDay(referenceDate);
  let modifiedCount = 0;

  const updatedPromises = promises.map((p) => {
    if (p.outcome === 'pending') {
      const pDate = startOfDay(parseISO(p.promisedDate));
      if (isBefore(pDate, today)) {
        // Check if any linked invoice is still unpaid
        const linkedInvoices = invoices.filter((inv) => p.invoiceIds.includes(inv.id));
        const stillUnpaid = linkedInvoices.some((inv) => getOutstanding(inv) > 0);
        
        // If linked invoices are still unpaid (or no specific invoice linked), it is missed
        if (linkedInvoices.length === 0 || stillUnpaid) {
          modifiedCount++;
          return { ...p, outcome: 'missed' as const };
        } else {
          return { ...p, outcome: 'kept' as const };
        }
      }
    }
    return p;
  });

  return { updatedPromises, modifiedCount };
}

/**
 * Load all application data with safe seed initialization and missed promise check
 */
export function loadInitialData(): AppStateData {
  try {
    const rawCustomers = safeGetItem(STORAGE_KEYS.CUSTOMERS);
    const rawInvoices = safeGetItem(STORAGE_KEYS.INVOICES);
    const rawPromises = safeGetItem(STORAGE_KEYS.PROMISES);
    const rawActivities = safeGetItem(STORAGE_KEYS.ACTIVITIES);
    const rawSettings = safeGetItem(STORAGE_KEYS.SETTINGS);
    const rawDemoNotice = safeGetItem(STORAGE_KEYS.DEMO_NOTICE_DISMISSED);
    const rawDoneToday = safeGetItem(STORAGE_KEYS.DONE_TODAY);

    // Start clean with empty data on fresh install or one-time clean-slate wipe
    if (!rawCustomers || !rawInvoices || safeGetItem(STORAGE_KEYS.CLEAN_SLATE_MIGRATED) !== 'true') {
      const cleanSettings: Settings = {
        businessName: 'My Distribution Firm',
        tone: 'firm',
        language: 'hinglish',
        theme: 'system',
        paymentTermsDays: 30,
      };
      saveDataToStorage([], [], [], [], cleanSettings);
      safeSetItem(STORAGE_KEYS.DONE_TODAY, JSON.stringify([]));
      safeSetItem(STORAGE_KEYS.CLEAN_SLATE_MIGRATED, 'true');
      return {
        customers: [],
        invoices: [],
        promises: [],
        activities: [],
        settings: cleanSettings,
        demoNoticeDismissed: true,
        doneTodayIds: [],
      };
    }

    let customers: Customer[] = JSON.parse(rawCustomers);
    const invoices: Invoice[] = JSON.parse(rawInvoices);

    // One-time migration: replace old random demo phone numbers with user test number 9021078646
    if (safeGetItem(STORAGE_KEYS.TEST_PHONE_MIGRATED) !== 'true') {
      customers = customers.map((c) =>
        c.id.startsWith('cust-') ? { ...c, phone: '9021078646' } : c
      );
      safeSetItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
      safeSetItem(STORAGE_KEYS.TEST_PHONE_MIGRATED, 'true');
    }
    let promises: PromiseRecord[] = rawPromises ? JSON.parse(rawPromises) : [];
    const activities: Activity[] = rawActivities ? JSON.parse(rawActivities) : [];
    const settings: Settings = rawSettings
      ? JSON.parse(rawSettings)
      : {
          businessName: 'Radha Krishna Trading Co.',
          tone: 'firm',
          language: 'hinglish',
          theme: 'system',
          paymentTermsDays: 30,
        };

    const demoNoticeDismissed = rawDemoNotice === 'true';
    const doneTodayIds: string[] = rawDoneToday ? JSON.parse(rawDoneToday) : [];

    // Automatically flag missed promises
    const { updatedPromises, modifiedCount } = autoFlagMissedPromises(promises, invoices);
    if (modifiedCount > 0) {
      promises = updatedPromises;
      safeSetItem(STORAGE_KEYS.PROMISES, JSON.stringify(promises));
    }

    return {
      customers,
      invoices,
      promises,
      activities,
      settings,
      demoNoticeDismissed,
      doneTodayIds,
    };
  } catch (err) {
    console.error('[CollectIQ] Error loading stored data, loading fallback seed data:', err);
    const seed = generateSeedData();
    return {
      customers: seed.customers,
      invoices: seed.invoices,
      promises: seed.promises,
      activities: seed.activities,
      settings: seed.settings,
      demoNoticeDismissed: false,
      doneTodayIds: [],
    };
  }
}

/**
 * Save data to storage with error resilience
 */
export function saveDataToStorage(
  customers: Customer[],
  invoices: Invoice[],
  promises: PromiseRecord[],
  activities: Activity[],
  settings: Settings
): void {
  safeSetItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  safeSetItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  safeSetItem(STORAGE_KEYS.PROMISES, JSON.stringify(promises));
  safeSetItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
  safeSetItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function saveDemoNoticeDismissed(dismissed: boolean): void {
  safeSetItem(STORAGE_KEYS.DEMO_NOTICE_DISMISSED, dismissed ? 'true' : 'false');
}

export function saveDoneToday(ids: string[]): void {
  safeSetItem(STORAGE_KEYS.DONE_TODAY, JSON.stringify(ids));
}

export function clearAllStorageData(): void {
  safeRemoveItem(STORAGE_KEYS.CUSTOMERS);
  safeRemoveItem(STORAGE_KEYS.INVOICES);
  safeRemoveItem(STORAGE_KEYS.PROMISES);
  safeRemoveItem(STORAGE_KEYS.ACTIVITIES);
  safeRemoveItem(STORAGE_KEYS.SETTINGS);
  safeRemoveItem(STORAGE_KEYS.DEMO_NOTICE_DISMISSED);
  safeRemoveItem(STORAGE_KEYS.DONE_TODAY);
}
