import React from 'react';
import { LayoutDashboard, Receipt, Smartphone, PieChart, Tag, BarChart3, Bell, Settings, PlusCircle, ShieldCheck } from 'lucide-react';

interface SidebarProps {
  activeView: string;
  onNavigate: (view: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onOpenAddModal: () => void;
  unreadNotifCount: number;
  pendingUpiCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  isOpenMobile,
  onCloseMobile,
  onOpenAddModal,
  unreadNotifCount,
  pendingUpiCount
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: Receipt, badge: pendingUpiCount > 0 ? `${pendingUpiCount} UPI` : undefined, badgeColor: 'bg-amber-500 text-white' },
    { id: 'upi-consent', label: 'UPI Auto-Detect', icon: Smartphone, highlight: true },
    { id: 'budget', label: 'Budgeting', icon: PieChart },
    { id: 'categories', label: 'Categories', icon: Tag },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'notifications', label: 'Daily Notifications', icon: Bell, badge: unreadNotifCount > 0 ? `${unreadNotifCount}` : undefined, badgeColor: 'bg-rose-500 text-white' },
    { id: 'profile', label: 'Settings', icon: Settings }
  ];

  const handleNavClick = (viewId: string) => {
    onNavigate(viewId);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 z-40 h-screen w-64 bg-[#1E293B] border-r border-slate-700 transition-transform duration-300 ease-in-out flex flex-col justify-between shrink-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          
          {/* Header Brand */}
          <div className="p-5 flex items-center gap-3 border-b border-slate-700 shrink-0">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-white text-xl shadow-xs">
              ₹
            </div>
            <div>
              <h1 className="text-white font-bold text-lg tracking-tight leading-none">Daily Expenses</h1>
              <span className="text-[10px] font-bold tracking-wider text-blue-400 uppercase">HIGH DENSITY PRO</span>
            </div>
          </div>

          {/* Action Button: Record Expense */}
          <div className="p-4 border-b border-slate-700/50">
            <button
              onClick={() => {
                onOpenAddModal();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Record Expense</span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 transition-colors font-medium text-sm ${
                    isActive
                      ? 'bg-blue-600/20 border-l-4 border-blue-500 text-blue-400 rounded-r text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50 rounded'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Goal / Health Tracker Card */}
        <div className="p-4 border-t border-slate-700 shrink-0 space-y-3">
          <div className="bg-slate-800 p-3 rounded-lg border border-slate-700/60">
            <div className="flex justify-between text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-2">
              <span>Monthly Budget</span>
              <span className="text-emerald-400 font-mono">82% Spent</span>
            </div>
            <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full w-[82%]" />
            </div>
          </div>

          <div className="flex items-center space-x-2 text-[11px] text-slate-400 px-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">Bank-Grade UPI Encrypted</span>
          </div>
        </div>
      </aside>
    </>
  );
};
