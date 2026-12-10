import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';

export interface AuthenticatedAdminPayload {
  id: string;
  email: string;
  role: string;
}

export interface AuthenticatedRequest extends Request {
  admin?: AuthenticatedAdminPayload;
}

export function signAdminToken(payload: AuthenticatedAdminPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: '12h' });
}

export function verifyAdminToken(token: string): AuthenticatedAdminPayload {
  const decoded = jwt.verify(token, env.jwtSecret) as AuthenticatedAdminPayload;
  if (!decoded || typeof decoded.id !== 'string' || typeof decoded.email !== 'string') {
    throw new Error('Invalid token payload');
  }
  return decoded;
}

export function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing' });
    return;
  }

  try {
    req.admin = verifyAdminToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}
