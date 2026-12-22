// Developed by 0zguray
const { Pool } = require('pg');
const path = require('path');

try {
    require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
} catch (e) {
    // dotenv opsiyonel geri dönüş
}

let activePool = null;
let lastDbError = null;

function hasDbEnvConfig() {
    return Boolean(
        process.env.DATABASE_URL ||
        (process.env.PGHOST && process.env.PGDATABASE && process.env.PGUSER)
    );
}

function buildPoolConfig() {
    const sslEnabled = String(process.env.PGSSL || '').toLowerCase() === 'true';
    const base = {
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 4000
    };
    if (sslEnabled) {
        base.ssl = { rejectUnauthorized: false };
    }
    if (process.env.DATABASE_URL) {
        return { ...base, connectionString: process.env.DATABASE_URL };
    }
    return {
        ...base,
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT || 5432),
        database: process.env.PGDATABASE || 'rotamoto',
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || ''
    };
}

function getPool() {
    if (!activePool && hasDbEnvConfig()) {
        activePool = new Pool(buildPoolConfig());
        activePool.on('error', (err) => {
            lastDbError = err.message;
        });
    }
    return activePool;
}

function setPoolForTesting(mockPool) {
    activePool = mockPool;
}

async function query(text, params = []) {
    const pool = getPool();
    if (!pool) {
        const err = new Error('DATABASE_NOT_CONFIGURED');
        err.code = 'DATABASE_NOT_CONFIGURED';
        throw err;
    }
    return pool.query(text, params);
}

async function withTransaction(workFn) {
    const pool = getPool();
    if (!pool) {
        const err = new Error('DATABASE_NOT_CONFIGURED');
        err.code = 'DATABASE_NOT_CONFIGURED';
        throw err;
    }
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await workFn(client);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        try { await client.query('ROLLBACK'); } catch (_) {}
        throw err;
    } finally {
        client.release();
    }
}

async function checkDbHealth() {
    if (!hasDbEnvConfig() && !activePool) {
        return { connected: false, latencyMs: null, reason: 'Ortam değişkenlerinde veritabanı bağlantı ayarı tanımlı değil.' };
    }
    const start = Date.now();
    try {
        const res = await query('SELECT 1 AS ok, NOW() AS server_time');
        const latencyMs = Date.now() - start;
        lastDbError = null;
        return {
            connected: true,
            latencyMs,
            serverTime: res.rows && res.rows[0] ? res.rows[0].server_time : null,
            reason: null
        };
    } catch (err) {
        lastDbError = err.message;
        return { connected: false, latencyMs: null, reason: 'PostgreSQL veritabanına erişilemiyor.' };
    }
}

module.exports = {
    hasDbEnvConfig,
    getPool,
    setPoolForTesting,
    query,
    withTransaction,
    checkDbHealth,
    getLastDbError: () => lastDbError
};
