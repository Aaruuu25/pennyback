import { describe, it, expect } from 'vitest';
import {
  formatINR,
  formatDDMMM,
  getOutstanding,
  getInvoiceStatus,
  calculatePriorityScore,
  calculateCustomerReliability,
  calculateAgeingReport,
  generateReminderDraft,
  PRIORITY_WEIGHTS,
} from './business-logic';
import { Customer, Invoice, PromiseRecord } from '../types';

describe('business-logic unit tests', () => {
  const mockCustomer: Customer = {
    id: 'c1',
    name: 'Sharma Electricals',
    phone: '9876543210',
    city: 'Jaipur',
    createdAt: '2026-01-01T00:00:00Z',
  };

  const refDate = new Date('2026-11-24T12:00:00Z');

  describe('Currency & Date formatting', () => {
    it('formats Indian Rupees with proper Indian commas', () => {
      expect(formatINR(0)).toBe('₹0');
      expect(formatINR(999)).toBe('₹999');
      expect(formatINR(10000)).toBe('₹10,000');
      expect(formatINR(482000)).toBe('₹4,82,000');
      expect(formatINR(12500000)).toBe('₹1,25,00,000');
    });

    it('formats dates in DD MMM format', () => {
      expect(formatDDMMM('2026-11-24')).toBe('24 Nov');
      expect(formatDDMMM('2026-01-05')).toBe('05 Jan');
    });
  });

  describe('Invoice Status calculation', () => {
    it('identifies paid invoices', () => {
      const inv: Invoice = {
        id: 'i1',
        number: 'INV-101',
        customerId: 'c1',
        amount: 50000,
        amountPaid: 50000,
        invoiceDate: '2026-10-01',
        dueDate: '2026-10-31',
      };
      expect(getInvoiceStatus(inv, refDate)).toBe('paid');
      expect(getOutstanding(inv)).toBe(0);
    });

    it('identifies overdue invoices', () => {
      const inv: Invoice = {
        id: 'i2',
        number: 'INV-102',
        customerId: 'c1',
        amount: 50000,
        amountPaid: 0,
        invoiceDate: '2026-10-01',
        dueDate: '2026-11-10',
      };
      expect(getInvoiceStatus(inv, refDate)).toBe('overdue');
    });

    it('identifies invoices due today', () => {
      const inv: Invoice = {
        id: 'i3',
        number: 'INV-103',
        customerId: 'c1',
        amount: 50000,
        amountPaid: 0,
        invoiceDate: '2026-10-24',
        dueDate: '2026-11-24',
      };
      expect(getInvoiceStatus(inv, refDate)).toBe('due_today');
    });

    it('identifies invoices due soon (within 7 days)', () => {
      const inv: Invoice = {
        id: 'i4',
        number: 'INV-104',
        customerId: 'c1',
        amount: 50000,
        amountPaid: 0,
        invoiceDate: '2026-10-30',
        dueDate: '2026-11-28',
      };
      expect(getInvoiceStatus(inv, refDate)).toBe('due_soon');
    });
  });

  describe('Priority scoring & transparent rules', () => {
    it('excludes fully paid invoices from queue', () => {
      const inv: Invoice = {
        id: 'i1',
        number: 'INV-101',
        customerId: 'c1',
        amount: 25000,
        amountPaid: 25000,
        invoiceDate: '2026-10-01',
        dueDate: '2026-10-15',
      };
      expect(calculatePriorityScore(inv, mockCustomer, [], refDate)).toBeNull();
    });

    it('excludes snoozed invoices from queue until snooze ends', () => {
      const inv: Invoice = {
        id: 'i2',
        number: 'INV-102',
        customerId: 'c1',
        amount: 30000,
        amountPaid: 0,
        invoiceDate: '2026-10-01',
        dueDate: '2026-11-10',
        snoozedUntil: '2026-11-26', // snoozed until 2 days from refDate
      };
      expect(calculatePriorityScore(inv, mockCustomer, [], refDate)).toBeNull();
    });

    it('excludes invoices with a pending promise in the future', () => {
      const inv: Invoice = {
        id: 'i3',
        number: 'INV-103',
        customerId: 'c1',
        amount: 40000,
        amountPaid: 0,
        invoiceDate: '2026-10-01',
        dueDate: '2026-11-10',
      };
      const futurePromise: PromiseRecord = {
        id: 'p1',
        customerId: 'c1',
        invoiceIds: ['i3'],
        amount: 40000,
        promisedDate: '2026-11-28',
        outcome: 'pending',
        createdAt: '2026-11-20',
      };
      expect(calculatePriorityScore(inv, mockCustomer, [futurePromise], refDate)).toBeNull();
    });

    it('scores missed promise correctly (+100 base + 1/day late + past missed + amount)', () => {
      const inv: Invoice = {
        id: 'i4',
        number: 'INV-104',
        customerId: 'c1',
        amount: 60000,
        amountPaid: 0,
        invoiceDate: '2026-10-01',
        dueDate: '2026-11-01', // 23 days overdue
      };
      // Promise was for 2026-11-22 (2 days ago), missed
      const missedPromise: PromiseRecord = {
        id: 'p2',
        customerId: 'c1',
        invoiceIds: ['i4'],
        amount: 60000,
        promisedDate: '2026-11-22',
        outcome: 'missed',
        createdAt: '2026-11-15',
      };
      // Earlier missed promise for this customer
      const earlierPromise: PromiseRecord = {
        id: 'p0',
        customerId: 'c1',
        invoiceIds: [],
        amount: 20000,
        promisedDate: '2026-10-15',
        outcome: 'missed',
        createdAt: '2026-10-10',
      };

      const result = calculatePriorityScore(inv, mockCustomer, [missedPromise, earlierPromise], refDate);
      expect(result).not.toBeNull();
      if (!result) return;

      // Missed points: 100 + (2 days * 1) = 102
      // Overdue: 30 base + (23 days * 0.5) = 41.5
      // Earlier missed count: 2 total missed * 5 = 10
      // Amount: 60000 / 10000 = 6
      // Total expected: 102 + 41.5 + 10 + 6 = 159.5
      expect(result.score).toBe(159.5);
      expect(result.primaryReason).toContain('Promised to pay 22 Nov, not received');
      expect(result.primaryReason).toContain('2nd missed promise');
    });

    it('scores promise due today (+70 points)', () => {
      const inv: Invoice = {
        id: 'i5',
        number: 'INV-105',
        customerId: 'c1',
        amount: 50000,
        amountPaid: 0,
        invoiceDate: '2026-10-01',
        dueDate: '2026-11-20', // 4 days overdue
      };
      const todayPromise: PromiseRecord = {
        id: 'p3',
        customerId: 'c1',
        invoiceIds: ['i5'],
        amount: 50000,
        promisedDate: '2026-11-24', // today
        outcome: 'pending',
        createdAt: '2026-11-20',
      };

      const result = calculatePriorityScore(inv, mockCustomer, [todayPromise], refDate);
      expect(result).not.toBeNull();
      if (!result) return;

      // Promise due today: 70
      // Overdue 4 days: 30 + 4*0.5 = 32
      // Amount: 50000/10000 = 5
      // Total: 70 + 32 + 5 = 107
      expect(result.score).toBe(107);
      expect(result.primaryReason).toContain('Promised to pay today (24 Nov)');
    });

    it('caps overdue contribution at 30 days', () => {
      const inv: Invoice = {
        id: 'i6',
        number: 'INV-106',
        customerId: 'c1',
        amount: 10000,
        amountPaid: 0,
        invoiceDate: '2026-08-01',
        dueDate: '2026-09-01', // >80 days overdue
      };

      const result = calculatePriorityScore(inv, mockCustomer, [], refDate);
      expect(result).not.toBeNull();
      if (!result) return;

      // Overdue: 30 base + (capped at 30 * 0.5 = 15) = 45
      // Amount: 10000/10000 = 1
      // Total: 46
      expect(result.score).toBe(46);
    });
  });

  describe('Customer Reliability logic', () => {
    it('labels customer as Reliable when no missed promises and no overdue >60d', () => {
      const rel = calculateCustomerReliability(mockCustomer, [], [], refDate);
      expect(rel.level).toBe('Reliable');
    });

    it('labels customer as Watch when 1-2 missed promises exist', () => {
      const p1: PromiseRecord = {
        id: 'p1',
        customerId: 'c1',
        invoiceIds: [],
        amount: 10000,
        promisedDate: '2026-11-10',
        outcome: 'missed',
        createdAt: '2026-11-01',
      };
      const rel = calculateCustomerReliability(mockCustomer, [], [p1], refDate);
      expect(rel.level).toBe('Watch');
      expect(rel.reason).toContain('1 missed promise in last 90 days');
    });

    it('labels customer as Risky when 3+ missed promises exist', () => {
      const promises: PromiseRecord[] = [1, 2, 3].map((num) => ({
        id: `p${num}`,
        customerId: 'c1',
        invoiceIds: [],
        amount: 10000,
        promisedDate: `2026-10-0${num}`,
        outcome: 'missed',
        createdAt: '2026-10-01',
      }));
      const rel = calculateCustomerReliability(mockCustomer, [], promises, refDate);
      expect(rel.level).toBe('Risky');
      expect(rel.reason).toContain('3 missed promises on record');
    });

    it('labels customer as Risky when invoice is >60 days overdue', () => {
      const oldInv: Invoice = {
        id: 'i-old',
        number: 'INV-OLD',
        customerId: 'c1',
        amount: 20000,
        amountPaid: 0,
        invoiceDate: '2026-08-01',
        dueDate: '2026-09-01', // >80 days overdue
      };
      const rel = calculateCustomerReliability(mockCustomer, [oldInv], [], refDate);
      expect(rel.level).toBe('Risky');
      expect(rel.reason).toContain('>60 days');
    });
  });

  describe('Ageing report calculation', () => {
    it('buckets invoices accurately', () => {
      const invoices: Invoice[] = [
        { id: '1', number: '1', customerId: 'c1', amount: 10000, amountPaid: 0, invoiceDate: '2026-11-20', dueDate: '2026-11-30' }, // Not due
        { id: '2', number: '2', customerId: 'c1', amount: 20000, amountPaid: 0, invoiceDate: '2026-10-20', dueDate: '2026-11-10' }, // 14d -> 1-30
        { id: '3', number: '3', customerId: 'c1', amount: 30000, amountPaid: 0, invoiceDate: '2026-09-20', dueDate: '2026-10-10' }, // 45d -> 31-60
        { id: '4', number: '4', customerId: 'c1', amount: 40000, amountPaid: 0, invoiceDate: '2026-08-20', dueDate: '2026-09-10' }, // 75d -> 61-90
        { id: '5', number: '5', customerId: 'c1', amount: 50000, amountPaid: 0, invoiceDate: '2026-07-01', dueDate: '2026-08-01' }, // 115d -> 90+
      ];

      const report = calculateAgeingReport(invoices, refDate);
      expect(report.totalOutstanding).toBe(150000);
      expect(report.buckets.find((b) => b.key === 'not_due')?.amount).toBe(10000);
      expect(report.buckets.find((b) => b.key === '1_30')?.amount).toBe(20000);
      expect(report.buckets.find((b) => b.key === '31_60')?.amount).toBe(30000);
      expect(report.buckets.find((b) => b.key === '61_90')?.amount).toBe(40000);
      expect(report.buckets.find((b) => b.key === '90_plus')?.amount).toBe(50000);
    });
  });

  describe('Reminder draft generator', () => {
    it('generates English polite reminder with WhatsApp link', () => {
      const inv: Invoice = {
        id: 'i1',
        number: 'INV-402',
        customerId: 'c1',
        amount: 85000,
        amountPaid: 0,
        invoiceDate: '2026-10-01',
        dueDate: '2026-11-01',
      };
      const draft = generateReminderDraft({
        tone: 'friendly',
        language: 'en',
        invoices: [inv],
        customer: mockCustomer,
        businessName: 'Apex Traders',
        referenceDate: refDate,
      });

      expect(draft.text).toContain('Apex Traders');
      expect(draft.text).toContain('₹85,000');
      expect(draft.text).toContain('INV-402');
      expect(draft.whatsappUrl).toContain('https://wa.me/919876543210?text=');
    });

    it('generates Hindi reminder draft', () => {
      const inv: Invoice = {
        id: 'i1',
        number: 'INV-402',
        customerId: 'c1',
        amount: 85000,
        amountPaid: 0,
        invoiceDate: '2026-10-01',
        dueDate: '2026-11-01',
      };
      const draft = generateReminderDraft({
        tone: 'firm',
        language: 'hi',
        invoices: [inv],
        customer: mockCustomer,
        businessName: 'Apex Traders',
        referenceDate: refDate,
      });

      expect(draft.text).toContain('नमस्ते Sharma Electricals जी');
      expect(draft.text).toContain('₹85,000');
    });
  });
});
