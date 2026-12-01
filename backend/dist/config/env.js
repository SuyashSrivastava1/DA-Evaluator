import dotenv from 'dotenv';
// Load .env file
dotenv.config();
export const config = {
    port: parseInt(process.env.PORT || '5000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    databaseUrl: process.env.DATABASE_URL || 'postgresql://vit_admin:vit_password_2025@localhost:5432/vit_assessment_db',
    firebase: {
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    // Allows testing & dev mode fallback when Firebase credentials are not yet configured in local environment
    allowDevAuthBypass: process.env.ALLOW_DEV_AUTH_BYPASS === 'true' || process.env.NODE_ENV !== 'production',
    adminEmails: (process.env.ADMIN_EMAILS || 'admin@vit.ac.in,dean.academics@vit.ac.in').split(',').map(e => e.trim().toLowerCase()),
};
