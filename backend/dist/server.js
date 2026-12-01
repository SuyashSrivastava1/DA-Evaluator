import { createApp } from './app.js';
import { config } from './config/env.js';
import { checkDbConnection } from './config/db.js';
import { runMigrations } from './db/migrate.js';
async function bootstrap() {
    const app = createApp();
    // Test database connection and optionally run schema migrations
    const isDbReady = await checkDbConnection();
    if (isDbReady) {
        try {
            await runMigrations();
        }
        catch (migErr) {
            console.warn('[Bootstrap] Automatic migration attempt completed with notice:', migErr.message);
        }
    }
    else {
        console.warn('[Bootstrap] Database is currently offline. Server will start and accept requests, but DB operations will fail until PostgreSQL is running.');
    }
    app.listen(config.port, () => {
        console.log('====================================================');
        console.log(`🚀 VIT AI Academic Assessment API Server running`);
        console.log(`📡 URL: http://localhost:${config.port}`);
        console.log(`⚙️  Environment: ${config.nodeEnv}`);
        console.log(`🛡️  Dev Auth Bypass: ${config.allowDevAuthBypass ? 'ENABLED' : 'DISABLED'}`);
        console.log('====================================================');
    });
}
bootstrap().catch((err) => {
    console.error('[Bootstrap] Fatal startup error:', err);
    process.exit(1);
});
