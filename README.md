# Student API Lab

A complete BASDLI507 implementation of the Student API brief: Express MVC, MongoDB, JWT authentication, validation, pagination, filtering, sorting and a React interface.

## Run locally

1. Install Node.js 20.19+ and create a free MongoDB Atlas cluster.
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, `JWT_SECRET` and `JWT_REFRESH_SECRET`.
3. Install, seed and run:

```bash
npm install
npm run seed
npm run dev
```

The API runs at `http://localhost:3001`; the React app runs at `http://localhost:5173` and proxies `/api` to the server.

For a production-style local run:

```bash
npm run build
npm start
```

## API

| Method | Endpoint | Access | Result |
| --- | --- | --- | --- |
| GET | `/health` | Public | Service status |
| POST | `/api/auth/register` | Public | User, 7-day access token, refresh token |
| POST | `/api/auth/login` | Public | User, 7-day access token, refresh token |
| POST | `/api/auth/refresh` | Refresh token | Replacement tokens |
| GET | `/api/students` | Public | Paginated students, total and page metadata |
| GET | `/api/students/:id` | Public | One student |
| POST | `/api/students` | JWT | Create a student |
| PUT | `/api/students/:id` | JWT | Replace a student record |
| PATCH | `/api/students/:id` | JWT | Partially update a student |
| DELETE | `/api/students/:id` | JWT | Delete a student |

Supported list query parameters are `page`, `limit`, `search` and `sort`. Set `sort=marks` for score order; the default is newest first.

## Free deployment

The repository also includes a Vercel catch-all function at `api/[...path].js`. Import the GitHub repository into Vercel, add the environment variables below for Production and Preview, and redeploy.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Atlas connection string including `/student_api_lab` |
| `JWT_SECRET` | Secret used to sign access tokens |
| `JWT_REFRESH_SECRET` | Separate secret used to sign refresh tokens |
| `CORS_ORIGIN` | Deployed Vercel URL |

Allow Atlas network access from `0.0.0.0/0` because Vercel Functions use dynamic IP addresses. The browser uses `/api/health`; `/health` remains available through the serverless rewrite.

The included `render.yaml` deploys the full app to Render's free web-service plan:

1. Create an Atlas **M0** cluster, a database user, and allow access from Render (Atlas Network Access → `0.0.0.0/0`). Copy the driver connection string.
2. Push this folder to a GitHub repository.
3. In Render, choose **New → Blueprint**, connect the repository, and apply `render.yaml`.
4. Paste the Atlas URI into `MONGODB_URI` when Render prompts for it. Render generates both JWT secrets.
5. After the first deploy, run `npm run seed` locally with the same Atlas URI, or register through the deployed UI and create records.

Render's free web service sleeps after inactivity, so its next visit can take under a minute to wake. Atlas M0 supplies a free 512 MB database.

## Security

Helmet, CORS, a 100-request/15-minute IP limit, Mongo operator sanitization, XSS cleaning, input validation, unique indexes, bcrypt password hashes and JWT-protected mutations are included. Keep `.env` and real secrets out of Git; `.gitignore` already excludes them.
