export type ExpenseSource = 'UPI_NOTIFICATION' | 'MANUAL' | 'IMPORT';
export type ExpenseStatus = 'CONFIRMED' | 'PENDING_REVIEW' | 'DISCARDED';

export interface User {
  id: string;
  name: string;
  email: string;
  mobileNumber?: string;
  currency: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId?: string; // null for default global categories
  name: string;
  icon: string;
  color: string;
  isCustom: boolean;
  createdAt?: string;
}

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  merchant: string;
  upiReference?: string;
  paymentMethod: string; // UPI, Card, Cash, NetBanking, etc.
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  categoryIcon?: string;
  subcategory?: string;
  notes?: string;
  source: ExpenseSource;
  status: ExpenseStatus;
  rawNotificationText?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  month: string; // YYYY-MM
  overallAmount: number;
  categoryBudgets: Record<string, number>; // categoryId -> amount
  warningThresholdPercent: number; // e.g., 80
  criticalThresholdPercent: number; // e.g., 100
  createdAt: string;
  updatedAt: string;
}

export interface NotificationPreference {
  userId: string;
  dailyNotificationEnabled: boolean;
  notificationTime: string; // e.g. "21:00"
  channels: {
    inApp: boolean;
    androidPush: boolean;
    email: boolean;
  };
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'DAILY_SUMMARY' | 'BUDGET_WARNING' | 'BUDGET_EXCEEDED' | 'PENDING_UPI' | 'SYSTEM';
  isRead: boolean;
  data?: any;
  createdAt: string;
}

export interface MerchantRule {
  id: string;
  userId: string;
  merchantKeyword: string;
  categoryId: string;
  categoryName?: string;
  createdAt: string;
}

export interface DailyReportSummary {
  date: string;
  totalSpent: number;
  transactionCount: number;
  topCategory: {
    id: string;
    name: string;
    amount: number;
  } | null;
  categoryBreakdown: {
    id: string;
    name: string;
    icon: string;
    color: string;
    amount: number;
    percentage: number;
  }[];
  monthlySpentSoFar: number;
  remainingMonthlyBudget: number;
}

export interface DashboardMetrics {
  todayExpense: number;
  todayCount: number;
  thisWeekExpense: number;
  thisMonthExpense: number;
  currentMonthBudget: number;
  remainingBudget: number;
  budgetUsedPercent: number;
  topSpendingCategory: {
    id: string;
    name: string;
    amount: number;
  } | null;
  latestTransactions: Expense[];
  pendingUpiCount: number;
}

export interface ParsedUpiTransaction {
  amount: number;
  merchant: string;
  upiReference?: string;
  paymentMethod: string;
  date: string;
  time: string;
  rawText: string;
  suggestedCategoryId?: string;
  suggestedCategoryName?: string;
  confidenceScore: number;
  isDuplicate: boolean;
  matchedExpenseId?: string;
}
