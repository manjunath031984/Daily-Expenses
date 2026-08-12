import crypto from 'crypto';
import { AppNotification, NotificationPreference } from '../../types.js';
import { dbStore } from '../db/store.js';
import { ReportService } from './reportService.js';

export class NotificationService {
  public static getUserNotifications(userId: string): AppNotification[] {
    return dbStore.getNotificationsForUser(userId);
  }

  public static getPreferences(userId: string): NotificationPreference {
    return dbStore.getNotificationPreferences(userId);
  }

  public static updatePreferences(userId: string, updates: Partial<NotificationPreference>): NotificationPreference {
    return dbStore.updateNotificationPreferences(userId, updates);
  }

  public static markAsRead(id: string, userId: string): boolean {
    return dbStore.markNotificationAsRead(id, userId);
  }

  public static markAllAsRead(userId: string): boolean {
    return dbStore.markAllNotificationsAsRead(userId);
  }

  /**
   * Generates and dispatches the daily expense summary notification for a user.
   * Ensures idempotency so a summary for a given date is sent at most once.
   */
  public static dispatchDailySummaryNotification(userId: string, targetDateStr?: string): AppNotification | null {
    const todayStr = targetDateStr || new Date().toISOString().split('T')[0];
    const prefs = this.getPreferences(userId);

    if (!prefs.dailyNotificationEnabled) {
      return null;
    }

    // Check idempotency - avoid duplicate daily summary notification for the same date
    const existing = dbStore.getNotificationsForUser(userId).find(
      n => n.type === 'DAILY_SUMMARY' && n.data?.date === todayStr
    );
    if (existing) {
      return existing;
    }

    const summary = ReportService.getDailyReport(userId, todayStr);
    const user = dbStore.findUserById(userId);

    const topCategoryText = summary.topCategory
      ? `${summary.topCategory.name} — ₹${summary.topCategory.amount.toLocaleString('en-IN')}`
      : 'None';

    const message = `You spent ₹${summary.totalSpent.toLocaleString('en-IN')} today across ${summary.transactionCount} transactions.\n\n` +
      `Top category: ${topCategoryText}\n` +
      `Monthly spending so far: ₹${summary.monthlySpentSoFar.toLocaleString('en-IN')}\n` +
      `Remaining monthly budget: ₹${summary.remainingMonthlyBudget.toLocaleString('en-IN')}`;

    const notification: AppNotification = {
      id: `notif_${crypto.randomUUID()}`,
      userId,
      title: `Daily Expenses Summary — ${todayStr}`,
      message,
      type: 'DAILY_SUMMARY',
      isRead: false,
      data: {
        date: todayStr,
        totalSpent: summary.totalSpent,
        transactionCount: summary.transactionCount,
        topCategory: summary.topCategory,
        monthlySpentSoFar: summary.monthlySpentSoFar,
        remainingMonthlyBudget: summary.remainingMonthlyBudget
      },
      createdAt: new Date().toISOString()
    };

    dbStore.createNotification(notification);

    // Multi-channel distribution hooks
    if (prefs.channels.androidPush) {
      console.log(`[Notification Engine] Android Local Push triggered for user ${userId}: "${notification.title}"`);
    }
    if (prefs.channels.email && user?.email) {
      console.log(`[Notification Engine] Email notification queueing for ${user.email}: "${notification.title}"`);
    }

    dbStore.logAudit(userId, 'DAILY_NOTIFICATION_SENT', { date: todayStr, totalSpent: summary.totalSpent });

    return notification;
  }
}
