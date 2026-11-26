import { differenceInCalendarDays, parseISO, format, isAfter, isBefore, startOfDay, isSameDay } from 'date-fns';
import {
  Customer,
  Invoice,
  InvoiceStatus,
  PromiseRecord,
  CustomerReliability,
  PriorityItem,
  AgeingReport,
  AgeingBucket,
  ReminderTone,
  ReminderLanguage,
} from '../types';

export const PRIORITY_WEIGHTS = {
  MISSED_PROMISE_BASE: 100,
  MISSED_PROMISE_PER_DAY: 1,
  PROMISE_DUE_TODAY: 70,
  OVERDUE_BASE: 30,
  OVERDUE_PER_DAY: 0.5,
  OVERDUE_MAX_DAYS_CONTRIBUTION: 30, // Max 30 days contributed = +15 points
  EARLIER_MISSED_PROMISE: 5,
  AMOUNT_PER_TEN_THOUSAND: 1,
} as const;

/**
 * Format currency in Indian Rupees using Indian numbering (e.g. ₹4,82,000)
 */
export function formatINR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '₹0';
  const isNegative = amount < 0;
  const absVal = Math.round(Math.abs(amount));
  const str = absVal.toString();
  
  let result = '';
  if (str.length <= 3) {
    result = str;
  } else {
    const lastThree = str.substring(str.length - 3);
    const remaining = str.substring(0, str.length - 3);
    const withCommas = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    result = `${withCommas},${lastThree}`;
  }
  
  return `${isNegative ? '-' : ''}₹${result}`;
}

/**
 * Format date in DD MMM format (e.g. 24 Nov)
 */
export function formatDDMMM(dateInput: string | Date): string {
  try {
    const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    return format(d, 'dd MMM');
  } catch {
    return String(dateInput);
  }
}

/**
 * Format date in DD MMM yyyy format (e.g. 24 Nov 2026)
 */
export function formatFullDate(dateInput: string | Date): string {
  try {
    const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    return format(d, 'dd MMM yyyy');
  } catch {
    return String(dateInput);
  }
}

/**
 * Calculate outstanding balance on an invoice
 */
export function getOutstanding(invoice: Invoice): number {
  return Math.max(0, invoice.amount - (invoice.amountPaid || 0));
}

/**
 * Pure derived invoice status based on dates and payments
 */
export function getInvoiceStatus(invoice: Invoice, referenceDate: Date = new Date()): InvoiceStatus {
  const outstanding = getOutstanding(invoice);
  if (outstanding <= 0) {
    return 'paid';
  }

  const today = startOfDay(referenceDate);
  const due = startOfDay(parseISO(invoice.dueDate));
  const diffDays = differenceInCalendarDays(due, today);

  if (diffDays < 0) {
    return 'overdue';
  }
  if (diffDays === 0) {
    return 'due_today';
  }
  if (diffDays <= 7) {
    return 'due_soon';
  }
  if (invoice.amountPaid > 0 && invoice.amountPaid < invoice.amount) {
    return 'partially_paid';
  }
  return 'not_due';
}

/**
 * Check if invoice is currently snoozed
 */
export function isInvoiceSnoozed(invoice: Invoice, referenceDate: Date = new Date()): boolean {
  if (!invoice.snoozedUntil) return false;
  const today = startOfDay(referenceDate);
  const snoozeEnd = startOfDay(parseISO(invoice.snoozedUntil));
  return !isBefore(snoozeEnd, today); // True if snoozeEnd >= today
}

/**
 * Find the latest active promise linked to an invoice
 */
export function getLatestPromiseForInvoice(
  invoice: Invoice,
  promises: PromiseRecord[]
): PromiseRecord | undefined {
  const linked = promises.filter((p) => p.invoiceIds.includes(invoice.id));
  if (linked.length === 0) return undefined;
  return linked.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
}

/**
 * Calculate transparent priority score for an unpaid invoice
 */
export function calculatePriorityScore(
  invoice: Invoice,
  customer: Customer,
  allPromises: PromiseRecord[],
  referenceDate: Date = new Date()
): PriorityItem | null {
  const outstanding = getOutstanding(invoice);
  if (outstanding <= 0) return null; // Paid invoices never in follow-up queue

  // Check snooze
  if (isInvoiceSnoozed(invoice, referenceDate)) {
    return null;
  }

  const today = startOfDay(referenceDate);
  const due = startOfDay(parseISO(invoice.dueDate));
  const daysOverdue = Math.max(0, differenceInCalendarDays(today, due));

  // Find linked promises
  const linkedPromises = allPromises.filter((p) => p.invoiceIds.includes(invoice.id) || (p.customerId === customer.id && p.invoiceIds.length === 0));
  const customerPromises = allPromises.filter((p) => p.customerId === customer.id);
  const earlierMissedCount = customerPromises.filter((p) => p.outcome === 'missed').length;

  // Active promise for this invoice
  const activePromise = linkedPromises.find((p) => p.outcome === 'pending' || p.outcome === 'missed');

  // Check exclusion: invoice with pending promise in the future
  if (activePromise && activePromise.outcome === 'pending') {
    const promiseDate = startOfDay(parseISO(activePromise.promisedDate));
    if (isAfter(promiseDate, today)) {
      return null; // Excluded from today's queue
    }
  }

  let score = 0;
  let primaryReason = '';
  const detailedReasons: string[] = [];

  // 1. Missed promise calculation
  let hasMissedPromise = false;
  if (activePromise && activePromise.outcome === 'missed') {
    hasMissedPromise = true;
    const missedDate = startOfDay(parseISO(activePromise.promisedDate));
    const daysSinceMissed = Math.max(0, differenceInCalendarDays(today, missedDate));
    const missedPoints = PRIORITY_WEIGHTS.MISSED_PROMISE_BASE + (daysSinceMissed * PRIORITY_WEIGHTS.MISSED_PROMISE_PER_DAY);
    score += missedPoints;
    
    const formattedMissedDate = formatDDMMM(activePromise.promisedDate);
    const ordinal = earlierMissedCount === 1 ? '1st' : earlierMissedCount === 2 ? '2nd' : earlierMissedCount === 3 ? '3rd' : `${earlierMissedCount}th`;
    primaryReason = `Promised to pay ${formattedMissedDate}, not received. ${ordinal} missed promise.`;
    detailedReasons.push(`Missed payment promise (+${missedPoints} pts: ${PRIORITY_WEIGHTS.MISSED_PROMISE_BASE} base + ${daysSinceMissed} days late)`);
  }

  // 2. Promise due today
  let isPromiseToday = false;
  if (!hasMissedPromise && activePromise && activePromise.outcome === 'pending') {
    const promiseDate = startOfDay(parseISO(activePromise.promisedDate));
    if (isSameDay(promiseDate, today)) {
      isPromiseToday = true;
      score += PRIORITY_WEIGHTS.PROMISE_DUE_TODAY;
      primaryReason = `Promised to pay today (${formatDDMMM(activePromise.promisedDate)}). Check for credit.`;
      detailedReasons.push(`Payment promised today (+${PRIORITY_WEIGHTS.PROMISE_DUE_TODAY} pts)`);
    }
  }

  // 3. Overdue calculation
  if (daysOverdue > 0) {
    const cappedDays = Math.min(daysOverdue, PRIORITY_WEIGHTS.OVERDUE_MAX_DAYS_CONTRIBUTION);
    const overduePoints = PRIORITY_WEIGHTS.OVERDUE_BASE + (cappedDays * PRIORITY_WEIGHTS.OVERDUE_PER_DAY);
    score += overduePoints;
    
    if (!primaryReason) {
      primaryReason = `Overdue by ${daysOverdue} day${daysOverdue === 1 ? '' : 's'}. Due date was ${formatDDMMM(invoice.dueDate)}.`;
    }
    detailedReasons.push(`Overdue by ${daysOverdue} days (+${overduePoints} pts: ${PRIORITY_WEIGHTS.OVERDUE_BASE} base + ${cappedDays * PRIORITY_WEIGHTS.OVERDUE_PER_DAY} for days)`);
  } else if (!primaryReason) {
    const dueInDays = differenceInCalendarDays(due, today);
    if (dueInDays === 0) {
      primaryReason = `Due today. Friendly payment reminder recommended.`;
    } else {
      primaryReason = `Due in ${dueInDays} days (${formatDDMMM(invoice.dueDate)}).`;
    }
  }

  // 4. Earlier missed promises by customer
  if (earlierMissedCount > 0) {
    const earlierPoints = earlierMissedCount * PRIORITY_WEIGHTS.EARLIER_MISSED_PROMISE;
    score += earlierPoints;
    detailedReasons.push(`Customer history: ${earlierMissedCount} past missed promise${earlierMissedCount === 1 ? '' : 's'} (+${earlierPoints} pts)`);
  }

  // 5. Amount contribution
  const amountPoints = Math.floor(outstanding / 10000) * PRIORITY_WEIGHTS.AMOUNT_PER_TEN_THOUSAND;
  if (amountPoints > 0) {
    score += amountPoints;
    detailedReasons.push(`Amount factor (+${amountPoints} pts for ${formatINR(outstanding)} balance)`);
  }

  return {
    invoice,
    customer,
    score: Math.round(score * 10) / 10,
    primaryReason,
    detailedReasons,
    daysOverdue,
    associatedPromise: activePromise,
    missedPromiseCount: earlierMissedCount,
    outstandingAmount: outstanding,
  };
}

/**
 * Calculate Customer Reliability
 * Rule:
 * Reliable: No missed promises in 90 days (and no severely overdue invoices >60d)
 * Watch: 1-2 missed promises or oldest overdue 31-60 days
 * Risky: 3+ missed promises or oldest invoice over 60 days overdue
 */
export function calculateCustomerReliability(
  customer: Customer,
  invoices: Invoice[],
  promises: PromiseRecord[],
  referenceDate: Date = new Date()
): CustomerReliability {
  const today = startOfDay(referenceDate);
  const ninetyDaysAgo = new Date(today);
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  const customerPromises = promises.filter((p) => p.customerId === customer.id);
  const customerInvoices = invoices.filter((inv) => inv.customerId === customer.id && getOutstanding(inv) > 0);

  // Missed promises in last 90 days
  const recentMissed = customerPromises.filter((p) => {
    if (p.outcome !== 'missed') return false;
    const pDate = parseISO(p.promisedDate);
    return !isBefore(pDate, ninetyDaysAgo);
  });

  const totalMissed = customerPromises.filter((p) => p.outcome === 'missed').length;

  // Find oldest overdue invoice
  let maxDaysOverdue = 0;
  for (const inv of customerInvoices) {
    const due = startOfDay(parseISO(inv.dueDate));
    const overdue = Math.max(0, differenceInCalendarDays(today, due));
    if (overdue > maxDaysOverdue) {
      maxDaysOverdue = overdue;
    }
  }

  if (totalMissed >= 3 || maxDaysOverdue > 60) {
    let reason = '';
    if (totalMissed >= 3 && maxDaysOverdue > 60) {
      reason = `${totalMissed} missed promises and invoice is ${maxDaysOverdue} days overdue.`;
    } else if (totalMissed >= 3) {
      reason = `${totalMissed} missed promises on record. High default risk.`;
    } else {
      reason = `Oldest invoice is ${maxDaysOverdue} days overdue (>60 days).`;
    }
    return { level: 'Risky', reason };
  }

  if (recentMissed.length >= 1 || (maxDaysOverdue > 30 && maxDaysOverdue <= 60)) {
    let reason = '';
    if (recentMissed.length > 0) {
      reason = `${recentMissed.length} missed promise${recentMissed.length === 1 ? '' : 's'} in last 90 days. Requires prompt attention.`;
    } else {
      reason = `Invoice overdue by ${maxDaysOverdue} days. Keep under observation.`;
    }
    return { level: 'Watch', reason };
  }

  return {
    level: 'Reliable',
    reason: 'No missed promises in the last 90 days. Settles dues reliably within terms.',
  };
}

/**
 * Calculate Ageing Report Buckets
 * Buckets: Not due, 1-30, 31-60, 61-90, 90+ days
 */
export function calculateAgeingReport(
  invoices: Invoice[],
  referenceDate: Date = new Date()
): AgeingReport {
  const today = startOfDay(referenceDate);
  const unpaidInvoices = invoices.filter((inv) => getOutstanding(inv) > 0);

  const bucketsData: Record<'not_due' | '1_30' | '31_60' | '61_90' | '90_plus', { label: string; invoices: Invoice[] }> = {
    not_due: { label: 'Not due', invoices: [] },
    '1_30': { label: '1–30 days', invoices: [] },
    '31_60': { label: '31–60 days', invoices: [] },
    '61_90': { label: '61–90 days', invoices: [] },
    '90_plus': { label: '90+ days', invoices: [] },
  };

  let totalOutstanding = 0;

  for (const inv of unpaidInvoices) {
    const outstanding = getOutstanding(inv);
    totalOutstanding += outstanding;
    const due = startOfDay(parseISO(inv.dueDate));
    const daysOverdue = differenceInCalendarDays(today, due);

    if (daysOverdue <= 0) {
      bucketsData.not_due.invoices.push(inv);
    } else if (daysOverdue <= 30) {
      bucketsData['1_30'].invoices.push(inv);
    } else if (daysOverdue <= 60) {
      bucketsData['31_60'].invoices.push(inv);
    } else if (daysOverdue <= 90) {
      bucketsData['61_90'].invoices.push(inv);
    } else {
      bucketsData['90_plus'].invoices.push(inv);
    }
  }

  const buckets: AgeingBucket[] = (Object.keys(bucketsData) as (keyof typeof bucketsData)[]).map((key) => {
    const b = bucketsData[key];
    const amount = b.invoices.reduce((sum, inv) => sum + getOutstanding(inv), 0);
    const percentage = totalOutstanding > 0 ? Math.round((amount / totalOutstanding) * 1000) / 10 : 0;
    return {
      key,
      label: b.label,
      amount,
      count: b.invoices.length,
      percentage,
      invoices: b.invoices,
    };
  });

  return { totalOutstanding, buckets };
}

/**
 * Top 5 Customers by Overdue Amount
 */
export function getTopOverdueCustomers(
  customers: Customer[],
  invoices: Invoice[],
  referenceDate: Date = new Date()
) {
  const today = startOfDay(referenceDate);
  const map = new Map<string, { customer: Customer; overdueAmount: number; invoiceCount: number }>();

  for (const inv of invoices) {
    const outstanding = getOutstanding(inv);
    if (outstanding <= 0) continue;
    const due = startOfDay(parseISO(inv.dueDate));
    if (isBefore(due, today)) {
      const cust = customers.find((c) => c.id === inv.customerId);
      if (!cust) continue;
      const existing = map.get(cust.id) || { customer: cust, overdueAmount: 0, invoiceCount: 0 };
      existing.overdueAmount += outstanding;
      existing.invoiceCount += 1;
      map.set(cust.id, existing);
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.overdueAmount - a.overdueAmount)
    .slice(0, 5);
}

/**
 * Generate polite WhatsApp/SMS reminder draft
 * Never auto-sends; generates clean text with copy and wa.me link.
 */
export interface ReminderDraftOptions {
  tone: ReminderTone;
  language: ReminderLanguage;
  invoices: Invoice[];
  customer: Customer;
  businessName: string;
  associatedPromise?: PromiseRecord;
  paymentDetails?: string;
  referenceDate?: Date;
}

export function generateReminderDraft({
  tone,
  language,
  invoices,
  customer,
  businessName,
  associatedPromise,
  paymentDetails,
  referenceDate = new Date(),
}: ReminderDraftOptions): { text: string; whatsappUrl: string } {
  const totalAmount = invoices.reduce((sum, inv) => sum + getOutstanding(inv), 0);
  const formattedAmount = formatINR(totalAmount);
  const invNumbers = invoices.map((inv) => inv.number).join(', ');
  const singleInv = invoices.length === 1 ? invoices[0] : null;
  const isMultiple = invoices.length > 1;

  const today = startOfDay(referenceDate);
  const isPromiseToday = associatedPromise && associatedPromise.outcome === 'pending' && isSameDay(parseISO(associatedPromise.promisedDate), today);
  const isPromiseMissed = associatedPromise && associatedPromise.outcome === 'missed';
  const promisedDateStr = associatedPromise ? formatDDMMM(associatedPromise.promisedDate) : '';

  let message = '';

  // 1. English
  if (language === 'en') {
    if (isPromiseMissed) {
      if (tone === 'friendly') {
        message = `Hi ${customer.name}, greeting from ${businessName}. As per our conversation, payment of ${formattedAmount} for invoice ${invNumbers} was expected by ${promisedDateStr}. We haven't received it yet. Could you kindly check and update us on the status? Thank you!`;
      } else if (tone === 'final') {
        message = `Dear ${customer.name}, this is an urgent reminder from ${businessName}. Payment of ${formattedAmount} against invoice(s) ${invNumbers} remains unpaid despite the commitment for ${promisedDateStr}. Please arrange the transfer today to avoid supply disruption.`;
      } else {
        // firm
        message = `Dear ${customer.name}, reminder from ${businessName}. Payment of ${formattedAmount} against invoice ${invNumbers} was promised on ${promisedDateStr} but is still pending. Please verify and confirm when this will be credited today.`;
      }
    } else if (isPromiseToday) {
      if (tone === 'friendly') {
        message = `Hi ${customer.name}, just a gentle note from ${businessName} regarding the payment of ${formattedAmount} scheduled for today against invoice ${invNumbers}. Please share the payment reference once done. Thank you!`;
      } else {
        message = `Dear ${customer.name}, greeting from ${businessName}. As discussed, payment of ${formattedAmount} for invoice ${invNumbers} is due today. Kindly share the transfer confirmation once initiated.`;
      }
    } else if (isMultiple) {
      if (tone === 'friendly') {
        message = `Hi ${customer.name}, hope you are doing well. Just sharing a quick statement from ${businessName}: you have ${invoices.length} pending invoices (${invNumbers}) totaling ${formattedAmount}. Kindly arrange payment at your convenience.`;
      } else if (tone === 'final') {
        message = `Dear ${customer.name}, urgent notice from ${businessName}. You have ${invoices.length} overdue invoices (${invNumbers}) with a combined outstanding of ${formattedAmount}. Please clear this outstanding balance immediately.`;
      } else {
        message = `Dear ${customer.name}, follow-up from ${businessName}. The total pending balance for invoice(s) ${invNumbers} is ${formattedAmount}. Please review and update us on the payment schedule.`;
      }
    } else {
      // Single overdue
      const daysOverdue = singleInv ? Math.max(0, differenceInCalendarDays(today, parseISO(singleInv.dueDate))) : 0;
      if (tone === 'friendly') {
        message = `Hi ${customer.name}, gentle reminder from ${businessName} for invoice ${invNumbers} of ${formattedAmount}${daysOverdue > 0 ? ` (overdue by ${daysOverdue} days)` : ''}. Please look into this when possible. Thank you!`;
      } else if (tone === 'final') {
        message = `Dear ${customer.name}, invoice ${invNumbers} for ${formattedAmount} is significantly overdue (${daysOverdue} days). We request immediate settlement of this account.`;
      } else {
        message = `Dear ${customer.name}, reminder from ${businessName}. Invoice ${invNumbers} for ${formattedAmount} was due on ${singleInv ? formatDDMMM(singleInv.dueDate) : ''}. Please arrange the payment today.`;
      }
    }
  }

  // 2. Hindi (Devanagari)
  else if (language === 'hi') {
    if (isPromiseMissed) {
      if (tone === 'friendly') {
        message = `नमस्ते ${customer.name} जी, ${businessName} से। आपकी बात के अनुसार इनवॉइस ${invNumbers} का ${formattedAmount} भुगतान ${promisedDateStr} तक होना था, जो अभी तक प्राप्त नहीं हुआ है। कृपया स्थिति देखकर सूचित करें। धन्यवाद।`;
      } else if (tone === 'final') {
        message = `आदरणीय ${customer.name} जी, ${businessName} से जरूरी सूचना। इनवॉइस ${invNumbers} का ${formattedAmount} बकाया ${promisedDateStr} के वादे के बाद भी लंबित है। कृपया आज ही भुगतान करें ताकि आगे के आर्डर में रुकावट न हो।`;
      } else {
        message = `आदरणीय ${customer.name} जी, ${businessName} से तकाजा। इनवॉइस ${invNumbers} का ${formattedAmount} भुगतान ${promisedDateStr} को तय था पर अभी तक नहीं आया। कृपया आज ट्रांसफर कराकर कन्फर्म करें।`;
      }
    } else if (isPromiseToday) {
      message = `नमस्ते ${customer.name} जी, ${businessName} से याद दिलाना चाहते हैं कि इनवॉइस ${invNumbers} का ${formattedAmount} का भुगतान आज होना तय था। भुगतान के बाद संदर्भ नंबर अवश्य साझा करें। धन्यवाद।`;
    } else if (isMultiple) {
      message = `नमस्ते ${customer.name} जी, ${businessName} की तरफ से। आपके ${invoices.length} इनवॉइस (${invNumbers}) का कुल ${formattedAmount} बकाया है। कृपया शीघ्र भुगतान कराने का कष्ट करें।`;
    } else {
      message = `नमस्ते ${customer.name} जी, ${businessName} से। इनवॉइस ${invNumbers} का ${formattedAmount} भुगतान बकाया है। कृपया जांच कर जल्द से जल्द ट्रांसफर करने की कृपा करें।`;
    }
  }

  // 3. Hinglish
  else {
    if (isPromiseMissed) {
      if (tone === 'friendly') {
        message = `Namaste ${customer.name} ji, ${businessName} se. Aapne invoice ${invNumbers} ka ${formattedAmount} payment ${promisedDateStr} ko karne ka bola tha, par abhi tak nahi aaya. Please check karke update kar dijiye. Thank you!`;
      } else if (tone === 'final') {
        message = `Dear ${customer.name} ji, ${businessName} se urgent notice. Invoice ${invNumbers} ka ${formattedAmount} payment ${promisedDateStr} ki committed date ke baad bhi pending hai. Please aaj clear karein taaki dispatch mein koi rukawat na aaye.`;
      } else {
        message = `Dear ${customer.name} ji, ${businessName} se reminder. Invoice ${invNumbers} ka ${formattedAmount} ${promisedDateStr} ko aane wala tha, jo abhi tak nahi mila. Kripya aaj payment release karke confirmation bhej dijiye.`;
      }
    } else if (isPromiseToday) {
      message = `Namaste ${customer.name} ji, ${businessName} se. Invoice ${invNumbers} ka ${formattedAmount} payment aaj expected tha. Payment ho jaye toh please UTR/screenshot bhej dijiyega.`;
    } else if (isMultiple) {
      message = `Namaste ${customer.name} ji, ${businessName} se reminder. Aapke total ${invoices.length} invoices (${invNumbers}) ka kul ${formattedAmount} balance pending hai. Please review karke payment release karwaiye.`;
    } else {
      message = `Namaste ${customer.name} ji, ${businessName} se gentle reminder. Invoice ${invNumbers} ka ${formattedAmount} payment pending hai. Kripya check karke jald se jald clear kar dijiye. Thank you!`;
    }
  }

  // Append Bank / UPI details if provided
  if (paymentDetails && paymentDetails.trim()) {
    const label =
      language === 'hi'
        ? 'भुगतान विवरण (UPI / बैंक):'
        : language === 'hinglish'
        ? 'Payment Details (UPI / Bank):'
        : 'Payment Details (UPI / Bank):';
    message += `\n\n${label}\n${paymentDetails.trim()}`;
  }

  // Clean phone number for WhatsApp
  let cleanPhone = customer.phone ? customer.phone.replace(/[^0-9]/g, '') : '';
  if (cleanPhone.length === 10) {
    cleanPhone = `91${cleanPhone}`;
  }
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

  return { text: message, whatsappUrl };
}
