# Configuration PC

[![Backend](https://github.com/notneedles/Configuration-PC/actions/workflows/backend.yml/badge.svg)](https://github.com/notneedles/Configuration-PC/actions/workflows/backend.yml)
[![Frontend](https://github.com/notneedles/Configuration-PC/actions/workflows/frontend.yml/badge.svg)](https://github.com/notneedles/Configuration-PC/actions/workflows/frontend.yml)

A French-language website that presents PC builds ("configurations") with their components, price and a rating out of five stars. The home page shows the builds marked for display, a search page filters all builds by name, type, price or component, and each build has its own page. A dashboard lets an administrator log in, change their password and create, edit or delete builds.

The project dates from 2023 and was updated to current versions of its dependencies.

## Repository layout

| Folder | Contents |
| --- | --- |
| `backend/` | REST API: Express 5, Mongoose 9, JWT authentication, bcrypt password hashes |
| `frontend/` | Website: React 19, React Router, Sass, built with Vite |
| `frontendBuild/` | Committed production build of the frontend, served by a small Express server |

## Requirements

- Node.js 24 or newer
- A MongoDB database

## Backend

```sh
cd backend
cp .env.example .env
npm ci
npm start        # or: npm run dev (restarts on file changes)
```

`.env` holds three variables:

- `MONGODB_URL`: connection string of the MongoDB database
- `PORT`: port the API listens on (3001 if unset)
- `JWT_SECRET`: secret used to sign and verify the login tokens

There is no sign-up route: dashboard accounts are documents of the `users` collection (`username` in lower case, `password` as a bcrypt hash, `ip`, `admin`) and have to be created directly in the database.

`npm test` runs an end-to-end smoke test with the Node test runner. It starts the server and calls the API, so it needs a running MongoDB. It uses `MONGODB_URL` (default `mongodb://127.0.0.1:27017/configuration-pc-test`), and that database is dropped before and after the test, so point it at a disposable database.

### API routes

Protected routes expect the token returned by `/user/login` in the `x-access-token` header. The "Who may call it" column says which accounts are allowed; the admin right is the `admin` field of the account in the database.

| Method | Path | Who may call it |
| --- | --- | --- |
| GET | `/product` | anyone, no token |
| GET | `/product/:id` | anyone, no token |
| POST | `/product` | an admin |
| PUT | `/product/:id` | an admin |
| DELETE | `/product/:id` | an admin |
| POST | `/user/login` | anyone, no token |
| GET | `/user/isloggedin` | anyone with a token (answers `success: false` without one) |
| GET | `/user/:id` | the account's owner or an admin (the answer has no password hash) |
| PUT | `/user/:id` | the account's owner or an admin; only changes the password (`{ "password": "…" }`) |

All routes share a limit of 10,000 requests per hour per IP address; `/user/login` is also limited to one request every 5 seconds and 10 every 5 minutes.

## Frontend

```sh
cd frontend
npm ci
npm start        # or: npm run dev, development server on http://localhost:3000
npm run build    # production build in frontend/build
npm run preview  # serves that build locally
```

The API address is the `apiURL` field of `frontend/package.json`; change it to point the site at your own backend.

## frontendBuild

`frontendBuild/build/` is a copy of the output of `npm run build` in `frontend/`. `frontendBuild/index.js` serves it with Express and returns `index.html` for every path that is not a file, so the client-side routes work. To start it:

```sh
cd frontendBuild
npm ci
node index.js    # listens on port 9000
```

## Continuous integration

Two GitHub Actions workflows run on every push and pull request: `Backend` installs the dependencies, runs `npm audit` and the smoke test against a MongoDB service container, and `Frontend` installs the dependencies, runs `npm audit` and builds the site.
