import crypto from 'crypto';
import { Budget } from '../../types.js';
import { dbStore } from '../db/store.js';

export class BudgetService {
  public static getBudget(userId: string, month: string): Budget {
    let budget = dbStore.getBudgetForUserAndMonth(userId, month);
    if (!budget) {
      budget = {
        id: `bdg_${crypto.randomUUID()}`,
        userId,
        month,
        overallAmount: 50000, // Default 50,000 INR
        categoryBudgets: {},
        warningThresholdPercent: 80,
        criticalThresholdPercent: 100,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      dbStore.upsertBudget(budget);
    }
    return budget;
  }

  public static updateBudget(userId: string, month: string, updates: {
    overallAmount?: number;
    categoryBudgets?: Record<string, number>;
    warningThresholdPercent?: number;
    criticalThresholdPercent?: number;
  }): Budget {
    const current = this.getBudget(userId, month);
    const updated: Budget = {
      ...current,
      overallAmount: updates.overallAmount !== undefined ? updates.overallAmount : current.overallAmount,
      categoryBudgets: updates.categoryBudgets !== undefined ? updates.categoryBudgets : current.categoryBudgets,
      warningThresholdPercent: updates.warningThresholdPercent !== undefined ? updates.warningThresholdPercent : current.warningThresholdPercent,
      criticalThresholdPercent: updates.criticalThresholdPercent !== undefined ? updates.criticalThresholdPercent : current.criticalThresholdPercent,
      updatedAt: new Date().toISOString()
    };
    dbStore.upsertBudget(updated);
    dbStore.logAudit(userId, 'BUDGET_UPDATED', { month, overallAmount: updated.overallAmount });
    return updated;
  }

  public static checkBudgetThresholds(userId: string, dateStr: string): void {
    const month = dateStr.substring(0, 7); // YYYY-MM
    const budget = this.getBudget(userId, month);
    if (budget.overallAmount <= 0) return;

    const expenses = dbStore.getExpensesForUser(userId).filter(e => e.date.startsWith(month) && e.status !== 'DISCARDED');
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);

    const usedPercent = (totalSpent / budget.overallAmount) * 100;

    const prefs = dbStore.getNotificationPreferences(userId);
    if (!prefs.dailyNotificationEnabled) return;

    if (usedPercent >= budget.criticalThresholdPercent) {
      const existingNotif = dbStore.getNotificationsForUser(userId).find(n => n.type === 'BUDGET_EXCEEDED' && n.data?.month === month);
      if (!existingNotif) {
        dbStore.createNotification({
          id: `notif_${crypto.randomUUID()}`,
          userId,
          title: '🚨 Monthly Budget Exceeded!',
          message: `You have spent ₹${totalSpent.toLocaleString('en-IN')} out of your ₹${budget.overallAmount.toLocaleString('en-IN')} budget for ${month} (${Math.round(usedPercent)}%).`,
          type: 'BUDGET_EXCEEDED',
          isRead: false,
          data: { month, totalSpent, budgetAmount: budget.overallAmount },
          createdAt: new Date().toISOString()
        });
      }
    } else if (usedPercent >= budget.warningThresholdPercent) {
      const existingNotif = dbStore.getNotificationsForUser(userId).find(n => n.type === 'BUDGET_WARNING' && n.data?.month === month);
      if (!existingNotif) {
        dbStore.createNotification({
          id: `notif_${crypto.randomUUID()}`,
          userId,
          title: '⚠️ Budget Warning Threshold Reached',
          message: `You have used ${Math.round(usedPercent)}% of your monthly budget for ${month}. Spent: ₹${totalSpent.toLocaleString('en-IN')} / ₹${budget.overallAmount.toLocaleString('en-IN')}.`,
          type: 'BUDGET_WARNING',
          isRead: false,
          data: { month, totalSpent, budgetAmount: budget.overallAmount },
          createdAt: new Date().toISOString()
        });
      }
    }
  }
}
