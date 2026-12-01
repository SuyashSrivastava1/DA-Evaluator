import { ZodError } from 'zod';
import { config } from '../config/env.js';
export function errorHandler(err, req, res, next) {
    console.error('[Error Handler]', err);
    // Zod validation errors
    if (err instanceof ZodError) {
        res.status(400).json({
            success: false,
            error: 'Validation failed',
            issues: err.errors.map(e => ({
                path: e.path.join('.'),
                message: e.message,
            })),
        });
        return;
    }
    // PostgreSQL Unique Constraint Violation
    if (err.code === '23505') {
        res.status(409).json({
            success: false,
            error: 'Conflict: Record with matching unique key already exists',
            detail: err.detail,
        });
        return;
    }
    // PostgreSQL Foreign Key Violation
    if (err.code === '23503') {
        res.status(400).json({
            success: false,
            error: 'Foreign key constraint violation: referenced entity does not exist',
            detail: err.detail,
        });
        return;
    }
    const statusCode = err.status || err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        error: err.message || 'Internal Server Error',
        ...(config.nodeEnv === 'development' && { stack: err.stack }),
    });
}
export function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        error: `Route not found: ${req.method} ${req.originalUrl}`,
    });
}
