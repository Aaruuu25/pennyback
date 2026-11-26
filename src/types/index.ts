export type InvoiceStatus = 'paid' | 'partially_paid' | 'overdue' | 'due_today' | 'due_soon' | 'not_due';

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  city: string;
  notes?: string;
  createdAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  customerId: string;
  amount: number;
  amountPaid: number;
  invoiceDate: string; // YYYY-MM-DD
  dueDate: string;     // YYYY-MM-DD
  snoozedUntil?: string | null; // YYYY-MM-DD
}

export type PromiseOutcome = 'pending' | 'kept' | 'missed' | 'rescheduled';

export interface PromiseRecord {
  id: string;
  customerId: string;
  invoiceIds: string[];
  amount: number;
  promisedDate: string; // YYYY-MM-DD
  outcome: PromiseOutcome;
  note?: string;
  createdAt: string;
}

export type ActivityType = 'note' | 'reminder' | 'promise' | 'payment';

export interface Activity {
  id: string;
  customerId: string;
  invoiceId?: string;
  type: ActivityType;
  text: string;
  createdAt: string;
}

export type ReminderTone = 'friendly' | 'firm' | 'final';
export type ReminderLanguage = 'en' | 'hi' | 'hinglish';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface Settings {
  businessName: string;
  tone: ReminderTone;
  language: ReminderLanguage;
  uiLanguage?: 'en' | 'hi';
  theme: ThemePreference;
  paymentTermsDays: number;
  paymentDetails?: string;
  customTemplates?: Record<string, string>;
}

export type ReliabilityLevel = 'Reliable' | 'Watch' | 'Risky';

export interface CustomerReliability {
  level: ReliabilityLevel;
  reason: string;
}

export interface PriorityItem {
  invoice: Invoice;
  customer: Customer;
  score: number;
  primaryReason: string;
  detailedReasons: string[];
  daysOverdue: number;
  associatedPromise?: PromiseRecord;
  missedPromiseCount: number;
  outstandingAmount: number;
}

export interface AgeingBucket {
  key: 'not_due' | '1_30' | '31_60' | '61_90' | '90_plus';
  label: string;
  amount: number;
  count: number;
  percentage: number;
  invoices: Invoice[];
}

export interface AgeingReport {
  totalOutstanding: number;
  buckets: AgeingBucket[];
}
