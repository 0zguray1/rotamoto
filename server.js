// Developed by 0zguray
const http = require('http');
const fs = require('fs');
const path = require('path');

try {
    require('dotenv').config({ path: path.resolve(__dirname, '.env') });
} catch (e) {
    // dotenv yüklenmezse ortam değişkenleri doğrudan process.env'den okunur
}

const { checkDbHealth } = require('./backend/db');
const { handleApiRequest } = require('./backend/api');

const PORT = Number(process.env.PORT || 8080);
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.gpx': 'application/gpx+xml; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2'
};

const server = http.createServer(async (req, res) => {
    try {
        const rawUrl = req.url || '/';
        if (rawUrl === '/api' || rawUrl.startsWith('/api/') || rawUrl.startsWith('/api?')) {
            await handleApiRequest(req, res);
            return;
        }

        const cleanPath = decodeURIComponent(rawUrl.split('?')[0]);
        let reqPath = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
        const resolved = path.resolve(PUBLIC_DIR, reqPath);

        // Path traversal koruması
        if (!resolved.startsWith(PUBLIC_DIR)) {
            res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('403 Forbidden');
            return;
        }

        fs.stat(resolved, (statErr, stats) => {
            let targetFile = (!statErr && stats.isDirectory())
                ? path.join(resolved, 'index.html')
                : resolved;
            if (statErr && !path.extname(resolved) && fs.existsSync(resolved + '.html')) {
                targetFile = resolved + '.html';
            }

            fs.readFile(targetFile, (err, content) => {
                if (err) {
                    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
                    res.end('404 Not Found');
                    return;
                }
                const ext = path.extname(targetFile).toLowerCase();
                res.writeHead(200, {
                    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
                    'X-Content-Type-Options': 'nosniff'
                });
                res.end(content);
            });
        });
    } catch (err) {
        console.error('[RotaMoto Server Error]', err);
        if (!res.headersSent) {
            res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('500 Internal Server Error');
        }
    }
});

if (require.main === module) {
    server.listen(PORT, async () => {
        const health = await checkDbHealth();
        console.log(`\n============================================`);
        console.log(`  RotaMoto Server Calisiyor: http://localhost:${PORT}`);
        if (health.connected) {
            console.log(`  PostgreSQL Durumu       : BAGLI (v${health.version || 'OK'})`);
        } else {
            console.log(`  PostgreSQL Durumu       : HAZIR DEGIL (${health.reason})`);
            console.log(`  Not: Statik frontend aktif. Veritabani baglantisi icin KURULUM-REHBERI.md adimlarini izleyin.`);
        }
        console.log(`============================================\n`);
    });
}

module.exports = server;
