import React, { useRef, useEffect } from 'react';
import { Search, Plus, Sun, Moon, X } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface Props {
  onOpenNewInvoice: () => void;
}

export const Header: React.FC<Props> = ({ onOpenNewInvoice }) => {
  const searchQuery = useStore((s) => s.searchQuery);
  const setSearchQuery = useStore((s) => s.setSearchQuery);
  const setTheme = useStore((s) => s.setTheme);
  const uiLanguage = useStore((s) => s.settings.uiLanguage);
  const updateSettings = useStore((s) => s.updateSettings);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Focus search when pressing '/'
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-md border-b border-border px-4 py-2.5 flex items-center justify-between gap-3">
      {/* Mobile brand mark */}
      <div className="flex items-center gap-2 md:hidden">
        <div className="w-8 h-8 rounded-card bg-primary text-text-on-primary flex items-center justify-center font-bold text-sm shadow-xs">
          CQ
        </div>
        <span className="font-bold text-base text-text-primary">CollectIQ</span>
      </div>

      {/* Global Search Input with periwinkle focus ring */}
      <div className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search customer name, city, or bill number..."
          aria-label="Search invoices and customers"
          className="w-full pl-9 pr-12 py-2 text-sm bg-surface-subtle/80 border border-border rounded-btn text-text-primary placeholder:text-text-secondary/70 focus:outline-none focus:bg-surface focus:border-primary focus:ring-2 focus:ring-info/40 transition-all shadow-2xs"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-text-secondary hover:text-text-primary hover:bg-border/50 transition-colors"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <kbd className="hidden sm:inline absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-text-secondary bg-surface border border-border px-1.5 py-0.5 rounded font-mono">
            /
          </kbd>
        )}
      </div>

      {/* Mobile Actions */}
      <div className="flex items-center gap-1.5 md:hidden">
        <button
          type="button"
          onClick={() => updateSettings({ uiLanguage: uiLanguage === 'hi' ? 'en' : 'hi' })}
          className="px-2 py-1.5 text-[11px] font-bold text-primary bg-primary-soft rounded-btn border border-primary/20 tap-target focus-ring"
          title="Switch English / Hindi"
        >
          {uiLanguage === 'hi' ? 'EN' : 'हिं'}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 text-text-secondary hover:text-text-primary rounded-btn hover:bg-surface-subtle tap-target focus-ring"
          aria-label="Toggle theme"
        >
          <Sun className="w-4 h-4 dark:hidden text-attention-text" />
          <Moon className="w-4 h-4 hidden dark:inline text-primary" />
        </button>
        <button
          type="button"
          onClick={onOpenNewInvoice}
          className="flex items-center gap-1 bg-primary text-text-on-primary text-xs font-semibold px-3 py-1.5 rounded-btn hover:bg-primary-hover shadow-xs tap-target focus-ring"
        >
          <Plus className="w-4 h-4" />
          <span>New</span>
        </button>
      </div>
    </header>
  );
};
