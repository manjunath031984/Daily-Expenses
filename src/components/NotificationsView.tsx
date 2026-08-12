import React, { useState, useEffect } from 'react';
import { Bell, Clock, CheckCheck, Send, Sparkles, AlertCircle, ShieldCheck } from 'lucide-react';
import { AppNotification, NotificationPreference } from '../types';
import { api } from '../lib/api';

export const NotificationsView: React.FC = () => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [prefs, setPrefs] = useState<NotificationPreference | null>(null);
  const [loading, setLoading] = useState(true);
  const [testSuccess, setTestSuccess] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const notifs = await api.getNotifications();
      setNotifications(notifs);
      const p = await api.getNotificationPreferences();
      setPrefs(p);
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdatePrefs = async (updates: Partial<NotificationPreference>) => {
    if (!prefs) return;
    try {
      const updated = await api.updateNotificationPreferences(updates);
      setPrefs(updated);
    } catch (err) {
      alert('Failed to update notification settings');
    }
  };

  const handleTriggerDaily = async () => {
    try {
      await api.dispatchDailyNotification();
      setTestSuccess(true);
      setTimeout(() => setTestSuccess(false), 3000);
      fetchData();
    } catch (err) {
      alert('Failed to trigger daily report test');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markNotificationsRead(undefined, true);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || !prefs) {
    return <div className="p-8 text-center text-slate-400 text-xs">Loading notifications...</div>;
  }

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Daily Notifications & Alerts</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Automated end-of-day reports and budget warnings</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleTriggerDaily}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center space-x-2 shadow-md transition-all"
          >
            <Sparkles className="w-4 h-4 text-emerald-300" />
            <span>Test Daily Summary Now</span>
          </button>
        </div>
      </div>

      {testSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs flex items-center space-x-2 border border-emerald-200">
          <CheckCheck className="w-4 h-4 shrink-0" />
          <span>Daily summary notification generated and dispatched successfully!</span>
        </div>
      )}

      {/* Settings Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Daily Summary Schedule Settings</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          
          {/* Toggle Enable */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200">Enable Daily Expense Summary</p>
              <p className="text-[11px] text-slate-400">Send an automated summary message at the end of each day.</p>
            </div>
            <input
              type="checkbox"
              checked={prefs.dailyNotificationEnabled}
              onChange={(e) => handleUpdatePrefs({ dailyNotificationEnabled: e.target.checked })}
              className="w-5 h-5 accent-emerald-600 cursor-pointer"
            />
          </div>

          {/* Time Picker */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200">Notification Time (IST)</p>
              <p className="text-[11px] text-slate-400">Default: 21:00 (9:00 PM)</p>
            </div>
            <input
              type="time"
              value={prefs.notificationTime}
              onChange={(e) => handleUpdatePrefs({ notificationTime: e.target.value })}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
            />
          </div>

        </div>
      </div>

      {/* Notification History Feed */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Notification Log</h2>
          <button
            onClick={handleMarkAllRead}
            className="text-xs font-semibold text-emerald-600 hover:underline"
          >
            Mark all as read
          </button>
        </div>

        {notifications.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">No notifications received yet.</div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-2xl border transition-colors ${
                  n.isRead
                    ? 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800'
                    : 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/80'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                    <Bell className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{n.title}</span>
                  </h3>
                  <span className="text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed pl-5">
                  {n.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
