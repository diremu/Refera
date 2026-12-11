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

- Node.js [version, e.g. 20 or later]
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
# terminal 1
cd backend
npm run start  # this is going to setup nodemon! If you prefer to set it up without it, run npm run dev

# terminal 2
cd frontend
npm run dev
```

The frontend dev server proxies `/auth`, `/user`, `/search` and `/disciplines` to `http://localhost:5000`, so no extra config is needed locally. To point at a deployed API instead, set `VITE_API_URL` in `frontend/.env`.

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
- [ ] Startup validation of required environment variables
- [ ] Tests for the adapters and deduplication
- [x] Creation of User Profiles and Storage in a Database

## Contributing

Refera is currently developed by [diremu](https://github.com/diremu). Contributions, bug reports and suggestions are welcome: open an issue to discuss a change, then submit a pull request.

## Acknowledgements

Data comes from [OpenAlex](https://openalex.org), [Google Scholar](https://scholar.google.com) through [SerpApi](https://serpapi.com), and [Digital Bodleian](https://digital.bodleian.ox.ac.uk). Please respect each provider's terms of use.
