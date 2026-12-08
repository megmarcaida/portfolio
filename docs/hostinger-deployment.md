# Deploy React and Laravel on Hostinger shared hosting

The frontend is static. The API runs through PHP requests, so a permanently running process is not required. Confirm that your plan provides PHP 8.3+ and the Laravel 12 extensions: Ctype, cURL, DOM, Fileinfo, Filter, Hash, Mbstring, OpenSSL, PCRE, PDO, Session, Tokenizer, and XML. Composer installation may also need Zip or archive extraction support. Composer can run on a compatible local machine if your plan has no SSH access.

## Option 1 — launch the frontend first

1. Leave `VITE_API_BASE_URL` empty. Run `npm ci` and `npm run build` in frontend.
2. Back up any existing website at the destination.
3. Upload the contents of `frontend/dist/` into your domain's `public_html/`, including the assets directory and favicon.
4. Enable HTTPS and open the domain. No Node process is needed.

This is a complete portfolio with functional email and LinkedIn contact links. The separately included API can be deployed later.

## Option 2 — frontend and API on the same domain

This layout keeps application source, dependencies, and environment secrets outside the public directory:

- domain-root/portfolio-api/ — the contents of backend/, including vendor after installation.
- domain-root/public_html/ — React build contents.
- domain-root/public_html/service/ — Laravel public entry files.

Do not upload the entire Laravel application under public_html. Do not expose vendor, .env, resources, storage, or Composer files.

### Prepare the backend

First install and test dependencies on a PHP-enabled development machine:

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
composer test
```

Use the supplied `composer.lock` for reproducible installation and keep it under version control. For the deployment copy, install only production dependencies using that lock:

```bash
composer install --no-dev --optimize-autoloader
```

Upload the contents of backend to domain-root/portfolio-api, including vendor, `composer.lock`, `resources/data/portfolio.json`, and the writable `storage` and `bootstrap/cache` directories. Exclude tests and phpunit.xml from the deployed copy if desired. Never copy the private uploaded CV. Do not upload locally generated config or route caches.

Set the production backend .env:

```dotenv
APP_NAME="Miguel Portfolio API"
APP_ENV=production
APP_KEY=YOUR_GENERATED_KEY
APP_DEBUG=false
APP_URL=https://your-domain.com/service
FRONTEND_URLS=https://your-domain.com
CACHE_STORE=file
LOG_CHANNEL=daily
LOG_LEVEL=warning
```

Use your actual domain and the generated application key. Do not use the placeholder key. `storage/framework/cache/data`, `storage/framework/sessions`, `storage/framework/views`, `storage/logs`, and `bootstrap/cache` must be writable by PHP; do not use blanket 777 permissions. The app uses file cache for rate limiting and daily rotating logs. No database migration is needed.

### Set up the public API entry

Create public_html/service. Copy backend/public/.htaccess to that directory, including its leading dot. Put this index.php in public_html/service:

```php
<?php
use Illuminate\Http\Request;
define('LARAVEL_START', microtime(true));
$base = dirname(__DIR__, 2).'/portfolio-api';
if (file_exists($maintenance = $base.'/storage/framework/maintenance.php')) {
    require $maintenance;
}
require $base.'/vendor/autoload.php';
(require_once $base.'/bootstrap/app.php')->handleRequest(Request::capture());
```

This relative path assumes exactly the directory layout above: from `public_html/service/index.php`, `dirname(__DIR__, 2)` resolves to `domain-root`, then `/portfolio-api` resolves to the private Laravel source. Adapt the path if your domain's layout is different. Retain backend/public/index.php unchanged in source control. Keep `service/.htaccess` so requests such as `/service/api/v1/portfolio` reach this entry point.

If you have SSH, run these from portfolio-api after setting production environment variables:

```bash
php artisan optimize:clear
php artisan config:cache
php artisan route:cache
```

If SSH is unavailable, leave configuration and route caches unbuilt. Do not upload caches generated with local paths or local environment values.

Open `https://your-domain.com/service/api/v1/health`; it should return JSON with status `ok`. Verify the profile and portfolio endpoints, an unknown project JSON 404, and rejection of writes. Confirm subdirectory routing on your actual Hostinger account before enabling API mode.

### Build the frontend with the API URL

Create frontend/.env.production.local on your local build machine:

```dotenv
VITE_API_BASE_URL=https://your-domain.com/service/api/v1
VITE_BASE_PATH=/
```

Run `npm run build`. Upload the contents of frontend/dist into public_html, preserving the service directory. The browser will use the API and fall back to bundled content if unavailable. Check your network panel to verify successful API responses; fallback should not be mistaken for proof the API is working.

## API subdomain alternative

If your plan lets you point an API subdomain's document root at `portfolio-api/public`, use that instead of copying public files. The unchanged `backend/public/index.php` resolves `../vendor` and `../bootstrap/app.php` within `portfolio-api`; the API base URL is `https://api.your-domain.com/api/v1`. Set APP_URL to the API origin and FRONTEND_URLS to the exact frontend origin, rebuild the frontend, and enable HTTPS on both domains. This option is preferable when the hosting control panel permits an independent document root.

## Frontend in a subdirectory

For a portfolio at /portfolio/, set VITE_BASE_PATH=/portfolio/ before building, then upload dist contents to public_html/portfolio. Section navigation uses fragments, so no SPA catch-all rewrite is required. The API URL remains independent of the frontend base path.

## Final checks

- Verify source, `.env`, `vendor`, and `storage` URLs are inaccessible publicly.
- Confirm APP_DEBUG=false.
- Check mobile and desktop layouts, keyboard navigation, project links, and copy-email behavior.
- Confirm permitted CORS origins and working HTTPS.
- Recheck project links and confirm unresolved employment dates before publication. The LinkedIn profile may need a manual check because automated access can be blocked.
- Rebuild static fallback content whenever the JSON changes.

Official references:
- https://laravel.com/docs/12.x/deployment
- https://vite.dev/guide/static-deploy.html
