# NoteGrid

NoteGrid is a MERN notes workspace with a responsive React dashboard, live search, categories, tags, pinning, and a REST API backed by MongoDB.

## Stack

- React and Vite
- Node.js and Express
- MongoDB Atlas and Mongoose

## Local setup

Install dependencies separately in the client and server directories using npm ci. Copy server/.env.example to server/.env and set MONGODB_URI to your MongoDB connection string. The local database name defaults to notegrid.

Start the backend from server/ with npm run dev and the frontend from client/ with npm run dev.

## Verification

- Server: npm run db:check verifies the configured MongoDB connection; npm test runs the API and database configuration tests.
- Client: npm test verifies the API client; npm run build checks the production build.

## Deployment

1. Push the repository to GitHub, without any .env files.
2. Create a Render web service using render.yaml (or choose server as the root, npm ci as the build command, and npm start as the start command). Select the Free plan for a demo.
3. Configure MONGODB_URI privately on Render, set MONGODB_DATABASE to notegrid-demo, and allow the Render service's outbound IP ranges in MongoDB Atlas. Ensure the database user has access to the demo database.
4. Import the repository into Vercel using client as the root directory. Set VITE_API_URL to the deployed Render URL followed by /api.
5. Set CLIENT_ORIGIN on Render to the exact production Vercel origin (without a trailing slash). Restart or redeploy the service if necessary.
6. Visit the application, create a demo note, reload, edit, pin, and delete it.

Use fictional content only: NoteGrid is a shared demonstration workspace without individual authentication. Anyone able to access the API can view or change the demo notes. Keep the demo database separate from personal data. Never commit connection strings or passwords.

The Free Render service may sleep when idle; the first request after inactivity may take longer.

## Vercel-only deployment

You can also host the entire application on Vercel instead of using Render. Import this repository twice:

- Backend project: root directory server; select Express (auto-detected), use npm ci for installation, leave the build and output settings at their framework defaults. Set MONGODB_URI privately, MONGODB_DATABASE to an isolated demo database such as notegrid-demo, and CLIENT_ORIGIN to the exact frontend production origin. Use the Vercel URL followed by /api/health to check database readiness.
- Frontend project: root directory client; select Vite; set VITE_API_URL to the backend deployment URL followed by /api.

Once the frontend URL is available, update CLIENT_ORIGIN on the backend project and redeploy. Give the Atlas database user read/write access only to the demo database, and permit the backend's network access. Do not add actual personal notes to this public shared demo.
