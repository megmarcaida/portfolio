# El Miguel A. Marcaida portfolio

A one-page React portfolio and read-only Laravel API. The site can be published as static files alone or configured to request portfolio content from the API. Both modes use `backend/resources/data/portfolio.json` as the content source; the React build bundles that file as an immediate fallback.

## Requirements

- Node.js 20.19+ or 22.12+ and npm for frontend development and builds. Node.js is not needed on Hostinger after the build.
- PHP 8.3+ and Composer 2 for the Laravel API. The existing project uses Laravel 12, which [supports PHP 8.3 and receives security fixes until February 24, 2027](https://laravel.com/framework/docs/12.x/releases#support-policy). Preserve its lockfile unless deliberately planning a major upgrade.
- The [Laravel 12 server extensions](https://laravel.com/framework/docs/12.x/deployment#server-requirements): Ctype, cURL, DOM, Fileinfo, Filter, Hash, Mbstring, OpenSSL, PCRE, PDO, Session, Tokenizer, and XML. Composer installation may also need Zip or an archive extraction utility.
- Apache or LiteSpeed rewrite support if the API is deployed under a copied public entry point.

No database, authentication, CMS, queue worker, Redis, Docker, or production Node process is used.

## Frontend: static mode

```bash
cd frontend
npm ci
npm run dev
```

Open the local address Vite prints. With `VITE_API_BASE_URL` empty, React renders bundled content immediately and makes zero API requests. To make the deployable files:

```bash
npm test
npm run build
```

For Hostinger, upload the contents of `frontend/dist/` to `public_html/`. The site uses section anchors and needs no SPA rewrite.

## GitHub Pages

1. Push the project source to your GitHub repository. GitHub Free requires a public repository for Pages.
2. In **Settings → Pages**, choose **GitHub Actions** as the publishing source.
3. Run **Deploy portfolio to GitHub Pages** from the default branch on the Actions tab. Future pushes to the default `main` or `master` branch deploy automatically.

The workflow installs the locked npm dependencies, checks the content, and publishes `frontend/dist/`. The Pages configuration supplies the base path for assets. With the API URL empty, the build uses bundled JSON and runs on Pages without PHP or a database. Keep `.env` files, the original CV, and the project ZIP out of the repository. See [GitHub’s Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Backend and API mode

```bash
cd backend
composer install
```

Copy `backend/.env.example` to `backend/.env`, generate a private key with `php artisan key:generate`, then run:

```bash
composer test
php artisan route:list --path=api
php artisan serve --host=127.0.0.1 --port=8000
```

`artisan serve` is for local development only. To point the frontend at it, create `frontend/.env.local`:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
VITE_BASE_PATH=/
```

Restart Vite after changing environment values. `FRONTEND_URLS` in the backend must list the exact frontend origin, without a path or trailing slash; separate multiple origins with commas. Vite variables are public build-time values, so never put credentials in them. The browser gives the API four seconds, validates its response, and keeps bundled content on failure. The API response is not required for the portfolio to render.

## API contract

| Endpoint | Response |
| --- | --- |
| `GET /api/v1/health` | `{"status":"ok"}` |
| `GET /api/v1/portfolio` | Complete portfolio object |
| `GET /api/v1/profile` | Profile object |
| `GET /api/v1/projects` | Project array |
| `GET /api/v1/projects/{slug}` | Project object or JSON 404 |

All routes are read-only and limited to 60 requests per minute per IP using the file cache. CORS matches only configured origins and never sends credentialed wildcard headers. The service validates the JSON before serving it.

## Edit content

Edit `backend/resources/data/portfolio.json`, then run `npm test`, `composer test`, and `npm run build`. If API mode is live, upload both the updated JSON and the new frontend build so the fallback does not lag behind the API. React components contain layout and control labels, not duplicated project or career records.

Set a `skillRatings` score to an integer from 1 to 10 to fill that row of the skills chart. Use `null` for unrated skills.

Leave `profile.resumeUrl` as `null` until a reviewed public resume exists; a valid HTTP/HTTPS URL makes the résumé link appear. The original CV is private and is not in public assets. Check [docs/content-review.md](docs/content-review.md) for unresolved dates and other publication questions.

The frontend has no lint script. Frontend tests cover schema validation, static mode, API success/failure, malformed data, unsafe URLs, timeout, and cancellation. Laravel tests cover every route, rejected writes, JSON 404, CORS, and rate limiting.

See [docs/hostinger-deployment.md](docs/hostinger-deployment.md) for both shared-hosting layouts, production configuration, and subdirectory deployment.
