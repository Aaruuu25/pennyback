import { format, subDays, addDays } from 'date-fns';
import { Customer, Invoice, PromiseRecord, Activity, Settings } from '../types';

export function generateSeedData(referenceDate: Date = new Date()): {
  customers: Customer[];
  invoices: Invoice[];
  promises: PromiseRecord[];
  activities: Activity[];
  settings: Settings;
} {
  const dAgo = (n: number) => format(subDays(referenceDate, n), 'yyyy-MM-dd');
  const dAhead = (n: number) => format(addDays(referenceDate, n), 'yyyy-MM-dd');

  const customers: Customer[] = [
    {
      id: 'cust-1',
      name: 'Sharma Electricals & Cables',
      phone: '9021078646',
      city: 'Jaipur',
      notes: 'Old distributor of Havells wires, delayed payment habit since Diwali',
      createdAt: dAgo(180),
    },
    {
      id: 'cust-2',
      name: 'Gupta Hardware Mart',
      phone: '9021078646',
      city: 'Delhi',
      notes: 'Buys brass fittings and fasteners on 30-day terms',
      createdAt: dAgo(150),
    },
    {
      id: 'cust-3',
      name: 'Mahalaxmi Building Supplies',
      phone: '9021078646',
      city: 'Bengaluru',
      notes: 'Subcontracts for tier-2 builders, repeated promise breaks',
      createdAt: dAgo(210),
    },
    {
      id: 'cust-4',
      name: 'Venkateshwara Switchgear',
      phone: '9021078646',
      city: 'Hyderabad',
      notes: 'Panel builder; reliable payer usually within 40 days',
      createdAt: dAgo(120),
    },
    {
      id: 'cust-5',
      name: 'Shree Balaji Plywood & Laminates',
      phone: '9021078646',
      city: 'Indore',
      notes: 'Good volume buyer; requires gentle reminders on day 25',
      createdAt: dAgo(90),
    },
    {
      id: 'cust-6',
      name: 'Patel Sanitaryware & Pipes',
      phone: '9021078646',
      city: 'Ahmedabad',
      notes: 'High credit exposure, 3 missed commitments in last 2 months',
      createdAt: dAgo(160),
    },
    {
      id: 'cust-7',
      name: 'Modern Packaging Corp',
      phone: '9021078646',
      city: 'Mumbai',
      notes: 'Corrugated box buyer, pays on 15th and 30th cycle',
      createdAt: dAgo(80),
    },
    {
      id: 'cust-8',
      name: 'Kolkata Light House',
      phone: '9021078646',
      city: 'Kolkata',
      notes: 'Commercial LED projects, disputes billing weights occasionally',
      createdAt: dAgo(140),
    },
    {
      id: 'cust-9',
      name: 'National Steel & Tools',
      phone: '9021078646',
      city: 'Ludhiana',
      notes: 'Industrial tool supplier, prompt RTGS payer',
      createdAt: dAgo(190),
    },
    {
      id: 'cust-10',
      name: 'Apex Modular Kitchens',
      phone: '9021078646',
      city: 'Chennai',
      notes: 'Frequent orders; payments pending clearance from architects',
      createdAt: dAgo(110),
    },
    {
      id: 'cust-11',
      name: 'Surya Electrical Works',
      phone: '9021078646',
      city: 'Raipur',
      notes: 'Govt contractor; payment delayed due to departmental clearance',
      createdAt: dAgo(240),
    },
    {
      id: 'cust-12',
      name: 'Bajrang Hardware & Tools',
      phone: '9021078646',
      city: 'Kanpur',
      notes: 'Repeat buyer, always clears dues when owner calls',
      createdAt: dAgo(75),
    },
    {
      id: 'cust-13',
      name: 'Pooja Plastics & Polymers',
      phone: '9021078646',
      city: 'Surat',
      notes: 'Extrusion materials, steady orders with 21-day credit',
      createdAt: dAgo(130),
    },
    {
      id: 'cust-14',
      name: 'Mehta Ceramic Studio',
      phone: '9021078646',
      city: 'Pune',
      notes: 'Luxury vitrified tiles, pending showroom project clearance',
      createdAt: dAgo(60),
    },
    {
      id: 'cust-15',
      name: 'Shree Krishna Cement Agency',
      phone: '9021078646',
      city: 'Vijayawada',
      notes: 'Bulk cement dealer; very strict on cash discount terms',
      createdAt: dAgo(175),
    },
    {
      id: 'cust-16',
      name: 'Choudhary Paints & Hardware',
      phone: '9021078646',
      city: 'Jodhpur',
      notes: 'High seasonal demand; multiple missed commitments',
      createdAt: dAgo(165),
    },
    {
      id: 'cust-17',
      name: 'Bhatia Glass House',
      phone: '9021078646',
      city: 'Faridabad',
      notes: 'Architectural glass, requires follow-up on delivery confirmation',
      createdAt: dAgo(105),
    },
    {
      id: 'cust-18',
      name: 'Kerala Electrical Emporium',
      phone: '9021078646',
      city: 'Kochi',
      notes: 'Prompt NEFT payer, zero defaults in 2 years',
      createdAt: dAgo(300),
    },
    {
      id: 'cust-19',
      name: 'Aggarwal Corrugators',
      phone: '9021078646',
      city: 'Amritsar',
      notes: 'Packaging boxes, pays strictly at 30 days',
      createdAt: dAgo(95),
    },
    {
      id: 'cust-20',
      name: 'Navkar Enterprise & Automation',
      phone: '9021078646',
      city: 'Navi Mumbai',
      notes: 'Industrial switchgear; currently renegotiating credit limit',
      createdAt: dAgo(115),
    },
  ];

  // Invoices: realistic spread (~50 invoices)
  // Some paid, several overdue by varying days, some with kept/missed/upcoming promises
  const invoices: Invoice[] = [
    // Sharma Electricals (cust-1) - Overdue + missed promise
    {
      id: 'inv-101',
      number: 'INV-2026-081',
      customerId: 'cust-1',
      amount: 85000,
      amountPaid: 0,
      invoiceDate: dAgo(45),
      dueDate: dAgo(15), // 15 days overdue
    },
    {
      id: 'inv-102',
      number: 'INV-2026-094',
      customerId: 'cust-1',
      amount: 42000,
      amountPaid: 0,
      invoiceDate: dAgo(32),
      dueDate: dAgo(2), // 2 days overdue
    },
    {
      id: 'inv-103',
      number: 'INV-2026-040',
      customerId: 'cust-1',
      amount: 65000,
      amountPaid: 65000,
      invoiceDate: dAgo(90),
      dueDate: dAgo(60),
    },

    // Gupta Hardware (cust-2) - Overdue, promise due today!
    {
      id: 'inv-104',
      number: 'INV-2026-089',
      customerId: 'cust-2',
      amount: 76000,
      amountPaid: 0,
      invoiceDate: dAgo(35),
      dueDate: dAgo(5),
    },
    {
      id: 'inv-105',
      number: 'INV-2026-102',
      customerId: 'cust-2',
      amount: 34500,
      amountPaid: 0,
      invoiceDate: dAgo(12),
      dueDate: dAhead(18), // not due
    },

    // Mahalaxmi Building Supplies (cust-3) - Risky, 3 missed promises, severely overdue!
    {
      id: 'inv-106',
      number: 'INV-2026-052',
      customerId: 'cust-3',
      amount: 145000,
      amountPaid: 25000,
      invoiceDate: dAgo(75),
      dueDate: dAgo(45), // 45 days overdue
    },
    {
      id: 'inv-107',
      number: 'INV-2026-070',
      customerId: 'cust-3',
      amount: 98000,
      amountPaid: 0,
      invoiceDate: dAgo(55),
      dueDate: dAgo(25), // 25 days overdue
    },
    {
      id: 'inv-108',
      number: 'INV-2026-098',
      customerId: 'cust-3',
      amount: 52000,
      amountPaid: 0,
      invoiceDate: dAgo(20),
      dueDate: dAgo(1),
    },

    // Venkateshwara Switchgear (cust-4) - Reliable, due soon
    {
      id: 'inv-109',
      number: 'INV-2026-105',
      customerId: 'cust-4',
      amount: 112000,
      amountPaid: 0,
      invoiceDate: dAgo(25),
      dueDate: dAhead(5), // Due in 5 days
    },
    {
      id: 'inv-110',
      number: 'INV-2026-061',
      customerId: 'cust-4',
      amount: 88000,
      amountPaid: 88000,
      invoiceDate: dAgo(70),
      dueDate: dAgo(40),
    },

    // Shree Balaji Plywood (cust-5) - Snoozed invoice
    {
      id: 'inv-111',
      number: 'INV-2026-088',
      customerId: 'cust-5',
      amount: 58000,
      amountPaid: 0,
      invoiceDate: dAgo(33),
      dueDate: dAgo(3),
      snoozedUntil: dAhead(3), // Snoozed for 3 days
    },
    {
      id: 'inv-112',
      number: 'INV-2026-099',
      customerId: 'cust-5',
      amount: 39000,
      amountPaid: 0,
      invoiceDate: dAgo(15),
      dueDate: dAhead(15),
    },

    // Patel Sanitaryware (cust-6) - Risky, repeat missed promises
    {
      id: 'inv-113',
      number: 'INV-2026-049',
      customerId: 'cust-6',
      amount: 180000,
      amountPaid: 50000,
      invoiceDate: dAgo(95),
      dueDate: dAgo(65), // 65 days overdue (>60 days!)
    },
    {
      id: 'inv-114',
      number: 'INV-2026-077',
      customerId: 'cust-6',
      amount: 92000,
      amountPaid: 0,
      invoiceDate: dAgo(48),
      dueDate: dAgo(18),
    },
    {
      id: 'inv-115',
      number: 'INV-2026-101',
      customerId: 'cust-6',
      amount: 67000,
      amountPaid: 0,
      invoiceDate: dAgo(18),
      dueDate: dAhead(12),
    },

    // Modern Packaging Corp (cust-7) - Kept promise, recent invoice
    {
      id: 'inv-116',
      number: 'INV-2026-091',
      customerId: 'cust-7',
      amount: 72000,
      amountPaid: 72000,
      invoiceDate: dAgo(40),
      dueDate: dAgo(10),
    },
    {
      id: 'inv-117',
      number: 'INV-2026-106',
      customerId: 'cust-7',
      amount: 64000,
      amountPaid: 0,
      invoiceDate: dAgo(10),
      dueDate: dAhead(20),
    },

    // Kolkata Light House (cust-8) - Missed promise 3 days ago
    {
      id: 'inv-118',
      number: 'INV-2026-083',
      customerId: 'cust-8',
      amount: 128000,
      amountPaid: 0,
      invoiceDate: dAgo(42),
      dueDate: dAgo(12),
    },
    {
      id: 'inv-119',
      number: 'INV-2026-097',
      customerId: 'cust-8',
      amount: 45000,
      amountPaid: 0,
      invoiceDate: dAgo(22),
      dueDate: dAhead(8),
    },

    // National Steel & Tools (cust-9) - Due today
    {
      id: 'inv-120',
      number: 'INV-2026-100',
      customerId: 'cust-9',
      amount: 54000,
      amountPaid: 0,
      invoiceDate: dAgo(30),
      dueDate: dAgo(0), // Due today!
    },

    // Apex Modular Kitchens (cust-10) - Overdue 8 days
    {
      id: 'inv-121',
      number: 'INV-2026-087',
      customerId: 'cust-10',
      amount: 96000,
      amountPaid: 20000,
      invoiceDate: dAgo(38),
      dueDate: dAgo(8),
    },

    // Surya Electrical Works (cust-11) - Heavy overdue 50 days
    {
      id: 'inv-122',
      number: 'INV-2026-065',
      customerId: 'cust-11',
      amount: 215000,
      amountPaid: 0,
      invoiceDate: dAgo(80),
      dueDate: dAgo(50),
    },
    {
      id: 'inv-123',
      number: 'INV-2026-092',
      customerId: 'cust-11',
      amount: 68000,
      amountPaid: 0,
      invoiceDate: dAgo(33),
      dueDate: dAgo(3),
    },

    // Bajrang Hardware (cust-12) - Upcoming promise (future, excluded from Today queue)
    {
      id: 'inv-124',
      number: 'INV-2026-084',
      customerId: 'cust-12',
      amount: 38000,
      amountPaid: 0,
      invoiceDate: dAgo(36),
      dueDate: dAgo(6),
    },

    // Pooja Plastics (cust-13) - Partially paid, overdue 10 days
    {
      id: 'inv-125',
      number: 'INV-2026-085',
      customerId: 'cust-13',
      amount: 82000,
      amountPaid: 30000,
      invoiceDate: dAgo(40),
      dueDate: dAgo(10),
    },

    // Mehta Ceramic Studio (cust-14) - Due tomorrow (due_soon)
    {
      id: 'inv-126',
      number: 'INV-2026-104',
      customerId: 'cust-14',
      amount: 63000,
      amountPaid: 0,
      invoiceDate: dAgo(29),
      dueDate: dAhead(1), // Tomorrow
    },

    // Shree Krishna Cement (cust-15) - Overdue 22 days
    {
      id: 'inv-127',
      number: 'INV-2026-079',
      customerId: 'cust-15',
      amount: 195000,
      amountPaid: 0,
      invoiceDate: dAgo(52),
      dueDate: dAgo(22),
    },

    // Choudhary Paints (cust-16) - Risky, repeated broken promises
    {
      id: 'inv-128',
      number: 'INV-2026-058',
      customerId: 'cust-16',
      amount: 110000,
      amountPaid: 0,
      invoiceDate: dAgo(72),
      dueDate: dAgo(42),
    },
    {
      id: 'inv-129',
      number: 'INV-2026-082',
      customerId: 'cust-16',
      amount: 55000,
      amountPaid: 0,
      invoiceDate: dAgo(44),
      dueDate: dAgo(14),
    },

    // Bhatia Glass (cust-17) - Overdue 16 days
    {
      id: 'inv-130',
      number: 'INV-2026-080',
      customerId: 'cust-17',
      amount: 47000,
      amountPaid: 0,
      invoiceDate: dAgo(46),
      dueDate: dAgo(16),
    },

    // Kerala Electrical (cust-18) - Fully paid, excellent record
    {
      id: 'inv-131',
      number: 'INV-2026-068',
      customerId: 'cust-18',
      amount: 94000,
      amountPaid: 94000,
      invoiceDate: dAgo(65),
      dueDate: dAgo(35),
    },
    {
      id: 'inv-132',
      number: 'INV-2026-107',
      customerId: 'cust-18',
      amount: 88000,
      amountPaid: 0,
      invoiceDate: dAgo(5),
      dueDate: dAhead(25),
    },

    // Aggarwal Corrugators (cust-19) - Due in 3 days
    {
      id: 'inv-133',
      number: 'INV-2026-103',
      customerId: 'cust-19',
      amount: 51000,
      amountPaid: 0,
      invoiceDate: dAgo(27),
      dueDate: dAhead(3),
    },

    // Navkar Enterprise (cust-20) - Overdue 28 days
    {
      id: 'inv-134',
      number: 'INV-2026-075',
      customerId: 'cust-20',
      amount: 135000,
      amountPaid: 0,
      invoiceDate: dAgo(58),
      dueDate: dAgo(28),
    },

    // Additional invoices spread across customers for depth (~50 invoices total)
    { id: 'inv-135', number: 'INV-2026-035', customerId: 'cust-1', amount: 55000, amountPaid: 55000, invoiceDate: dAgo(110), dueDate: dAgo(80) },
    { id: 'inv-136', number: 'INV-2026-048', customerId: 'cust-2', amount: 48000, amountPaid: 48000, invoiceDate: dAgo(98), dueDate: dAgo(68) },
    { id: 'inv-137', number: 'INV-2026-062', customerId: 'cust-3', amount: 37000, amountPaid: 37000, invoiceDate: dAgo(85), dueDate: dAgo(55) },
    { id: 'inv-138', number: 'INV-2026-071', customerId: 'cust-4', amount: 62000, amountPaid: 62000, invoiceDate: dAgo(75), dueDate: dAgo(45) },
    { id: 'inv-139', number: 'INV-2026-074', customerId: 'cust-5', amount: 43000, amountPaid: 43000, invoiceDate: dAgo(68), dueDate: dAgo(38) },
    { id: 'inv-140', number: 'INV-2026-039', customerId: 'cust-6', amount: 80000, amountPaid: 80000, invoiceDate: dAgo(105), dueDate: dAgo(75) },
    { id: 'inv-141', number: 'INV-2026-067', customerId: 'cust-7', amount: 53000, amountPaid: 53000, invoiceDate: dAgo(70), dueDate: dAgo(40) },
    { id: 'inv-142', number: 'INV-2026-055', customerId: 'cust-8', amount: 61000, amountPaid: 61000, invoiceDate: dAgo(88), dueDate: dAgo(58) },
    { id: 'inv-143', number: 'INV-2026-086', customerId: 'cust-9', amount: 77000, amountPaid: 77000, invoiceDate: dAgo(50), dueDate: dAgo(20) },
    { id: 'inv-144', number: 'INV-2026-050', customerId: 'cust-10', amount: 69000, amountPaid: 69000, invoiceDate: dAgo(92), dueDate: dAgo(62) },
    { id: 'inv-145', number: 'INV-2026-045', customerId: 'cust-11', amount: 120000, amountPaid: 120000, invoiceDate: dAgo(100), dueDate: dAgo(70) },
    { id: 'inv-146', number: 'INV-2026-060', customerId: 'cust-12', amount: 35000, amountPaid: 35000, invoiceDate: dAgo(82), dueDate: dAgo(52) },
    { id: 'inv-147', number: 'INV-2026-072', customerId: 'cust-13', amount: 49000, amountPaid: 49000, invoiceDate: dAgo(66), dueDate: dAgo(36) },
    { id: 'inv-148', number: 'INV-2026-064', customerId: 'cust-14', amount: 58000, amountPaid: 58000, invoiceDate: dAgo(77), dueDate: dAgo(47) },
    { id: 'inv-149', number: 'INV-2026-057', customerId: 'cust-15', amount: 140000, amountPaid: 140000, invoiceDate: dAgo(86), dueDate: dAgo(56) },
    { id: 'inv-150', number: 'INV-2026-030', customerId: 'cust-16', amount: 75000, amountPaid: 75000, invoiceDate: dAgo(120), dueDate: dAgo(90) },
  ];

  // Promises: rich history with 3 customers having repeated missed promises
  const promises: PromiseRecord[] = [
    // Sharma Electricals (cust-1) - Missed promise 2 days ago
    {
      id: 'prom-1',
      customerId: 'cust-1',
      invoiceIds: ['inv-101'],
      amount: 85000,
      promisedDate: dAgo(2), // Missed 2 days ago!
      outcome: 'missed',
      note: 'Proprietor promised RTGS by 4 PM; no payment received',
      createdAt: dAgo(6),
    },
    {
      id: 'prom-2',
      customerId: 'cust-1',
      invoiceIds: ['inv-101'],
      amount: 40000,
      promisedDate: dAgo(10),
      outcome: 'missed',
      note: 'Stated cheque was prepared; cheque bounced',
      createdAt: dAgo(15),
    },

    // Gupta Hardware (cust-2) - Promise due TODAY!
    {
      id: 'prom-3',
      customerId: 'cust-2',
      invoiceIds: ['inv-104'],
      amount: 76000,
      promisedDate: dAgo(0), // Promised for TODAY!
      outcome: 'pending',
      note: 'Promised to clear via IMPS by 2 PM after bank visit',
      createdAt: dAgo(3),
    },
    {
      id: 'prom-4',
      customerId: 'cust-2',
      invoiceIds: ['inv-136'],
      amount: 48000,
      promisedDate: dAgo(68),
      outcome: 'kept',
      note: 'Payment received on promised date',
      createdAt: dAgo(72),
    },

    // Mahalaxmi Building Supplies (cust-3) - 3 missed promises!
    {
      id: 'prom-5',
      customerId: 'cust-3',
      invoiceIds: ['inv-106'],
      amount: 120000,
      promisedDate: dAgo(5),
      outcome: 'missed',
      note: 'Promised full balance via builder disbursement; defaulted',
      createdAt: dAgo(12),
    },
    {
      id: 'prom-6',
      customerId: 'cust-3',
      invoiceIds: ['inv-106'],
      amount: 50000,
      promisedDate: dAgo(20),
      outcome: 'missed',
      note: 'Promised part payment; missed',
      createdAt: dAgo(28),
    },
    {
      id: 'prom-7',
      customerId: 'cust-3',
      invoiceIds: ['inv-107'],
      amount: 98000,
      promisedDate: dAgo(15),
      outcome: 'missed',
      note: 'Committed to RTGS; telephone went unanswered',
      createdAt: dAgo(22),
    },

    // Patel Sanitaryware (cust-6) - 3 missed promises!
    {
      id: 'prom-8',
      customerId: 'cust-6',
      invoiceIds: ['inv-113'],
      amount: 130000,
      promisedDate: dAgo(4),
      outcome: 'missed',
      note: 'Promised post Diwali sales realization',
      createdAt: dAgo(14),
    },
    {
      id: 'prom-9',
      customerId: 'cust-6',
      invoiceIds: ['inv-113'],
      amount: 60000,
      promisedDate: dAgo(30),
      outcome: 'missed',
      note: 'Committed to transfer after goods verification',
      createdAt: dAgo(38),
    },
    {
      id: 'prom-10',
      customerId: 'cust-6',
      invoiceIds: ['inv-114'],
      amount: 92000,
      promisedDate: dAgo(10),
      outcome: 'missed',
      note: 'Promised via accountant; not transferred',
      createdAt: dAgo(18),
    },

    // Choudhary Paints (cust-16) - 3 missed promises!
    {
      id: 'prom-11',
      customerId: 'cust-16',
      invoiceIds: ['inv-128'],
      amount: 110000,
      promisedDate: dAgo(7),
      outcome: 'missed',
      note: 'Promised on Saturday morning; skipped',
      createdAt: dAgo(15),
    },
    {
      id: 'prom-12',
      customerId: 'cust-16',
      invoiceIds: ['inv-128'],
      amount: 50000,
      promisedDate: dAgo(25),
      outcome: 'missed',
      note: 'Said cash collection from retail clients was pending',
      createdAt: dAgo(32),
    },
    {
      id: 'prom-13',
      customerId: 'cust-16',
      invoiceIds: ['inv-129'],
      amount: 55000,
      promisedDate: dAgo(12),
      outcome: 'missed',
      note: 'Promised cheque deposit; cheque not received',
      createdAt: dAgo(20),
    },

    // Kolkata Light House (cust-8) - Missed promise 3 days ago
    {
      id: 'prom-14',
      customerId: 'cust-8',
      invoiceIds: ['inv-118'],
      amount: 128000,
      promisedDate: dAgo(3),
      outcome: 'missed',
      note: 'Promised to clear once hotel project payment arrived',
      createdAt: dAgo(9),
    },

    // Modern Packaging (cust-7) - Kept promise
    {
      id: 'prom-15',
      customerId: 'cust-7',
      invoiceIds: ['inv-116'],
      amount: 72000,
      promisedDate: dAgo(10),
      outcome: 'kept',
      note: 'NEFT received on promised date',
      createdAt: dAgo(15),
    },

    // Bajrang Hardware (cust-12) - Upcoming promise in 4 days
    {
      id: 'prom-16',
      customerId: 'cust-12',
      invoiceIds: ['inv-124'],
      amount: 38000,
      promisedDate: dAhead(4),
      outcome: 'pending',
      note: 'Accountant confirmed payment cycle on Friday',
      createdAt: dAgo(1),
    },
  ];

  // Activities
  const activities: Activity[] = [
    {
      id: 'act-1',
      customerId: 'cust-1',
      invoiceId: 'inv-101',
      type: 'promise',
      text: `Customer committed to pay ${format(subDays(referenceDate, 2), 'dd MMM')} via RTGS.`,
      createdAt: dAgo(6),
    },
    {
      id: 'act-2',
      customerId: 'cust-1',
      invoiceId: 'inv-101',
      type: 'reminder',
      text: 'Sent firm WhatsApp reminder regarding overdue balance of ₹85,000.',
      createdAt: dAgo(1),
    },
    {
      id: 'act-3',
      customerId: 'cust-2',
      invoiceId: 'inv-104',
      type: 'promise',
      text: `Mr. Gupta committed to settle ₹76,000 today (${format(referenceDate, 'dd MMM')}) by 2 PM.`,
      createdAt: dAgo(3),
    },
    {
      id: 'act-4',
      customerId: 'cust-3',
      invoiceId: 'inv-106',
      type: 'note',
      text: 'Site supervisor informed that builder funds were delayed. Owner unreachable on mobile.',
      createdAt: dAgo(5),
    },
    {
      id: 'act-5',
      customerId: 'cust-6',
      invoiceId: 'inv-113',
      type: 'reminder',
      text: 'Sent final notice draft regarding ₹1,30,000 balance overdue by 65 days.',
      createdAt: dAgo(2),
    },
    {
      id: 'act-6',
      customerId: 'cust-7',
      invoiceId: 'inv-116',
      type: 'payment',
      text: 'Received full settlement of ₹72,000 via NEFT UTR #HDFC092182.',
      createdAt: dAgo(10),
    },
  ];

  const settings: Settings = {
    businessName: 'Radha Krishna Trading Co.',
    tone: 'firm',
    language: 'hinglish',
    theme: 'system',
    paymentTermsDays: 30,
    paymentDetails: 'UPI: radhakrishna@okicici\nHDFC Bank A/c: 50200012345678 | IFSC: HDFC0001234',
  };

  return { customers, invoices, promises, activities, settings };
}
