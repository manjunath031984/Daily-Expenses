import { dbStore } from '../db/store.js';
import { NotificationService } from './notificationService.js';

export class SchedulerService {
  private static timer: NodeJS.Timeout | null = null;

  public static startScheduler() {
    if (this.timer) return;

    console.log('[Scheduler] Background Daily Expense Scheduler initialized.');

    // Check every 60 seconds
    this.timer = setInterval(() => {
      this.runScheduledJob();
    }, 60 * 1000);

    // Initial check on boot
    setTimeout(() => {
      this.runScheduledJob();
    }, 5000);
  }

  public static stopScheduler() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private static runScheduledJob() {
    try {
      const now = new Date();
      // Current time in HH:MM format
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayStr = now.toISOString().split('T')[0];

      const users = dbStore.getAllUsers();
      for (const user of users) {
        const prefs = NotificationService.getPreferences(user.id);
        if (prefs.dailyNotificationEnabled && prefs.notificationTime === currentHHMM) {
          NotificationService.dispatchDailySummaryNotification(user.id, todayStr);
        }
      }
    } catch (err) {
      console.error('[Scheduler] Error running background job:', err);
    }
  }
}
