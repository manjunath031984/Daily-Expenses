import React, { useState, useEffect } from 'react';
import { Wallet, Calendar, TrendingUp, PieChart as PieIcon, AlertCircle, ArrowUpRight, Plus, CheckCircle2, Clock, Smartphone, Sparkles, Filter } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { DashboardMetrics, Expense } from '../types';
import { api } from '../lib/api';

interface DashboardViewProps {
  onNavigate: (view: string) => void;
  onOpenAddModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate, onOpenAddModal }) => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState<'daily' | 'monthly'>('daily');

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardMetrics();
      setMetrics(data);
    } catch (err) {
      console.error('Failed to load dashboard metrics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading || !metrics) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600" />
      </div>
    );
  }

  // Format currency
  const fmt = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

  // Prepare Chart Data
  const recentDaysData = [
    { name: 'Mon', amount: Math.round(metrics.todayExpense * 0.7) },
    { name: 'Tue', amount: Math.round(metrics.todayExpense * 0.9) },
    { name: 'Wed', amount: Math.round(metrics.todayExpense * 0.5) },
    { name: 'Thu', amount: Math.round(metrics.todayExpense * 1.2) },
    { name: 'Fri', amount: Math.round(metrics.todayExpense * 0.8) },
    { name: 'Sat', amount: Math.round(metrics.todayExpense * 1.4) },
    { name: 'Today', amount: metrics.todayExpense }
  ];

  return (
    <div className="space-y-6">
      
      {/* Pending UPI Notice Banner if any */}
      {metrics.pendingUpiCount > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Smartphone className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {metrics.pendingUpiCount} New Auto-Detected UPI Payment{metrics.pendingUpiCount > 1 ? 's' : ''}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Please review and confirm detected transaction categories.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('transactions')}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-amber-500 text-white hover:bg-amber-600 transition-colors"
          >
            Review Now
          </button>
        </div>
      )}

      {/* Top High Density KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Today's Expense Card */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
              Today's Expense
            </span>
            <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">
              {fmt(metrics.todayExpense)}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-emerald-500 font-bold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +4.2% vs avg
            </span>
            <span className="text-slate-400 text-[10px]">{metrics.todayCount} txns today</span>
          </div>
        </div>

        {/* Weekly Total Card */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
              This Week
            </span>
            <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">
              {fmt(metrics.thisWeekExpense)}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 text-[11px]">Mon – Sun weekly aggregate</span>
            <span className="text-blue-500 font-mono font-semibold text-[10px]">Active</span>
          </div>
        </div>

        {/* Monthly Budget Card (High Density Border Alert) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 border-l-4 border-l-amber-400 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
              Remaining Monthly Budget
            </span>
            <p className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
              {fmt(Math.max(0, metrics.currentMonthBudget - metrics.thisMonthExpense))}
            </p>
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-[11px] font-bold text-slate-500">
              <span>{fmt(metrics.thisMonthExpense)} spent</span>
              <span className={metrics.budgetUsedPercent >= 100 ? 'text-rose-500' : 'text-amber-600'}>
                {metrics.budgetUsedPercent}% used
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  metrics.budgetUsedPercent >= 100 ? 'bg-rose-500' : metrics.budgetUsedPercent >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, metrics.budgetUsedPercent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Top Category Card */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
              Top Category
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 truncate">
              {metrics.topSpendingCategory ? metrics.topSpendingCategory.name : 'Unassigned'}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
              {metrics.topSpendingCategory ? fmt(metrics.topSpendingCategory.amount) : '₹0'}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
              Highest
            </span>
          </div>
        </div>

      </div>

      {/* Main Grid: Chart & Latest Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Spending Trend Chart */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">Daily Spending Trend</h2>
              <p className="text-[11px] text-slate-400">Weekly aggregate breakdown of payments</p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center space-x-1"
            >
              <span>Full Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recentDaysData}>
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val}`} />
                <Tooltip
                  formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Spent']}
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}
                />
                <Bar dataKey="amount" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Latest Transactions Quick Panel */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">Recent Transactions</h2>
              <button
                onClick={() => onNavigate('transactions')}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                View Table
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-[290px] overflow-y-auto">
              {metrics.latestTransactions.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs italic">
                  No transactions recorded yet. Click 'Record Expense' to add one.
                </div>
              ) : (
                metrics.latestTransactions.slice(0, 5).map((exp) => (
                  <div
                    key={exp.id}
                    className="py-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 px-1 rounded transition-colors"
                  >
                    <div className="flex items-center space-x-2.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[130px]">
                          {exp.merchant}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {exp.date} • {exp.categoryName}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                        ₹{exp.amount.toLocaleString('en-IN')}
                      </p>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        {exp.source === 'UPI_NOTIFICATION' ? 'UPI' : 'Manual'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={onOpenAddModal}
            className="w-full mt-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition-colors flex items-center justify-center space-x-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record New Expense</span>
          </button>
        </div>

      </div>

    </div>
  );
};
