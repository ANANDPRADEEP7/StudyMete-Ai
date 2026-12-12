# StudyMate AI — Installation & Production Deployment Guide

---

## 1. Local Development Installation

### Prerequisites
- **PHP** `>= 8.3` (tested on `PHP 8.5.13`) with extensions: `pdo_mysql`, `mysqli`, `mbstring`, `openssl`, `curl`, `zip`, `bcmath`, `fileinfo`, `xml`
- **Composer** `>= 2.x` (tested on `2.11.4`)
- **Node.js** `>= 20.x` & **npm** (tested on Node `v24.12.0`, npm `11.6.2`)
- **MySQL 8.0+** or **MariaDB 10.6+** (tested on `10.11.19-MariaDB` via XAMPP)

### Step 1: Create the MySQL Database
```sql
CREATE DATABASE IF NOT EXISTS studymate_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 2: Configure & Start the Backend (`backend/`)
```powershell
cd "backend"
composer install
copy .env.example .env
php artisan key:generate
php artisan storage:link
```

Update `backend/.env` with your MySQL credentials, frontend URL, and server-side AI API key:
```env
APP_NAME="StudyMate AI"
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=studymate_ai
DB_USERNAME=root
DB_PASSWORD=

AI_PROVIDER=gemini
AI_API_KEY=your_gemini_or_openai_key_here
AI_MODEL=gemini-2.5-flash
```

Run database migrations and start Laravel:
```powershell
php artisan migrate
php artisan serve
```

Optional local scheduler worker:
```powershell
php artisan schedule:work
```

### Step 3: Configure & Start the Frontend (`frontend/`)
```powershell
cd "frontend"
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 2. Production Hosting Requirements & Architecture

### Deployment Topology
- **Frontend (`app.your-domain.com`)**: Static hosting (Nginx, Apache, Vercel, Cloudflare Pages, or Netlify) serving `frontend/dist/` over HTTPS with SPA fallback routing to `index.html`.
- **Backend (`api.your-domain.com`)**: Linux VPS / cloud host running PHP 8.3+ (`php-fpm`), Nginx or Apache (`mod_rewrite`), Composer, MySQL 8.0+ / MariaDB 10.6+, HTTPS TLS certificates, and Cron.
- **Document Root Isolation**: Point the backend web server document root strictly to `backend/public` so `.env`, `storage/`, and `vendor/` are never web-accessible.

### Included Deployment Artifacts
- `backend/.env.production.example` — Production Laravel environment template (`APP_DEBUG=false`, `CORS_ALLOWED_ORIGINS`, `TRUSTED_PROXIES`, `SESSION_ENCRYPT=true`, `SESSION_SECURE_COOKIE=true`, server-side `AI_API_KEY`).
- `frontend/.env.production.example` — Production Vite environment template (`VITE_API_BASE_URL=https://api.your-domain.com`).
- `frontend/public/.htaccess` — Apache SPA rewrite & security/cache headers (copied automatically into `frontend/dist/.htaccess` during `npm run build`).
- `frontend/vercel.json` — Vercel build, immutable asset caching, security headers, and SPA rewrites.
- `deploy/nginx-backend.conf` — Production Nginx virtual host for Laravel (`https://api.your-domain.com`) with HTTP-to-HTTPS redirect, HSTS, dotfile denial, and storage PHP execution block.
- `deploy/nginx-frontend.conf` — Production Nginx virtual host for React (`https://app.your-domain.com`) with HTTP-to-HTTPS redirect, HSTS, gzip, asset caching, and SPA fallback.
- `deploy/php-production.ini` — Recommended production PHP/OPcache overrides (`expose_php = Off`, `display_errors = Off`, secure session cookies).
- `deploy/deploy-backend.sh` — Idempotent Linux deploy script (maintenance mode, `composer install --no-dev`, `storage:link`, permissions, `migrate --force`, cache rebuild, `queue:restart`).
- `deploy/studymate-scheduler.cron` — Cron entries for Laravel Scheduler (`* * * * *`) and daily automated MySQL backups (`02:30 UTC`).
- `deploy/backup-db.sh` & `deploy/backup-db.ps1` — Encrypted/permission-restricted compressed MySQL backup scripts with 14-day retention.

---

## 3. Step-by-Step Production Deployment

### Step 1: Provision Production MySQL Database & Least-Privilege User
On your MySQL/MariaDB server (never use `root` without a password in production):
```sql
CREATE DATABASE IF NOT EXISTS studymate_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'studymate_user'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_STRONG_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, REFERENCES, LOCK TABLES
  ON studymate_ai.* TO 'studymate_user'@'127.0.0.1';
FLUSH PRIVILEGES;
```

### Step 2: Configure Production Environment Variables (Secrets Stay Off Git)
On the backend server:
```bash
cd /var/www/studymate-ai/backend
cp .env.production.example .env
chmod 600 .env
```
Edit `backend/.env` and set real secrets and domains:
- `APP_ENV=production` and `APP_DEBUG=false`
- `APP_URL=https://api.your-domain.com`
- `FRONTEND_URL=https://app.your-domain.com`
- `CORS_ALLOWED_ORIGINS=https://app.your-domain.com`
- `SANCTUM_STATEFUL_DOMAINS=app.your-domain.com`
- `TRUSTED_PROXIES=*` (or your load balancer / Cloudflare proxy IP list)
- `SESSION_SECURE_COOKIE=true`, `SESSION_ENCRYPT=true`, `SESSION_DOMAIN=.your-domain.com`
- `DB_DATABASE=studymate_ai`, `DB_USERNAME=studymate_user`, `DB_PASSWORD=...`
- `MAIL_*` SMTP credentials (required for password-reset emails)
- `AI_PROVIDER` (`gemini` or `openai`) and server-side `AI_API_KEY` (never placed in `frontend/.env*`)

Generate an application key if `APP_KEY` is blank:
```bash
php artisan key:generate --force
```

> Note: `AppServiceProvider` automatically forces HTTPS URL generation (`URL::forceScheme('https')`) whenever `APP_ENV=production`, and `config/cors.php` excludes localhost origins outside `local`/`testing`.

### Step 3: Deploy the Laravel Backend
Run the deployment script (or execute its steps manually):
```bash
chmod +x /var/www/studymate-ai/deploy/deploy-backend.sh
APP_DIR=/var/www/studymate-ai /var/www/studymate-ai/deploy/deploy-backend.sh
```
This installs `--no-dev` dependencies, runs `php artisan storage:link`, sets `chmod -R 775 storage bootstrap/cache`, executes `php artisan migrate --force`, caches `config`/`route`/`view`, and restarts queue workers.

### Step 4: Configure PHP, Nginx/Apache, and HTTPS
1. Install PHP production overrides:
   ```bash
   sudo cp /var/www/studymate-ai/deploy/php-production.ini /etc/php/8.4/fpm/conf.d/99-studymate.ini
   sudo systemctl restart php8.4-fpm
   ```
2. Configure Nginx virtual hosts (`deploy/nginx-backend.conf` and `deploy/nginx-frontend.conf`) with your real domain names, obtain TLS certificates via Certbot (`certbot --nginx -d api.your-domain.com -d app.your-domain.com`), test (`sudo nginx -t`), and reload (`sudo systemctl reload nginx`).
   *(If deploying Laravel under Apache instead of Nginx, `backend/public/.htaccess` already provides URL rewriting and Authorization header forwarding.)*

### Step 5: Build & Deploy the React Frontend
On your build machine or CI pipeline:
```bash
cd frontend
cp .env.production.example .env.production
# Set VITE_API_BASE_URL=https://api.your-domain.com inside frontend/.env.production
npm ci
npm run build
```
Deploy `frontend/dist/` to your frontend host:
- **Nginx**: Copy `frontend/dist/*` to `/var/www/studymate-ai/frontend/dist/` using `deploy/nginx-frontend.conf`.
- **Apache**: `frontend/dist/.htaccess` is already included by Vite (`frontend/public/.htaccess`) for SPA fallback and security headers.
- **Vercel**: Point project root to `frontend/`; `frontend/vercel.json` handles build output, SPA rewrites, security headers, and immutable asset caching. Set `VITE_API_BASE_URL` in Vercel Project Environment Variables.

### Step 6: Configure Laravel Scheduler & Automated MySQL Backups
Make the backup script executable and register cron jobs from `deploy/studymate-scheduler.cron`:
```bash
chmod +x /var/www/studymate-ai/deploy/backup-db.sh
crontab -e
```
Add:
```cron
* * * * * cd /var/www/studymate-ai/backend && php artisan schedule:run >> /dev/null 2>&1
30 2 * * * /var/www/studymate-ai/deploy/backup-db.sh >> /var/log/studymate-backup.log 2>&1
```
- `schedule:run` triggers `study:generate-notifications` every 15 minutes (`routes/console.php`).
- `backup-db.sh` creates `0600`-permissioned gzipped `mysqldump` archives in `/var/backups/studymate-ai` (using `MYSQL_PWD` internally so credentials never appear in `ps` output) and prunes backups older than 14 days.
- On Windows servers / local XAMPP backups, run `deploy/backup-db.ps1` manually or via Windows Task Scheduler.

---

## 4. Post-Deployment Verification Checklist

Run these live checks immediately after deploying to production:

1. **Health & DB Connectivity**
   ```bash
   curl -i https://api.your-domain.com/api/v1/health
   ```
   Verify `HTTP/2 200`, `"success": true`, `"data.status": "ok"`, and `"data.database.connected": true`.

2. **Debug Mode Disabled (`APP_DEBUG=false`)**
   ```bash
   curl -i https://api.your-domain.com/api/v1/nonexistent-route
   ```
   Verify `HTTP/2 404` JSON response with no stack trace, file path, or environment details.

3. **HTTPS Redirect & Security Headers**
   ```bash
   curl -I http://api.your-domain.com/api/v1/health
   curl -I https://app.your-domain.com/
   ```
   Verify HTTP redirects (`301`) to HTTPS and responses include `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, and `X-Frame-Options`.

4. **End-to-End Authenticated Browser Flow**
   - Open `https://app.your-domain.com/register`, create a test student account, verify redirect to Dashboard.
   - Verify browser DevTools Network tab sends requests to `https://api.your-domain.com/api/v1/...` with `200`/`201` responses and zero CORS errors.
   - Test creating a Subject, Task, Study Session, and AI Study Plan / AI Assistant prompt (confirming server-side `AI_API_KEY` works and is absent from `frontend/dist` JS bundles).
   - Hard-refresh a nested route such as `https://app.your-domain.com/dashboard` or `/ai-planner` to confirm SPA fallback returns `200`.
   - Test Logout and delete your temporary smoke-test account if needed.

5. **Scheduler & Backup Verification**
   ```bash
   cd /var/www/studymate-ai/backend && php artisan schedule:list
   /var/www/studymate-ai/deploy/backup-db.sh
   ```
   Confirm `study:generate-notifications` is listed (`*/15 * * * *`) and a non-empty `.sql.gz` dump is written with `600` permissions.
