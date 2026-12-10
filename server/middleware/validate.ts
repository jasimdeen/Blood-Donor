import type { NextFunction, Request, Response } from 'express';
import { validationResult } from 'express-validator';

export function handleValidationErrors(req: Request, res: Response, next: NextFunction) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      error: errors.array()[0]?.msg || 'Validation failed',
      details: errors.array().map((e) => ({
        field: 'path' in e ? e.path : 'input',
        message: e.msg,
      })),
    });
    return;
  }
  next();
}
