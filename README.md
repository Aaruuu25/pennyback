# CollectIQ (कलेक्ट-आईक्यू)
> Receivables follow-up tool designed for small Indian B2B distributors in electrical, hardware, building material, and packaging trades.

CollectIQ tells a distributor, at a glance, **who owes them money, who promised to pay and didn't, and exactly who to follow up with today**, without digging through spreadsheets, Tally ledgers, and fragmented WhatsApp chats.

---

## ⚡ Quick Start

```bash
# Navigate to the project directory
cd C:\Users\aryan\.gemini\antigravity\scratch\collectiq

# Install dependencies (if not already installed)
npm install

# Start the development server
npm run dev

# Run business logic unit tests
npm test

# Build production bundle
npm run build
```
Once started, open `http://localhost:5173/` in your browser.

---

## 🎯 Target User & Design Principle

- **Who uses it:** Owner or accounts staff of a small Indian distributor (10 to 100 repeat business credit buyers).
- **Current workflow:** Excel sheets, Tally printouts, WhatsApp messages, and personal memory.
- **Context:** Checked on a mobile phone between inventory checks and phone calls, often on patchy 4G. Has 2 minutes, not 20.
- **Core Design Rule:** *If the owner needs training, the design has failed.*
- **Human-in-the-Loop:** CollectIQ organizes facts and suggests polite actions. The human decides and sends.

---

## 🧮 Priority Scoring Logic (100% Transparent & Rule-Based)

CollectIQ avoids black-box scoring. Every unpaid invoice is evaluated by a pure, unit-tested function with named constants. Every card displays its exact plain-language reason.

### Scoring Formula:
| Factor | Score Added | Description |
| :--- | :--- | :--- |
| **Missed Promise** | **+100 base** + **1 pt / day** | For every day elapsed past the committed promise date. |
| **Promise Due Today** | **+70 pts** | Customer committed to settle today. Prioritized for verification. |
| **Overdue Balance** | **+30 base** + **0.5 pts / day** | Overdue contribution capped at 30 days (maximum +15 pts). |
| **Repeat Broken Promises**| **+5 pts / occurrence** | Tracks historical broken promises on record for that customer. |
| **Exposure Amount** | **+1 pt per ₹10,000** | Higher balance invoices receive proportional priority. |

### Exclusions from Today's Queue:
1. **Snoozed Invoices:** Excluded until the selected snooze window (1, 3, or 7 days) expires.
2. **Future Payment Promises:** If an active promise is dated in the future, the invoice is temporarily excluded from today's urgent queue.
3. **Fully Paid:** Excluded permanently from follow-up queue.

---

## 🛡️ Customer Payment Reliability Rules

Every customer has a transparent, rule-based reliability badge with an explanation on hover/tap:
- 🟢 **Reliable:** Zero missed promises in the past 90 days and no invoices overdue past 60 days. Settles within trade terms.
- 🟡 **Watch:** 1–2 missed promises in past 90 days, or oldest invoice overdue by 31–60 days. Requires prompt attention.
- 🔴 **Risky:** 3+ missed promises on record or oldest invoice is severely overdue (>60 days). High default risk; halt credit expansion.

---

## 💬 Polite Reminder Drafts

- **No auto-sending:** Generates clean, polite text with one-tap **Copy** and **Open in WhatsApp** (`wa.me` prefilled link). The human reviews and taps Send.
- **Tones:**
  - *Friendly:* Gentle reminder for regular buyers and early notices.
  - *Firm but polite:* Standard follow-up referencing exact invoice numbers, amounts, and dates.
  - *Final notice:* Strict advisory regarding overdue balance to avoid supply pause.
- **Languages:**
  - **Hinglish:** Natural conversational phrasing for Indian trade markets (*"Namaste Sharma ji, Radha Krishna Trading se..."*).
  - **हिंदी (Devanagari):** Formal Hindi business phrasing (*"नमस्ते Sharma Electricals जी, इनवॉइस..."*).
  - **English:** Professional standard B2B reminder.
- **Custom Templates:** Users can modify the message and save it as their customized template for future reminders.

---

## 📊 Core Screens & Information Architecture

1. **Today (Home):**
   - Top 4 metrics: Total outstanding, Overdue amount, Due in next 7 days, Promises due today.
   - Ranked **Today's follow-ups** queue with instant actions: Draft reminder, Record promise, Mark paid, Snooze, Add note.
   - Collapsible **Coming up this week** section.
   - **Done today** progress bar (`Done today: 3 of 8`).
2. **Invoices:**
   - Searchable, sortable, and filterable table (card list on mobile).
   - Filter tabs: Unpaid, Overdue, Missed promises, Due this week, Paid, All; filter by customer.
   - Add/edit invoice, mark full or partial payment, delete with undo toast.
   - CSV export and CSV import with column mapping and row error validation.
3. **Customers:**
   - Directory with open balance, overdue amount, reliability level, and last activity date.
   - Customer detail view with all invoices, full promise history, and consolidated overdue reminder draft.
4. **Reports:**
   - Visual Ageing Buckets chart and table: *Not due, 1–30d, 31–60d, 61–90d, 90+ days*.
   - Top 5 customers by overdue amount.
   - Collections realized this month vs overdue incurred.
   - Promise Honour Rate (% kept).
   - Full CSV export of all reports.
5. **Settings:**
   - Trading firm name, payment terms (e.g. 30 days), default reminder tone & language.
   - Light / Dark / System theme preference.
   - "Reset demo data", "Load sample data", "Export all my data (JSON)", and "Delete all data".

---

## 🚫 What is DELIBERATELY NOT Included

CollectIQ is designed to be lean, fast, and fail-proof for distributors. It intentionally does **NOT** include:
1. **Bookkeeping / General Ledger:** Not a replacement for Tally, Busy, or Zoho Books.
2. **GST Filing / E-Way Bills:** No tax portal integrations or filing features.
3. **Automated WhatsApp / SMS Bots:** No automated mass messages or spamming that could get the distributor's phone number blocked.
4. **Payment Gateways / Bank Direct Debits:** No banking credentials or UPI collection links that create legal or compliance overhead.
5. **Black-box AI credit scoring:** No neural networks deciding financial risk; all rules are simple, explainable, and transparent.

---

## ⌨️ Desktop Keyboard Shortcuts

- `/` — Focus global search bar from anywhere.
- `n` — Open New Invoice modal.
- `r` — Draft reminder for currently focused card on Today screen.
- `?` — View keyboard shortcuts help dialog.
- `Esc` — Close any active modal or menu.

---

## 📱 Mobile-First Accessibility & Performance

- **Responsive Viewports:** Optimized for 360px (mobile), 768px (tablet), and 1280px+ (desktop).
- **Tap Targets:** Minimum 44×44px interactive areas for mobile ease.
- **Numbers:** Formatted in Indian Rupee format (`₹4,82,000`) with tabular figures (`tabular-nums`) for clean column alignment.
- **Offline Support:** Persists data via resilient local browser storage with error fallbacks.
- **Contrast:** Adheres to WCAG AA (4.5:1 minimum contrast) across both light and dark themes.
