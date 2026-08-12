import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { User, Expense, Category, Budget, AppNotification, NotificationPreference, MerchantRule, DailyReportSummary } from '../../types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Default global categories matching requirement #5
export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_food', name: 'Food & Dining', icon: 'Utensils', color: '#F59E0B', isCustom: false },
  { id: 'cat_groceries', name: 'Groceries', icon: 'ShoppingBag', color: '#10B981', isCustom: false },
  { id: 'cat_shopping', name: 'Shopping', icon: 'ShoppingCart', color: '#8B5CF6', isCustom: false },
  { id: 'cat_travel', name: 'Travel', icon: 'Car', color: '#3B82F6', isCustom: false },
  { id: 'cat_fuel', name: 'Fuel', icon: 'Fuel', color: '#EF4444', isCustom: false },
  { id: 'cat_bills', name: 'Bills & Utilities', icon: 'Zap', color: '#6366F1', isCustom: false },
  { id: 'cat_rent', name: 'Rent', icon: 'Home', color: '#EC4899', isCustom: false },
  { id: 'cat_health', name: 'Healthcare', icon: 'Activity', color: '#14B8A6', isCustom: false },
  { id: 'cat_edu', name: 'Education', icon: 'GraduationCap', color: '#0EA5E9', isCustom: false },
  { id: 'cat_ent', name: 'Entertainment', icon: 'Film', color: '#A855F7', isCustom: false },
  { id: 'cat_sub', name: 'Subscriptions', icon: 'Repeat', color: '#64748B', isCustom: false },
  { id: 'cat_mobile', name: 'Mobile & Internet', icon: 'Wifi', color: '#0284C7', isCustom: false },
  { id: 'cat_ins', name: 'Insurance', icon: 'ShieldCheck', color: '#059669', isCustom: false },
  { id: 'cat_family', name: 'Family', icon: 'Users', color: '#F43F5E', isCustom: false },
  { id: 'cat_care', name: 'Personal Care', icon: 'Smile', color: '#D97706', isCustom: false },
  { id: 'cat_invest', name: 'Investment', icon: 'TrendingUp', color: '#16A34A', isCustom: false },
  { id: 'cat_other', name: 'Other', icon: 'HelpCircle', color: '#94A3B8', isCustom: false }
];

export interface DBState {
  users: (User & { passwordHash: string })[];
  categories: Category[];
  expenses: Expense[];
  budgets: Budget[];
  notifications: AppNotification[];
  notificationPreferences: Record<string, NotificationPreference>;
  merchantRules: MerchantRule[];
  auditLogs: { id: string; userId?: string; action: string; details?: any; createdAt: string }[];
}

class Store {
  private data: DBState = {
    users: [],
    categories: [...DEFAULT_CATEGORIES],
    expenses: [],
    budgets: [],
    notifications: [],
    notificationPreferences: {},
    merchantRules: [],
    auditLogs: []
  };

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(fileContent);
        this.data = {
          users: parsed.users || [],
          categories: parsed.categories && parsed.categories.length ? parsed.categories : [...DEFAULT_CATEGORIES],
          expenses: parsed.expenses || [],
          budgets: parsed.budgets || [],
          notifications: parsed.notifications || [],
          notificationPreferences: parsed.notificationPreferences || {},
          merchantRules: parsed.merchantRules || [],
          auditLogs: parsed.auditLogs || []
        };
      } else {
        this.save();
      }
    } catch (err) {
      console.error('[DB Store] Error loading persistent storage file, starting fresh', err);
    }
  }

  private save() {
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('[DB Store] Error saving database state', err);
    }
  }

  // --- USERS ---
  public findUserByEmail(email: string) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public findUserById(id: string) {
    return this.data.users.find(u => u.id === id);
  }

  public createUser(user: User & { passwordHash: string }) {
    this.data.users.push(user);
    // Initialize default notification preference
    this.data.notificationPreferences[user.id] = {
      userId: user.id,
      dailyNotificationEnabled: true,
      notificationTime: '21:00',
      channels: { inApp: true, androidPush: true, email: false },
      updatedAt: new Date().toISOString()
    };
    this.save();
    return user;
  }

  public updateUser(id: string, updates: Partial<User & { passwordHash: string }>) {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.users[idx];
    }
    return null;
  }

  public deleteUser(id: string) {
    this.data.users = this.data.users.filter(u => u.id !== id);
    this.data.expenses = this.data.expenses.filter(e => e.userId !== id);
    this.data.categories = this.data.categories.filter(c => c.userId !== id || !c.userId);
    this.data.budgets = this.data.budgets.filter(b => b.userId !== id);
    this.data.notifications = this.data.notifications.filter(n => n.userId !== id);
    delete this.data.notificationPreferences[id];
    this.data.merchantRules = this.data.merchantRules.filter(r => r.userId !== id);
    this.save();
    return true;
  }

  // --- CATEGORIES ---
  public getCategoriesForUser(userId: string): Category[] {
    return this.data.categories.filter(c => !c.userId || c.userId === userId);
  }

  public createCategory(category: Category): Category {
    this.data.categories.push(category);
    this.save();
    return category;
  }

  public updateCategory(id: string, userId: string, updates: Partial<Category>): Category | null {
    const idx = this.data.categories.findIndex(c => c.id === id && (c.userId === userId || !c.userId));
    if (idx !== -1) {
      this.data.categories[idx] = { ...this.data.categories[idx], ...updates };
      this.save();
      return this.data.categories[idx];
    }
    return null;
  }

  public deleteCategory(id: string, userId: string): boolean {
    const initialLen = this.data.categories.length;
    this.data.categories = this.data.categories.filter(c => !(c.id === id && c.userId === userId));
    const deleted = this.data.categories.length < initialLen;
    if (deleted) this.save();
    return deleted;
  }

  // --- EXPENSES ---
  public getExpensesForUser(userId: string): Expense[] {
    return this.data.expenses.filter(e => e.userId === userId);
  }

  public findExpenseById(id: string, userId: string): Expense | undefined {
    return this.data.expenses.find(e => e.id === id && e.userId === userId);
  }

  public findDuplicateExpense(userId: string, upiRef?: string, amount?: number, merchant?: string, date?: string): Expense | undefined {
    return this.data.expenses.find(e => {
      if (e.userId !== userId) return false;
      if (e.status === 'DISCARDED') return false;
      // Exact UPI ref match if provided
      if (upiRef && e.upiReference && e.upiReference.trim() === upiRef.trim()) {
        return true;
      }
      // Or same amount, date, and matching merchant (case insensitive)
      if (amount && date && merchant) {
        const isSameAmount = Math.abs(e.amount - amount) < 0.01;
        const isSameDate = e.date === date;
        const isSimilarMerchant = e.merchant.toLowerCase().includes(merchant.toLowerCase()) || merchant.toLowerCase().includes(e.merchant.toLowerCase());
        return isSameAmount && isSameDate && isSimilarMerchant;
      }
      return false;
    });
  }

  public createExpense(expense: Expense): Expense {
    this.data.expenses.push(expense);
    this.save();
    return expense;
  }

  public updateExpense(id: string, userId: string, updates: Partial<Expense>): Expense | null {
    const idx = this.data.expenses.findIndex(e => e.id === id && e.userId === userId);
    if (idx !== -1) {
      this.data.expenses[idx] = {
        ...this.data.expenses[idx],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      this.save();
      return this.data.expenses[idx];
    }
    return null;
  }

  public deleteExpense(id: string, userId: string): boolean {
    const initialLen = this.data.expenses.length;
    this.data.expenses = this.data.expenses.filter(e => !(e.id === id && e.userId === userId));
    const deleted = this.data.expenses.length < initialLen;
    if (deleted) this.save();
    return deleted;
  }

  // --- BUDGETS ---
  public getBudgetForUserAndMonth(userId: string, month: string): Budget | undefined {
    return this.data.budgets.find(b => b.userId === userId && b.month === month);
  }

  public upsertBudget(budget: Budget): Budget {
    const idx = this.data.budgets.findIndex(b => b.userId === budget.userId && b.month === budget.month);
    if (idx !== -1) {
      this.data.budgets[idx] = { ...this.data.budgets[idx], ...budget, updatedAt: new Date().toISOString() };
    } else {
      this.data.budgets.push(budget);
    }
    this.save();
    return budget;
  }

  // --- MERCHANT RULES ---
  public getMerchantRules(userId: string): MerchantRule[] {
    return this.data.merchantRules.filter(r => r.userId === userId);
  }

  public setMerchantRule(userId: string, merchantKeyword: string, categoryId: string): MerchantRule {
    const keyword = merchantKeyword.trim().toLowerCase();
    const idx = this.data.merchantRules.findIndex(r => r.userId === userId && r.merchantKeyword.toLowerCase() === keyword);
    const rule: MerchantRule = {
      id: idx !== -1 ? this.data.merchantRules[idx].id : `rule_${crypto.randomUUID()}`,
      userId,
      merchantKeyword: keyword,
      categoryId,
      createdAt: new Date().toISOString()
    };
    if (idx !== -1) {
      this.data.merchantRules[idx] = rule;
    } else {
      this.data.merchantRules.push(rule);
    }
    this.save();
    return rule;
  }

  // --- NOTIFICATIONS ---
  public getNotificationsForUser(userId: string): AppNotification[] {
    return this.data.notifications.filter(n => n.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createNotification(notification: AppNotification): AppNotification {
    this.data.notifications.push(notification);
    this.save();
    return notification;
  }

  public markNotificationAsRead(id: string, userId: string): boolean {
    const item = this.data.notifications.find(n => n.id === id && n.userId === userId);
    if (item) {
      item.isRead = true;
      this.save();
      return true;
    }
    return false;
  }

  public markAllNotificationsAsRead(userId: string): boolean {
    let updated = false;
    this.data.notifications.forEach(n => {
      if (n.userId === userId && !n.isRead) {
        n.isRead = true;
        updated = true;
      }
    });
    if (updated) this.save();
    return updated;
  }

  // --- NOTIFICATION PREFERENCES ---
  public getNotificationPreferences(userId: string): NotificationPreference {
    if (!this.data.notificationPreferences[userId]) {
      this.data.notificationPreferences[userId] = {
        userId,
        dailyNotificationEnabled: true,
        notificationTime: '21:00',
        channels: { inApp: true, androidPush: true, email: false },
        updatedAt: new Date().toISOString()
      };
      this.save();
    }
    return this.data.notificationPreferences[userId];
  }

  public updateNotificationPreferences(userId: string, updates: Partial<NotificationPreference>): NotificationPreference {
    const current = this.getNotificationPreferences(userId);
    this.data.notificationPreferences[userId] = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.save();
    return this.data.notificationPreferences[userId];
  }

  // --- AUDIT LOGS ---
  public logAudit(userId: string | undefined, action: string, details?: any) {
    this.data.auditLogs.push({
      id: `audit_${crypto.randomUUID()}`,
      userId,
      action,
      details,
      createdAt: new Date().toISOString()
    });
    // Cap audit logs at last 1000 items
    if (this.data.auditLogs.length > 1000) {
      this.data.auditLogs = this.data.auditLogs.slice(-1000);
    }
    this.save();
  }

  public getAllUsers() {
    return this.data.users;
  }
}

export const dbStore = new Store();
