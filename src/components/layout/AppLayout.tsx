import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { Header } from './Header';
import { DemoNotice } from '../common/DemoNotice';
import { Toast } from '../common/Toast';
import { KeyboardShortcutsModal } from '../common/KeyboardShortcutsModal';
import { InvoiceModal } from '../invoices/InvoiceModal';
import { useStore, applyThemeToDocument } from '../../store/useStore';

export const AppLayout: React.FC = () => {
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const settings = useStore((s) => s.settings);
  const location = useLocation();

  // Apply theme on initial mount & listen for system theme changes when set to 'system'
  useEffect(() => {
    const activeTheme = settings.theme || 'system';
    applyThemeToDocument(activeTheme);

    if (activeTheme !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => applyThemeToDocument('system');
    mq.addEventListener?.('change', handleChange);
    return () => mq.removeEventListener?.('change', handleChange);
  }, [settings.theme]);

  // Global keybindings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setIsInvoiceModalOpen(true);
      } else if (e.key === '?') {
        e.preventDefault();
        setIsShortcutsOpen(true);
      } else if (e.key === 'Escape') {
        setIsInvoiceModalOpen(false);
        setIsShortcutsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="relative min-h-screen bg-background flex flex-col selection:bg-primary-soft selection:text-primary">
      {/* Iridescent Prism Glassmorphism Backdrop Mesh */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.06] via-info/[0.04] to-attention/[0.05] dark:from-primary/[0.12] dark:via-info/[0.08] dark:to-attention/[0.07]" />
        <div
          className="absolute -top-36 -left-24 w-[34rem] h-[34rem] rounded-full blur-3xl opacity-28 dark:opacity-35 animate-aurora-a"
          style={{ background: 'radial-gradient(circle, #2563EB 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/4 -right-28 w-[36rem] h-[36rem] rounded-full blur-3xl opacity-25 dark:opacity-30 animate-aurora-b"
          style={{ background: 'radial-gradient(circle, #2DD4BF 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-32 left-1/3 w-[30rem] h-[30rem] rounded-full blur-3xl opacity-20 dark:opacity-25 animate-aurora-a"
          style={{ background: 'radial-gradient(circle, #F59E0B 0%, transparent 70%)' }}
        />
      </div>

      {/* Top Demo Notice */}
      <div className="relative z-10">
        <DemoNotice />
      </div>

      <div className="relative z-10 flex-1 flex w-full">
        {/* Desktop Sidebar */}
        <Sidebar
          onOpenNewInvoice={() => setIsInvoiceModalOpen(true)}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-8">
          <Header onOpenNewInvoice={() => setIsInvoiceModalOpen(true)} />

          <main key={location.pathname} className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-calm-reveal">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />

      {/* Global Modals & Notifications */}
      <Toast />
      <InvoiceModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
      />
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </div>
  );
};
