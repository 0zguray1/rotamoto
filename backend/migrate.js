// Developed by 0zguray
const fs = require('fs');
const path = require('path');
const { withTransaction, query, checkDbHealth } = require('./db');

async function runMigrations() {
    const health = await checkDbHealth();
    if (!health.connected) {
        throw new Error(`PostgreSQL bağlantısı kurulamadı: ${health.reason}`);
    }

    const migrationsDir = path.resolve(__dirname, '..', 'db', 'migrations');
    const files = fs.readdirSync(migrationsDir)
        .filter(f => f.endsWith('.sql'))
        .sort();

    await query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version VARCHAR(64) PRIMARY KEY,
            applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    const appliedRes = await query('SELECT version FROM schema_migrations');
    const appliedSet = new Set(appliedRes.rows.map(r => r.version));

    const executed = [];
    for (const file of files) {
        if (appliedSet.has(file)) continue;
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        await withTransaction(async (client) => {
            await client.query(sql);
            await client.query(
                'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
                [file]
            );
        });
        executed.push(file);
    }

    return executed;
}

if (require.main === module) {
    runMigrations()
        .then((list) => {
            console.log(list.length
                ? `✅ Uygulanan migration dosyaları: ${list.join(', ')}`
                : '✅ Tüm veritabanı migration dosyaları zaten güncel.');
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Migration hatası:', err.message);
            process.exit(1);
        });
}

module.exports = { runMigrations };
