# Refera

Refera is a search tool that finds academic papers, articles and archive material across several platforms at once, so students and researchers don't have to search each one separately.

![Refera homepage](image.png)

## Features

- **Multi-source search** across Google Scholar (via SerpApi), OpenAlex and the Digital Bodleian archive, from a single search box.
- **Unified results.** Each source has its own adapter that normalizes its response into one typed result shape (title, authors, snippet, year, citations, link).
- **Deduplication.** Results found on more than one source are merged, matching on DOI first and normalized title and year as a fallback.
- **Filters:**
  - **Era**, using a two-handle year slider with an "All Eras" option
  - **Discipline**, using OpenAlex's field classification
  - **Articles only**, restricting results to journal-style articles
- **Sorting** by relevance, most cited, or most recent.
- **Shared caching and rate limiting** to avoid repeat upstream calls and protect limited API quotas.
- **Partial-failure handling.** If one source is down or times out, you still get results from the others, with a message saying which one failed.

## Tech stack

| Layer        | Tools                                                        |
| ------------ | ------------------------------------------------------------ |
| Frontend     | React, TypeScript, Tailwind CSS                              |
| Backend      | Node.js, Express, TypeScript                                 |
| Data sources | SerpApi (Google Scholar), OpenAlex API, Digital Bodleian API |

## Project structure

```
refera/
├── backend/    # Express API: /search, /disciplines, source adapters, cache, dedupe
└── frontend/   # React app
```

## Getting started

### Prerequisites

- Node.js 24 or later (the backend runs TypeScript directly in dev and
  compiles to `dist/` for production)
- A SerpApi key and an OpenAlex API key

### 1. Clone and install

```bash
git clone https://github.com/diremu/Refera.git
cd Refera

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables

Create `backend/.env` from `backend/.env.example` and fill in:

- `SERPAPI_KEY`, `OPENALEX_KEY`, `BODLEIAN_API`, `OPENALEX_API` — search sources
- `MONGODB_URI`, `DB_NAME` — user accounts and profile storage
- `JWT_SECRET` — a long random string used to sign session cookies
- `CORS_ORIGIN` — frontend origin(s), for example `http://localhost:5173`

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Run it

```bash
# terminal 1 — API with file watching
cd backend
npm run dev

# terminal 2 — Vite dev server
cd frontend
npm run dev
```

For a production-like API build:

```bash
cd backend
npm run build
npm start        # runs node dist/server.js
```

The frontend dev server proxies `/auth`, `/user`, `/search` and `/disciplines` to `http://localhost:5000`, so no extra config is needed locally. To point at a deployed API instead, set `VITE_API_URL` in `frontend/.env`.

## Deployment

The API runs as a Node web service on [Render](https://render.com) and the
frontend is a static Vite build on [Vercel](https://vercel.com).

### Backend (Render)

1. Push this repository to GitHub.
2. In Render, create a **Web Service** with:
   - Root directory: `backend`
   - Build command: `npm ci --include=dev && npm run build`
   - Start command: `npm start`
   - Health check path: `/health`
   - `NODE_VERSION=24`
3. Set these environment variables:
   - `MONGODB_URI` — your MongoDB Atlas connection string. In Atlas, allow
     Render's IPs (or `0.0.0.0/0` for a hobby project).
   - `JWT_SECRET` — a long random string.
   - `CORS_ORIGIN` — the Vercel production URL, e.g.
     `https://refera.vercel.app`. Comma-separate multiple origins.
   - `SERPAPI_KEY`, `OPENALEX_KEY`, `OPENALEX_API`, `BODLEIAN_API`,
     `EMAILJS_PRIVATE_KEY`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`
     (the EmailJS variables are optional; signup still succeeds without them).

### Frontend (Vercel)

1. Import the repo and set **Root Directory** to `frontend`.
2. Add `VITE_API_PROD_URL` (the Render API URL, e.g.
   `https://refera-wugi.onrender.com`) under **Project Settings → Environment
   Variables** for Production.
3. Deploy. `frontend/vercel.json` configures the Vite output and rewrites every
   path to `index.html` so React Router deep links work. A root-level
   `vercel.json` provides the same build if the project is rooted at the repo
   instead.

`VITE_API_PROD_URL` is baked into the bundle at build time, so redeploy the
frontend after changing it. Redeploy the API after changing `CORS_ORIGIN`, and
make sure `CORS_ORIGIN` exactly matches the Vercel origin (including the scheme
and no trailing slash).

### Deployment notes

- `NODE_ENV=production` switches the session cookie to `Secure` +
  `SameSite=None`, so login works when the frontend and API are on different
  domains. Both must be served over HTTPS (Vercel and Render do this
  automatically).
- The API build runs `npm ci --include=dev && npm run build` because TypeScript
  is a devDependency. Without `--include=dev`, `NODE_ENV=production` would
  skip `tsc` and no `dist/` output would be produced.
- Health check: `GET /health` returns `{ "ok": true }`.

## API

### `POST /search`

```json
{
  "searchStr": "great depression",
  "eraObject": { "yearStart": 1900, "yearEnd": 1950 },
  "prOnly": false,
  "discipline": "All",
  "source": "All"
}
```

Returns `{ results, errors }`, where `errors` lists any sources that failed, as `{ source, message }` entries.

### `GET /disciplines`

Returns the list of discipline names for the filter dropdown.

### Auth and users

Sessions are JWTs stored in an `httpOnly`, `SameSite=Lax` cookie (`refera_session`). All handlers accept `Authorization: Bearer <token>` as well.

| Method   | Path                    | Body                                              | Auth | Notes                                                                                   |
| -------- | ----------------------- | ------------------------------------------------- | ---- | --------------------------------------------------------------------------------------- |
| `POST`   | `/auth/signup`          | `{ username, email, password }`                   | —    | Creates the account and signs in                                                        |
| `POST`   | `/auth/signin`          | `{ email, password, remember? }`                  | —    | `remember: true` keeps the cookie for 30 days; otherwise it is a browser-session cookie |
| `POST`   | `/auth/signout`         | —                                                 | —    | Clears the cookie                                                                       |
| `GET`    | `/auth/me`              | —                                                 | ✓    | Returns the signed-in user, used to restore sessions on load                            |
| `POST`   | `/auth/change-password` | `{ currentPassword, newPassword }`                | ✓    |                                                                                         |
| `PATCH`  | `/user/profile`         | any of `name, username, email, role, bio, avatar` | ✓    | Returns the updated user                                                                |
| `DELETE` | `/user/account`         | —                                                 | ✓    | Deletes the account and its saved data                                                  |

Successful auth responses look like:

```json
{
  "user": {
    "id": "…",
    "username": "diremu",
    "name": "Diremu",
    "email": "…",
    "role": "Academic Researcher",
    "bio": "",
    "avatar": "/popup-bg.jpg",
    "joinedDate": "December 2026",
    "savedReferencesCount": 0,
    "searchHistoryCount": 0,
    "createdAt": "2026-12-08T10:46:07.231Z"
  }
}
```

## Limitations

- **Discipline and article-type filters** only apply to OpenAlex. Google Scholar and Bodleian only have approximate equivalents.
- **"Articles only"** filters by article type. This approximates peer review but doesn't guarantee it.
- **Digital Bodleian** holds mostly historical manuscripts, prints and ephemera, so modern eras often return nothing from it.
- **Google Scholar results** come through SerpApi, which has a limited quota, so heavy use hits the daily cap.

## Roadmap

- [ ] Pagination across all sources
- [x] Startup validation of required environment variables
- [ ] Tests for the adapters and deduplication
- [x] Creation of User Profiles and Storage in a Database
- [ ] Adding OTP for users to have a more secure login
- [ ] Improve first load time for the page
- [ ] Complete works page
- [ ] Add analytics to the site (leaning towards PostHog)
- [ ] Add Google OAuth and another signin provider for easier access 

## Contributing

Refera is currently developed by [diremu](https://github.com/diremu). Contributions, bug reports and suggestions are welcome: open an issue to discuss a change, then submit a pull request.

## Acknowledgements

Data comes from [OpenAlex](https://openalex.org), [Google Scholar](https://scholar.google.com) through [SerpApi](https://serpapi.com), and [Digital Bodleian](https://digital.bodleian.ox.ac.uk). Please respect each provider's terms of use.
