import { Router } from 'express';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth.js';
import { AuthService } from '../services/authService.js';
import { ExpenseService } from '../services/expenseService.js';
import { UpiParserService } from '../services/upiParserService.js';
import { BudgetService } from '../services/budgetService.js';
import { ReportService } from '../services/reportService.js';
import { NotificationService } from '../services/notificationService.js';
import { dbStore, DEFAULT_CATEGORIES } from '../db/store.js';
import { AppError } from '../middleware/error.js';

export const apiRouter = Router();

// ==========================================
// 1. AUTHENTICATION & USER PROFILE
// ==========================================

apiRouter.post('/auth/register', async (req, res, next) => {
  try {
    const { name, email, password, mobileNumber } = req.body;
    if (!name || !email || !password) {
      throw new AppError('Name, email, and password are required', 400, 'VALIDATION_ERROR');
    }
    const result = await AuthService.register(name, email, password, mobileNumber);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
    }
    const result = await AuthService.login(email, password);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/auth/me', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const user = dbStore.findUserById(req.user!.id);
    if (!user) throw new AppError('User not found', 404);
    const { passwordHash: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (err) {
    next(err);
  }
});

apiRouter.put('/auth/profile', authenticateToken, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { name, mobileNumber, currency, timezone } = req.body;
    const updated = await AuthService.updateProfile(req.user!.id, { name, mobileNumber, currency, timezone });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/auth/change-password', authenticateToken, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      throw new AppError('Current and new password are required', 400);
    }
    await AuthService.changePassword(req.user!.id, currentPassword, newPassword);
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

apiRouter.delete('/auth/account', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    dbStore.deleteUser(req.user!.id);
    res.json({ message: 'Account and associated data deleted securely' });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 2. EXPENSES & UPI PARSING
// ==========================================

apiRouter.get('/expenses', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const { startDate, endDate, categoryId, merchant, minAmount, maxAmount, source, status, search, sortBy, page, limit } = req.query;
    const result = ExpenseService.getExpenses(req.user!.id, {
      startDate: startDate as string,
      endDate: endDate as string,
      categoryId: categoryId as string,
      merchant: merchant as string,
      minAmount: minAmount ? parseFloat(minAmount as string) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount as string) : undefined,
      source: source as any,
      status: status as any,
      search: search as string,
      sortBy: sortBy as any,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 50
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/expenses', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const result = ExpenseService.createExpense(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/expenses/parse-upi', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const { rawText } = req.body;
    if (!rawText || typeof rawText !== 'string') {
      throw new AppError('rawText string is required', 400);
    }
    const parsed = UpiParserService.parseNotificationText(rawText, req.user!.id);
    res.json(parsed);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/expenses/:id', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const item = dbStore.findExpenseById(req.params.id, req.user!.id);
    if (!item) throw new AppError('Expense not found', 404);
    res.json(item);
  } catch (err) {
    next(err);
  }
});

apiRouter.put('/expenses/:id', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const updated = ExpenseService.updateExpense(req.user!.id, req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

apiRouter.delete('/expenses/:id', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    ExpenseService.deleteExpense(req.user!.id, req.params.id);
    res.json({ message: 'Expense deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 3. CATEGORIES
// ==========================================

apiRouter.get('/categories', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const categories = dbStore.getCategoriesForUser(req.user!.id);
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/categories', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const { name, icon, color } = req.body;
    if (!name) throw new AppError('Category name is required', 400);
    const cat = dbStore.createCategory({
      id: `cat_custom_${Date.now()}`,
      userId: req.user!.id,
      name,
      icon: icon || 'Tag',
      color: color || '#6B7280',
      isCustom: true
    });
    res.status(201).json(cat);
  } catch (err) {
    next(err);
  }
});

apiRouter.delete('/categories/:id', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const deleted = dbStore.deleteCategory(req.params.id, req.user!.id);
    if (!deleted) throw new AppError('Custom category not found or cannot be deleted', 400);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 4. BUDGETS
// ==========================================

apiRouter.get('/budgets', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const month = (req.query.month as string) || new Date().toISOString().substring(0, 7);
    const budget = BudgetService.getBudget(req.user!.id, month);
    res.json(budget);
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/budgets', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const { month, overallAmount, categoryBudgets, warningThresholdPercent, criticalThresholdPercent } = req.body;
    const targetMonth = month || new Date().toISOString().substring(0, 7);
    const budget = BudgetService.updateBudget(req.user!.id, targetMonth, {
      overallAmount,
      categoryBudgets,
      warningThresholdPercent,
      criticalThresholdPercent
    });
    res.json(budget);
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 5. DASHBOARD & REPORTS
// ==========================================

apiRouter.get('/dashboard', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const metrics = ReportService.getDashboardMetrics(req.user!.id);
    res.json(metrics);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/reports/daily', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const dateStr = req.query.date as string;
    const summary = ReportService.getDailyReport(req.user!.id, dateStr);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/reports/monthly', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const monthStr = req.query.month as string;
    const report = ReportService.getMonthlyReport(req.user!.id, monthStr);
    res.json(report);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/reports/export/csv', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const csv = ReportService.generateCSVExport(req.user!.id, startDate as string, endDate as string);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=expenses_${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 6. NOTIFICATIONS
// ==========================================

apiRouter.get('/notifications', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const notifs = NotificationService.getUserNotifications(req.user!.id);
    res.json(notifs);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/notifications/preferences', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const prefs = NotificationService.getPreferences(req.user!.id);
    res.json(prefs);
  } catch (err) {
    next(err);
  }
});

apiRouter.put('/notifications/preferences', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const prefs = NotificationService.updatePreferences(req.user!.id, req.body);
    res.json(prefs);
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/notifications/read', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const { notificationId, markAll } = req.body;
    if (markAll) {
      NotificationService.markAllAsRead(req.user!.id);
    } else if (notificationId) {
      NotificationService.markAsRead(notificationId, req.user!.id);
    }
    res.json({ message: 'Notifications updated' });
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/notifications/dispatch-daily', authenticateToken, (req: AuthenticatedRequest, res, next) => {
  try {
    const notif = NotificationService.dispatchDailySummaryNotification(req.user!.id);
    res.json({ message: 'Daily notification dispatched', notification: notif });
  } catch (err) {
    next(err);
  }
});
