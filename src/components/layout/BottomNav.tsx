import React from 'react';
import { NavLink } from 'react-router-dom';
import { CheckCircle2, FileText, Users, BarChart3, Settings as SettingsIcon } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { getUiLabels } from '../../lib/i18n';

export const BottomNav: React.FC = () => {
  const uiLanguage = useStore((s) => s.settings.uiLanguage);
  const t = getUiLabels(uiLanguage);

  const navItems = [
    { to: '/today', label: t.navToday, icon: CheckCircle2 },
    { to: '/invoices', label: t.navInvoices, icon: FileText },
    { to: '/customers', label: t.navCustomers, icon: Users },
    { to: '/reports', label: t.navReports, icon: BarChart3 },
    { to: '/settings', label: t.navSettings, icon: SettingsIcon },
  ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border flex items-center justify-around h-16 px-1 shadow-card"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 h-full py-1 text-xs font-medium tap-target transition-colors ${
                isActive
                  ? 'text-primary font-semibold'
                  : 'text-text-secondary hover:text-text-primary'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`p-1 rounded-full mb-0.5 transition-colors ${
                    isActive ? 'bg-primary-soft text-primary' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
};
