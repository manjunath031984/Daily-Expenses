/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Category, AppNotification } from './types';
import { api } from './lib/api';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { UpiConsentView } from './components/UpiConsentView';
import { BudgetView } from './components/BudgetView';
import { CategoriesView } from './components/CategoriesView';
import { ReportsView } from './components/ReportsView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { AddExpenseModal } from './components/AddExpenseModal';
import { AuthPages } from './components/AuthPages';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeView, setActiveView] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [pendingUpiCount, setPendingUpiCount] = useState(0);

  // Check auth session
  useEffect(() => {
    const token = api.getToken();
    if (token) {
      api.getMe()
        .then(u => {
          setUser(u);
          fetchInitialAppData();
        })
        .catch(() => {
          api.setToken(null);
        })
        .finally(() => setAuthChecked(true));
    } else {
      setAuthChecked(true);
    }
  }, []);

  // Theme effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const fetchInitialAppData = async () => {
    try {
      const cats = await api.getCategories();
      setCategories(cats);

      const notifs = await api.getNotifications();
      setUnreadNotifCount(notifs.filter(n => !n.isRead).length);

      const dashboard = await api.getDashboardMetrics();
      setPendingUpiCount(dashboard.pendingUpiCount);
    } catch (err) {
      console.error('Failed to load initial app data', err);
    }
  };

  const handleLogout = () => {
    api.setToken(null);
    setUser(null);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-500" />
      </div>
    );
  }

  if (!user) {
    return <AuthPages onSuccess={(u) => { setUser(u); fetchInitialAppData(); }} />;
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans overflow-hidden">
      
      {/* Navigation Sidebar */}
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        unreadNotifCount={unreadNotifCount}
        pendingUpiCount={pendingUpiCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        
        {/* Top Header Navbar */}
        <Navbar
          user={user}
          onLogout={handleLogout}
          onNavigate={setActiveView}
          activeView={activeView}
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          unreadNotifCount={unreadNotifCount}
        />

        {/* Scrollable View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto space-y-6">
            {activeView === 'dashboard' && (
              <DashboardView
                onNavigate={setActiveView}
                onOpenAddModal={() => setIsAddModalOpen(true)}
              />
            )}

            {activeView === 'transactions' && (
              <TransactionsView
                onOpenAddModal={() => setIsAddModalOpen(true)}
                categories={categories}
              />
            )}

            {activeView === 'upi-consent' && (
              <UpiConsentView />
            )}

            {activeView === 'budget' && (
              <BudgetView categories={categories} />
            )}

            {activeView === 'categories' && (
              <CategoriesView categories={categories} onRefresh={fetchInitialAppData} />
            )}

            {activeView === 'reports' && (
              <ReportsView />
            )}

            {activeView === 'notifications' && (
              <NotificationsView />
            )}

            {activeView === 'profile' && (
              <ProfileSettingsView
                user={user}
                onUpdateUser={setUser}
                onLogout={handleLogout}
              />
            )}
          </div>
        </main>

        {/* High Density System Status Footer */}
        <footer className="h-10 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 sm:px-8 flex items-center justify-between text-[11px] text-slate-400 shrink-0 select-none">
          <div className="flex items-center space-x-4">
            <span>
              System Health: <strong className="text-emerald-500 uppercase font-mono">Online</strong>
            </span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
            <span className="hidden sm:inline">
              UPI Parser Engine: <strong className="text-blue-500 font-mono">Active</strong>
            </span>
          </div>
          <div>
            <span>Daily Expenses v1.0.4-prod • Privacy Policy</span>
          </div>
        </footer>

      </div>

      {/* Record Expense Modal */}
      <AddExpenseModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        categories={categories}
        onSuccess={fetchInitialAppData}
      />

    </div>
  );
}
