import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  CheckCircle2,
  FileText,
  Users,
  BarChart3,
  Settings as SettingsIcon,
  PlusCircle,
  HelpCircle,
  Sun,
  Moon,
  Store,
  Languages,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { getUiLabels } from '../../lib/i18n';

interface Props {
  onOpenNewInvoice: () => void;
  onOpenShortcuts: () => void;
}

export const Sidebar: React.FC<Props> = ({ onOpenNewInvoice, onOpenShortcuts }) => {
  const settings = useStore((s) => s.settings);
  const setTheme = useStore((s) => s.setTheme);
  const updateSettings = useStore((s) => s.updateSettings);
  const t = getUiLabels(settings.uiLanguage);

  const navItems = [
    { to: '/today', label: t.navToday, icon: CheckCircle2, badgeKey: 'today' },
    { to: '/invoices', label: t.navInvoices, icon: FileText },
    { to: '/customers', label: t.navCustomers, icon: Users },
    { to: '/reports', label: t.navReports, icon: BarChart3 },
    { to: '/settings', label: t.navSettings, icon: SettingsIcon },
  ];

  const toggleUiLanguage = () => {
    updateSettings({ uiLanguage: settings.uiLanguage === 'hi' ? 'en' : 'hi' });
  };

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <aside
      aria-label="Sidebar Navigation"
      className="hidden md:flex flex-col w-64 bg-surface border-r border-border h-screen sticky top-0 flex-shrink-0"
    >
      {/* Brand Header */}
      <div className="p-5 border-b border-border/70">
        <Link to="/" className="flex items-center gap-3 group" title="Back to PennyBack Home">
          <div className="w-10 h-10 rounded-card bg-gradient-to-br from-[#2563EB] via-[#0D9488] to-[#F59E0B] text-white flex items-center justify-center font-bold text-lg shadow-xs group-hover:scale-105 transition-transform">
            PB
          </div>
          <div>
            <h1 className="text-lg font-bold text-text-primary tracking-tight leading-tight group-hover:text-primary transition-colors">
              PennyBack
            </h1>
            <p className="text-[11px] font-medium text-text-secondary">Receivables Follow-Up</p>
          </div>
        </Link>
        <div className="mt-3.5 px-3 py-2 rounded-btn bg-surface-subtle/80 border border-border/70 text-xs text-text-secondary flex items-center gap-2">
          <Store className="w-3.5 h-3.5 text-primary flex-shrink-0" />
          <span className="font-semibold text-text-primary truncate">{settings.businessName}</span>
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="px-4 pt-4 pb-2">
        <button
          type="button"
          onClick={onOpenNewInvoice}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-text-on-primary text-sm font-semibold rounded-btn hover:bg-primary-hover active:scale-[0.98] shadow-xs transition-all focus-ring"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t.newInvoice}</span>
          <kbd className="hidden lg:inline ml-auto text-[10px] bg-text-on-primary/20 px-1.5 py-0.5 rounded font-mono font-normal">
            N
          </kbd>
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-btn text-sm font-medium transition-all focus-ring ${
                  isActive
                    ? 'bg-primary-soft text-primary font-semibold shadow-2xs border border-primary/15'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-subtle border border-transparent'
                }`
              }
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Footer Controls */}
      <div className="p-3.5 border-t border-border/70 space-y-2 text-xs text-text-secondary">
        <button
          type="button"
          onClick={toggleUiLanguage}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-btn bg-surface-subtle/70 hover:bg-primary-soft hover:text-primary border border-border/60 transition-colors focus-ring"
          title="Switch app language between English and Hindi"
        >
          <span className="flex items-center gap-1.5 font-medium">
            <Languages className="w-3.5 h-3.5 text-primary" />
            <span>App Language</span>
          </span>
          <span className="font-bold text-primary">
            {settings.uiLanguage === 'hi' ? 'हिंदी' : 'English'}
          </span>
        </button>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-1.5 p-1.5 rounded-btn hover:bg-surface-subtle hover:text-text-primary transition-colors focus-ring"
            title="Toggle light / dark theme"
            aria-label="Toggle light / dark theme"
          >
            <Sun className="w-4 h-4 dark:hidden text-attention-text" />
            <Moon className="w-4 h-4 hidden dark:inline text-primary" />
            <span className="text-xs">Theme</span>
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            className="flex items-center gap-1 p-1.5 rounded-btn hover:bg-surface-subtle hover:text-text-primary transition-colors focus-ring"
            title="View keyboard shortcuts"
            aria-label="View keyboard shortcuts"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Shortcuts (?)</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
