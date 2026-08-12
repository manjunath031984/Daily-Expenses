import crypto from 'crypto';
import { Expense, ExpenseSource, ExpenseStatus } from '../../types.js';
import { dbStore } from '../db/store.js';
import { AppError } from '../middleware/error.js';
import { BudgetService } from './budgetService.js';

export interface ExpenseFilter {
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  merchant?: string;
  minAmount?: number;
  maxAmount?: number;
  source?: ExpenseSource;
  status?: ExpenseStatus;
  search?: string;
  sortBy?: 'newest' | 'oldest' | 'highest' | 'lowest';
  page?: number;
  limit?: number;
}

export class ExpenseService {
  public static createExpense(userId: string, data: {
    amount: number;
    currency?: string;
    date: string;
    time: string;
    merchant: string;
    upiReference?: string;
    paymentMethod?: string;
    categoryId: string;
    subcategory?: string;
    notes?: string;
    source?: ExpenseSource;
    status?: ExpenseStatus;
    rawNotificationText?: string;
  }): { expense: Expense; isDuplicate: boolean; duplicateExpenseId?: string } {
    if (!data.amount || data.amount <= 0) {
      throw new AppError('Expense amount must be greater than zero', 400, 'INVALID_AMOUNT');
    }
    if (!data.merchant || data.merchant.trim().length === 0) {
      throw new AppError('Merchant name is required', 400, 'INVALID_MERCHANT');
    }
    if (!data.date) {
      throw new AppError('Expense date is required', 400, 'INVALID_DATE');
    }

    // Duplicate detection check
    const duplicate = dbStore.findDuplicateExpense(userId, data.upiReference, data.amount, data.merchant, data.date);
    if (duplicate && data.source === 'UPI_NOTIFICATION') {
      return { expense: duplicate, isDuplicate: true, duplicateExpenseId: duplicate.id };
    }

    const categories = dbStore.getCategoriesForUser(userId);
    const category = categories.find(c => c.id === data.categoryId);

    const now = new Date().toISOString();
    const expense: Expense = {
      id: `exp_${crypto.randomUUID()}`,
      userId,
      amount: data.amount,
      currency: data.currency || process.env.DEFAULT_CURRENCY || 'INR',
      date: data.date,
      time: data.time || '12:00',
      merchant: data.merchant.trim(),
      upiReference: data.upiReference ? data.upiReference.trim() : undefined,
      paymentMethod: data.paymentMethod || 'UPI',
      categoryId: data.categoryId,
      categoryName: category?.name || 'Other',
      categoryColor: category?.color || '#94A3B8',
      categoryIcon: category?.icon || 'HelpCircle',
      subcategory: data.subcategory,
      notes: data.notes,
      source: data.source || 'MANUAL',
      status: data.status || 'CONFIRMED',
      rawNotificationText: data.rawNotificationText,
      createdAt: now,
      updatedAt: now
    };

    const saved = dbStore.createExpense(expense);

    // Save/Remember category rule for merchant
    if (data.merchant && data.categoryId) {
      dbStore.setMerchantRule(userId, data.merchant, data.categoryId);
    }

    // Check budget threshold alerts
    BudgetService.checkBudgetThresholds(userId, data.date);

    dbStore.logAudit(userId, 'EXPENSE_CREATED', { expenseId: saved.id, amount: saved.amount, merchant: saved.merchant });

    return { expense: saved, isDuplicate: false };
  }

  public static getExpenses(userId: string, filter: ExpenseFilter = {}): { expenses: Expense[]; total: number; page: number; totalPages: number } {
    let items = dbStore.getExpensesForUser(userId);

    // Filter by search query
    if (filter.search && filter.search.trim().length > 0) {
      const query = filter.search.toLowerCase().trim();
      items = items.filter(e =>
        e.merchant.toLowerCase().includes(query) ||
        (e.categoryName && e.categoryName.toLowerCase().includes(query)) ||
        (e.notes && e.notes.toLowerCase().includes(query)) ||
        (e.upiReference && e.upiReference.toLowerCase().includes(query)) ||
        e.amount.toString().includes(query)
      );
    }

    if (filter.startDate) {
      items = items.filter(e => e.date >= filter.startDate!);
    }

    if (filter.endDate) {
      items = items.filter(e => e.date <= filter.endDate!);
    }

    if (filter.categoryId) {
      items = items.filter(e => e.categoryId === filter.categoryId);
    }

    if (filter.merchant) {
      items = items.filter(e => e.merchant.toLowerCase().includes(filter.merchant!.toLowerCase()));
    }

    if (filter.minAmount !== undefined) {
      items = items.filter(e => e.amount >= filter.minAmount!);
    }

    if (filter.maxAmount !== undefined) {
      items = items.filter(e => e.amount <= filter.maxAmount!);
    }

    if (filter.source) {
      items = items.filter(e => e.source === filter.source);
    }

    if (filter.status) {
      items = items.filter(e => e.status === filter.status);
    } else {
      // By default exclude DISCARDED items unless explicitly queried
      items = items.filter(e => e.status !== 'DISCARDED');
    }

    // Sort
    const sortBy = filter.sortBy || 'newest';
    items.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime();
      } else if (sortBy === 'oldest') {
        return new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime();
      } else if (sortBy === 'highest') {
        return b.amount - a.amount;
      } else if (sortBy === 'lowest') {
        return a.amount - b.amount;
      }
      return 0;
    });

    const page = filter.page && filter.page > 0 ? filter.page : 1;
    const limit = filter.limit && filter.limit > 0 ? filter.limit : 50;
    const total = items.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedItems = items.slice(startIndex, startIndex + limit);

    return { expenses: paginatedItems, total, page, totalPages };
  }

  public static updateExpense(userId: string, id: string, updates: Partial<Expense>): Expense {
    const existing = dbStore.findExpenseById(id, userId);
    if (!existing) {
      throw new AppError('Expense record not found', 404, 'EXPENSE_NOT_FOUND');
    }

    if (updates.categoryId && updates.categoryId !== existing.categoryId) {
      const categories = dbStore.getCategoriesForUser(userId);
      const category = categories.find(c => c.id === updates.categoryId);
      if (category) {
        updates.categoryName = category.name;
        updates.categoryColor = category.color;
        updates.categoryIcon = category.icon;
      }
      // Learn user correction
      dbStore.setMerchantRule(userId, existing.merchant, updates.categoryId);
    }

    const updated = dbStore.updateExpense(id, userId, updates);
    if (!updated) {
      throw new AppError('Failed to update expense', 500, 'UPDATE_FAILED');
    }

    BudgetService.checkBudgetThresholds(userId, updated.date);
    dbStore.logAudit(userId, 'EXPENSE_UPDATED', { expenseId: id });
    return updated;
  }

  public static deleteExpense(userId: string, id: string): boolean {
    const existing = dbStore.findExpenseById(id, userId);
    if (!existing) {
      throw new AppError('Expense record not found', 404, 'EXPENSE_NOT_FOUND');
    }

    const deleted = dbStore.deleteExpense(id, userId);
    if (deleted) {
      BudgetService.checkBudgetThresholds(userId, existing.date);
      dbStore.logAudit(userId, 'EXPENSE_DELETED', { expenseId: id });
    }
    return deleted;
  }
}
