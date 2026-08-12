import { DailyReportSummary, DashboardMetrics } from '../../types.js';
import { dbStore, DEFAULT_CATEGORIES } from '../db/store.js';
import { BudgetService } from './budgetService.js';

export class ReportService {
  public static getDashboardMetrics(userId: string): DashboardMetrics {
    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonthStr = todayStr.substring(0, 7); // YYYY-MM

    // Calculate Week Range
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 is Sun
    const firstDayOfWeek = new Date(today);
    firstDayOfWeek.setDate(today.getDate() - dayOfWeek);
    const weekStartStr = firstDayOfWeek.toISOString().split('T')[0];

    const allExpenses = dbStore.getExpensesForUser(userId).filter(e => e.status !== 'DISCARDED');

    // Today's Expense
    const todayExpenses = allExpenses.filter(e => e.date === todayStr);
    const todayExpense = todayExpenses.reduce((sum, e) => sum + e.amount, 0);

    // This Week's Expense
    const thisWeekExpenses = allExpenses.filter(e => e.date >= weekStartStr && e.date <= todayStr);
    const thisWeekExpense = thisWeekExpenses.reduce((sum, e) => sum + e.amount, 0);

    // This Month's Expense
    const thisMonthExpenses = allExpenses.filter(e => e.date.startsWith(currentMonthStr));
    const thisMonthExpense = thisMonthExpenses.reduce((sum, e) => sum + e.amount, 0);

    // Budget Metrics
    const budget = BudgetService.getBudget(userId, currentMonthStr);
    const currentMonthBudget = budget.overallAmount;
    const remainingBudget = Math.max(0, currentMonthBudget - thisMonthExpense);
    const budgetUsedPercent = currentMonthBudget > 0 ? Math.min(100, Math.round((thisMonthExpense / currentMonthBudget) * 100)) : 0;

    // Top Spending Category for Current Month
    const categoryTotals: Record<string, number> = {};
    thisMonthExpenses.forEach(e => {
      categoryTotals[e.categoryId] = (categoryTotals[e.categoryId] || 0) + e.amount;
    });

    let topCategoryId: string | null = null;
    let maxCategorySpent = 0;
    for (const [catId, spent] of Object.entries(categoryTotals)) {
      if (spent > maxCategorySpent) {
        maxCategorySpent = spent;
        topCategoryId = catId;
      }
    }

    const categories = dbStore.getCategoriesForUser(userId);
    let topSpendingCategory = null;
    if (topCategoryId) {
      const catObj = categories.find(c => c.id === topCategoryId);
      if (catObj) {
        topSpendingCategory = {
          id: catObj.id,
          name: catObj.name,
          amount: maxCategorySpent
        };
      }
    }

    // Latest 10 Transactions
    const latestTransactions = [...allExpenses]
      .sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime())
      .slice(0, 10);

    const pendingUpiCount = allExpenses.filter(e => e.source === 'UPI_NOTIFICATION' && e.status === 'PENDING_REVIEW').length;

    return {
      todayExpense,
      todayCount: todayExpenses.length,
      thisWeekExpense,
      thisMonthExpense,
      currentMonthBudget,
      remainingBudget,
      budgetUsedPercent,
      topSpendingCategory,
      latestTransactions,
      pendingUpiCount
    };
  }

  public static getDailyReport(userId: string, dateStr?: string): DailyReportSummary {
    const targetDate = dateStr || new Date().toISOString().split('T')[0];
    const currentMonthStr = targetDate.substring(0, 7);

    const allExpenses = dbStore.getExpensesForUser(userId).filter(e => e.status !== 'DISCARDED');
    const dayExpenses = allExpenses.filter(e => e.date === targetDate);
    const monthExpenses = allExpenses.filter(e => e.date.startsWith(currentMonthStr));

    const totalSpent = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
    const monthlySpentSoFar = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

    const budget = BudgetService.getBudget(userId, currentMonthStr);
    const remainingMonthlyBudget = Math.max(0, budget.overallAmount - monthlySpentSoFar);

    // Category Breakdown for the day
    const catMap: Record<string, number> = {};
    dayExpenses.forEach(e => {
      catMap[e.categoryId] = (catMap[e.categoryId] || 0) + e.amount;
    });

    const categories = dbStore.getCategoriesForUser(userId);
    const categoryBreakdown = Object.entries(catMap).map(([catId, amount]) => {
      const cat = categories.find(c => c.id === catId) || { id: catId, name: 'Other', icon: 'HelpCircle', color: '#94A3B8' };
      return {
        id: cat.id,
        name: cat.name,
        icon: cat.icon,
        color: cat.color,
        amount,
        percentage: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0
      };
    }).sort((a, b) => b.amount - a.amount);

    const topCategory = categoryBreakdown.length > 0 ? {
      id: categoryBreakdown[0].id,
      name: categoryBreakdown[0].name,
      amount: categoryBreakdown[0].amount
    } : null;

    return {
      date: targetDate,
      totalSpent,
      transactionCount: dayExpenses.length,
      topCategory,
      categoryBreakdown,
      monthlySpentSoFar,
      remainingMonthlyBudget
    };
  }

  public static getMonthlyReport(userId: string, monthStr?: string) {
    const targetMonth = monthStr || new Date().toISOString().split('T')[0].substring(0, 7);
    const allExpenses = dbStore.getExpensesForUser(userId).filter(e => e.date.startsWith(targetMonth) && e.status !== 'DISCARDED');

    const totalSpent = allExpenses.reduce((sum, e) => sum + e.amount, 0);
    const budget = BudgetService.getBudget(userId, targetMonth);

    // Group by Day
    const dailyMap: Record<string, number> = {};
    allExpenses.forEach(e => {
      dailyMap[e.date] = (dailyMap[e.date] || 0) + e.amount;
    });

    const dailyTrend = Object.entries(dailyMap)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Group by Category
    const catMap: Record<string, number> = {};
    allExpenses.forEach(e => {
      catMap[e.categoryId] = (catMap[e.categoryId] || 0) + e.amount;
    });

    const categories = dbStore.getCategoriesForUser(userId);
    const categoryBreakdown = Object.entries(catMap).map(([catId, amount]) => {
      const cat = categories.find(c => c.id === catId) || { id: catId, name: 'Other', icon: 'HelpCircle', color: '#94A3B8' };
      return {
        id: cat.id,
        name: cat.name,
        icon: cat.icon,
        color: cat.color,
        amount,
        percentage: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0
      };
    }).sort((a, b) => b.amount - a.amount);

    return {
      month: targetMonth,
      totalSpent,
      transactionCount: allExpenses.length,
      budgetAmount: budget.overallAmount,
      remainingBudget: Math.max(0, budget.overallAmount - totalSpent),
      dailyTrend,
      categoryBreakdown
    };
  }

  public static generateCSVExport(userId: string, startDate?: string, endDate?: string): string {
    let items = dbStore.getExpensesForUser(userId).filter(e => e.status !== 'DISCARDED');
    if (startDate) items = items.filter(e => e.date >= startDate);
    if (endDate) items = items.filter(e => e.date <= endDate);

    items.sort((a, b) => b.date.localeCompare(a.date));

    const headers = ['ID', 'Date', 'Time', 'Merchant', 'Amount', 'Currency', 'Category', 'Payment Method', 'UPI Reference', 'Source', 'Notes'];
    const rows = items.map(e => [
      e.id,
      e.date,
      e.time,
      `"${e.merchant.replace(/"/g, '""')}"`,
      e.amount,
      e.currency,
      `"${(e.categoryName || 'Other').replace(/"/g, '""')}"`,
      e.paymentMethod,
      e.upiReference || '',
      e.source,
      `"${(e.notes || '').replace(/"/g, '""')}"`
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }
}
