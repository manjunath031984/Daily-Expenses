import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.js';
import { dbStore } from '../db/store.js';

const JWT_SECRET = process.env.JWT_SECRET || 'daily-expenses-secret-jwt-key-2026-production';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

export function authenticateToken(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return next(new AppError('Access token is missing or invalid', 401, 'UNAUTHORIZED'));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; name: string };
    const user = dbStore.findUserById(decoded.id);
    if (!user) {
      return next(new AppError('User account associated with this token no longer exists', 401, 'UNAUTHORIZED'));
    }
    req.user = {
      id: user.id,
      email: user.email,
      name: user.name
    };
    next();
  } catch (err: any) {
    return next(new AppError('Invalid or expired authentication token', 401, 'INVALID_TOKEN'));
  }
}

// Simple in-memory sliding window rate limiter
const requestCounts = new Map<string, { count: number; resetTime: number }>();

export function rateLimiter(limit = 100, windowMs = 15 * 60 * 1000) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = requestCounts.get(ip);

    if (!record || now > record.resetTime) {
      requestCounts.set(ip, { count: 1, resetTime: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > limit) {
      return next(new AppError('Too many requests. Please try again later.', 429, 'RATE_LIMIT_EXCEEDED'));
    }

    next();
  };
}
