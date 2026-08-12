import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { dbStore } from '../db/store.js';
import { User } from '../../types.js';
import { AppError } from '../middleware/error.js';

const JWT_SECRET = process.env.JWT_SECRET || 'daily-expenses-secret-jwt-key-2026-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export class AuthService {
  public static async register(name: string, email: string, password: string, mobileNumber?: string): Promise<{ user: User; token: string }> {
    const existing = dbStore.findUserByEmail(email);
    if (existing) {
      throw new AppError('An account with this email address already exists', 400, 'USER_EXISTS');
    }

    if (!password || password.length < 6) {
      throw new AppError('Password must be at least 6 characters long', 400, 'WEAK_PASSWORD');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const userId = `usr_${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    const user: User & { passwordHash: string } = {
      id: userId,
      name,
      email,
      mobileNumber,
      currency: process.env.DEFAULT_CURRENCY || 'INR',
      timezone: process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
      passwordHash,
      createdAt: now,
      updatedAt: now
    };

    dbStore.createUser(user);
    dbStore.logAudit(userId, 'USER_REGISTERED', { email });

    const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as any });

    const { passwordHash: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
  }

  public static async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const user = dbStore.findUserByEmail(email);
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      dbStore.logAudit(user.id, 'LOGIN_FAILED', { email });
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    dbStore.logAudit(user.id, 'USER_LOGGED_IN', { email });

    const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as any });

    const { passwordHash: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
  }

  public static async updateProfile(userId: string, updates: { name?: string; mobileNumber?: string; currency?: string; timezone?: string }): Promise<User> {
    const updated = dbStore.updateUser(userId, updates);
    if (!updated) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    dbStore.logAudit(userId, 'PROFILE_UPDATED', updates);
    const { passwordHash: _, ...userWithoutPassword } = updated;
    return userWithoutPassword;
  }

  public static async changePassword(userId: string, currentPass: string, newPass: string): Promise<void> {
    const user = dbStore.findUserById(userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const isMatch = await bcrypt.compare(currentPass, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Current password does not match', 400, 'INCORRECT_PASSWORD');
    }

    if (!newPass || newPass.length < 6) {
      throw new AppError('New password must be at least 6 characters long', 400, 'WEAK_PASSWORD');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPass, salt);

    dbStore.updateUser(userId, { passwordHash });
    dbStore.logAudit(userId, 'PASSWORD_CHANGED');
  }
}
