import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/db.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export async function runMigrations() {
    console.log('[Migration] Starting database migration...');
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
        throw new Error(`Schema file not found at: ${schemaPath}`);
    }
    const sql = fs.readFileSync(schemaPath, 'utf8');
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');
        console.log('[Migration] Database schema migrated successfully.');
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('[Migration] Failed to execute migration:', error.message);
        throw error;
    }
    finally {
        client.release();
    }
}
// Allow standalone execution
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    runMigrations()
        .then(() => {
        console.log('[Migration] Done.');
        process.exit(0);
    })
        .catch((err) => {
        console.error('[Migration] Migration process exited with error:', err);
        process.exit(1);
    });
}
