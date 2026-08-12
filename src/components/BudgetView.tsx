import React, { useState, useEffect } from 'react';
import { PieChart, Save, AlertTriangle, CheckCircle, Plus, Info } from 'lucide-react';
import { Budget, Category } from '../types';
import { api } from '../lib/api';

interface BudgetViewProps {
  categories: Category[];
}

export const BudgetView: React.FC<BudgetViewProps> = ({ categories }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().substring(0, 7));
  const [budget, setBudget] = useState<Budget | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [overallAmount, setOverallAmount] = useState('50000');
  const [categoryBudgets, setCategoryBudgets] = useState<Record<string, number>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const bData = await api.getBudget(currentMonth);
      setBudget(bData);
      setOverallAmount(bData.overallAmount.toString());
      setCategoryBudgets(bData.categoryBudgets || {});

      const rData = await api.getMonthlyReport(currentMonth);
      setMonthlyReport(rData);
    } catch (err) {
      console.error('Failed to load budget data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentMonth]);

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateBudget({
        month: currentMonth,
        overallAmount: parseFloat(overallAmount) || 0,
        categoryBudgets
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      fetchData();
    } catch (err) {
      alert('Failed to update budget settings');
    }
  };

  if (loading || !monthlyReport || !budget) {
    return (
      <div className="p-8 text-center text-slate-400 text-xs">Loading budget details...</div>
    );
  }

  const spent = monthlyReport.totalSpent;
  const remaining = Math.max(0, budget.overallAmount - spent);
  const usedPercent = budget.overallAmount > 0 ? Math.round((spent / budget.overallAmount) * 100) : 0;

  return (
    <div className="space-y-6">
      
      {/* Month Picker & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Budget & Spending Limits</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Configure monthly targets and warning thresholds</p>
        </div>

        <input
          type="month"
          value={currentMonth}
          onChange={(e) => setCurrentMonth(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200"
        />
      </div>

      {/* Budget Status Header Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overall Monthly Budget</span>
            <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
              ₹{spent.toLocaleString('en-IN')} <span className="text-sm font-normal text-slate-400">/ ₹{budget.overallAmount.toLocaleString('en-IN')}</span>
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Remaining Balance</span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              ₹{remaining.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-slate-500">Utilization: {usedPercent}%</span>
            <span className={usedPercent >= 100 ? 'text-rose-500' : usedPercent >= 80 ? 'text-amber-500' : 'text-emerald-500'}>
              {usedPercent >= 100 ? 'Critical (100% Exceeded)' : usedPercent >= 80 ? 'Warning (80% Limit)' : 'Healthy Budget'}
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                usedPercent >= 100 ? 'bg-rose-500' : usedPercent >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, usedPercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Budget Configuration Form */}
      <form onSubmit={handleSaveBudget} className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Edit Monthly & Category Budgets</h2>
            <p className="text-xs text-slate-500">Threshold warnings trigger automatically at 80% and 100%.</p>
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center space-x-2 shadow-md transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>

        {savedSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>Budget settings updated successfully!</span>
          </div>
        )}

        {/* Overall Budget Input */}
        <div className="max-w-xs">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Total Monthly Budget (₹)
          </label>
          <input
            type="number"
            step="100"
            value={overallAmount}
            onChange={(e) => setOverallAmount(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm"
          />
        </div>

        {/* Category Budget Allocation Grid */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Category-Wise Spending Limits</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {categories.map((cat) => {
              const currentCatBudget = categoryBudgets[cat.id] || 0;
              const catReport = monthlyReport.categoryBreakdown.find((c: any) => c.id === cat.id);
              const catSpent = catReport ? catReport.amount : 0;

              return (
                <div key={cat.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{cat.name}</span>
                    <span className="text-slate-400">Spent: ₹{catSpent.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-400 font-bold">₹</span>
                    <input
                      type="number"
                      placeholder="No limit"
                      value={currentCatBudget || ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setCategoryBudgets({ ...categoryBudgets, [cat.id]: val });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </form>

    </div>
  );
};
