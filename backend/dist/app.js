import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
export function createApp() {
    const app = express();
    // CORS configuration
    app.use(cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (like mobile apps, curl, or server-to-server)
            if (!origin)
                return callback(null, true);
            // Allow localhost and specified CORS origin
            if (origin === config.corsOrigin ||
                origin.startsWith('http://localhost:') ||
                origin.startsWith('http://127.0.0.1:')) {
                return callback(null, true);
            }
            callback(null, true); // Permissive in development
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }));
    // Body parser middleware
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    // API v1 router
    app.use('/api/v1', apiRouter);
    // 404 Handler
    app.use(notFoundHandler);
    // Global Error Handler
    app.use(errorHandler);
    return app;
}
