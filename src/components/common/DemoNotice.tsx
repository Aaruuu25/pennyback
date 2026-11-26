import React from 'react';
import { useStore } from '../../store/useStore';
import { Info, X } from 'lucide-react';

export const DemoNotice: React.FC = () => {
  const demoNoticeDismissed = useStore((s) => s.demoNoticeDismissed);
  const dismissDemoNotice = useStore((s) => s.dismissDemoNotice);
  const settings = useStore((s) => s.settings);
  const customers = useStore((s) => s.customers);

  const hasDemoData = customers.some((c) => c.id.startsWith('cust-'));
  if (demoNoticeDismissed || !hasDemoData) return null;

  return (
    <aside
      aria-label="Demo data notification"
      className="bg-info-soft border-b border-info/30 text-info-text text-xs px-4 py-2 flex items-center justify-between"
    >
      <div className="flex items-center gap-2">
        <Info className="w-3.5 h-3.5 flex-shrink-0 text-info-text" />
        <span className="font-medium text-text-primary">
          Demo data active ({settings.businessName} — 20 customers, 50 invoices). All data is saved offline in your browser.
        </span>
      </div>
      <button
        type="button"
        onClick={dismissDemoNotice}
        className="text-text-secondary hover:text-text-primary p-1 rounded transition-colors focus-ring"
        title="Dismiss demo notice"
        aria-label="Dismiss demo notice"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </aside>
  );
};
