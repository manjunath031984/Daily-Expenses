import React, { useState, useEffect } from 'react';
import { Bell, Moon, Sun, Wallet, LogOut, Menu, CheckCheck, Sparkles } from 'lucide-react';
import { User, AppNotification } from '../types';
import { api } from '../lib/api';

interface NavbarProps {
  user: User | null;
  onLogout: () => void;
  onNavigate: (view: string) => void;
  activeView: string;
  onToggleMobileMenu: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  unreadNotifCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  onLogout,
  onNavigate,
  activeView,
  onToggleMobileMenu,
  isDarkMode,
  onToggleDarkMode,
  unreadNotifCount
}) => {

  const getViewTitle = () => {
    switch (activeView) {
      case 'dashboard': return 'Financial Overview';
      case 'transactions': return 'Expense Transactions';
      case 'upi-consent': return 'UPI Auto-Detection & Consent';
      case 'budget': return 'Budgeting & Spending Limits';
      case 'categories': return 'Expense Categories';
      case 'reports': return 'Financial Reports & Analytics';
      case 'notifications': return 'Daily Reports & System Alerts';
      case 'profile': return 'User Settings & Privacy';
      default: return 'Daily Expenses';
    }
  };

  const formattedDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between shrink-0 transition-colors">
      
      {/* Left side: View title & Date badge */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        <button
          onClick={onToggleMobileMenu}
          className="md:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          {getViewTitle()}
        </h2>

        <span className="hidden sm:inline-block text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-3 py-1 rounded-full border border-slate-200/60 dark:border-slate-700/60">
          {formattedDate}
        </span>
      </div>

      {/* Right Side Controls */}
      <div className="flex items-center space-x-3">
        
        {/* Quick UPI Test pill */}
        <button
          onClick={() => onNavigate('transactions')}
          className="hidden sm:flex items-center space-x-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-500" />
          <span>UPI Simulator</span>
        </button>

        {/* Theme Switcher */}
        <button
          onClick={onToggleDarkMode}
          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDarkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-500" />}
        </button>

        {/* Notification Icon */}
        <button
          onClick={() => onNavigate('notifications')}
          className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadNotifCount > 0 ? (
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-white dark:border-slate-900" />
          ) : (
            <span className="absolute top-1 right-1 w-2 h-2 bg-slate-300 dark:bg-slate-600 rounded-full" />
          )}
        </button>

        {/* User Profile / Avatar Badge */}
        {user && (
          <div className="flex items-center space-x-2 pl-2 border-l border-slate-200 dark:border-slate-800">
            <button
              onClick={() => onNavigate('profile')}
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600">
                {user.name ? user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'US'}
              </div>
            </button>

            <button
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors"
              title="Log Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}

      </div>
    </header>
  );
};
