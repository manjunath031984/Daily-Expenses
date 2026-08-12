import { User, Expense, Category, Budget, AppNotification, NotificationPreference, DashboardMetrics, DailyReportSummary, ParsedUpiTransaction } from '../types';

const API_BASE = '/api';

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('daily_expenses_token');
  }

  public setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('daily_expenses_token', token);
    } else {
      localStorage.removeItem('daily_expenses_token');
    }
  }

  public getToken() {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>)
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        this.setToken(null);
      }
      throw new Error(data.message || 'An unexpected error occurred');
    }

    return data as T;
  }

  // AUTH
  public async register(name: string, email: string, password: string, mobileNumber?: string) {
    const res = await this.request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, mobileNumber })
    });
    this.setToken(res.token);
    return res.user;
  }

  public async login(email: string, password: string) {
    const res = await this.request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setToken(res.token);
    return res.user;
  }

  public async getMe(): Promise<User> {
    return this.request<User>('/auth/me');
  }

  public async updateProfile(data: { name?: string; mobileNumber?: string; currency?: string; timezone?: string }) {
    return this.request<User>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  public async changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  }

  public async deleteAccount() {
    const res = await this.request<{ message: string }>('/auth/account', {
      method: 'DELETE'
    });
    this.setToken(null);
    return res;
  }

  // EXPENSES
  public async getExpenses(params: Record<string, any> = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request<{ expenses: Expense[]; total: number; page: number; totalPages: number }>(`/expenses?${query}`);
  }

  public async createExpense(data: Partial<Expense>) {
    return this.request<{ expense: Expense; isDuplicate: boolean; duplicateExpenseId?: string }>('/expenses', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  public async updateExpense(id: string, updates: Partial<Expense>) {
    return this.request<Expense>(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  public async deleteExpense(id: string) {
    return this.request<{ message: string }>(`/expenses/${id}`, {
      method: 'DELETE'
    });
  }

  public async parseUpi(rawText: string) {
    return this.request<ParsedUpiTransaction>('/expenses/parse-upi', {
      method: 'POST',
      body: JSON.stringify({ rawText })
    });
  }

  // CATEGORIES
  public async getCategories() {
    return this.request<Category[]>('/categories');
  }

  public async createCategory(data: { name: string; icon?: string; color?: string }) {
    return this.request<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  public async deleteCategory(id: string) {
    return this.request<{ message: string }>(`/categories/${id}`, {
      method: 'DELETE'
    });
  }

  // BUDGETS
  public async getBudget(month?: string) {
    const query = month ? `?month=${month}` : '';
    return this.request<Budget>(`/budgets${query}`);
  }

  public async updateBudget(data: { month?: string; overallAmount?: number; categoryBudgets?: Record<string, number>; warningThresholdPercent?: number; criticalThresholdPercent?: number }) {
    return this.request<Budget>('/budgets', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // DASHBOARD & REPORTS
  public async getDashboardMetrics() {
    return this.request<DashboardMetrics>('/dashboard');
  }

  public async getDailyReport(date?: string) {
    const query = date ? `?date=${date}` : '';
    return this.request<DailyReportSummary>(`/reports/daily${query}`);
  }

  public async getMonthlyReport(month?: string) {
    const query = month ? `?month=${month}` : '';
    return this.request<any>(`/reports/monthly${query}`);
  }

  public getCsvExportUrl(startDate?: string, endDate?: string) {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return `${API_BASE}/reports/export/csv?${params.toString()}`;
  }

  // NOTIFICATIONS
  public async getNotifications() {
    return this.request<AppNotification[]>('/notifications');
  }

  public async getNotificationPreferences() {
    return this.request<NotificationPreference>('/notifications/preferences');
  }

  public async updateNotificationPreferences(data: Partial<NotificationPreference>) {
    return this.request<NotificationPreference>('/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  public async markNotificationsRead(notificationId?: string, markAll = false) {
    return this.request<{ message: string }>('/notifications/read', {
      method: 'POST',
      body: JSON.stringify({ notificationId, markAll })
    });
  }

  public async dispatchDailyNotification() {
    return this.request<{ message: string; notification: AppNotification }>('/notifications/dispatch-daily', {
      method: 'POST'
    });
  }
}

export const api = new ApiClient();
