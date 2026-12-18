# Eventora

Eventora is an India-wide public activity discovery platform for medical camps, free food, education, community, culture, sports, government services, and volunteering.

## Architecture

- React/Vite frontend with React Router, Axios, i18n, Leaflet, Lucide React, and reusable services/components.
- Express/Mongoose backend with HTTP-only JWT cookies, role checks, rate limiting, Helmet, validation, and geospatial event APIs.
- MongoDB stores users, events, categories, reports, notifications, organizer profiles, joining groups, memberships, sources, and AI chat history.
- Event coordinates use GeoJSON `[longitude, latitude]` with a `2dsphere` index.
- Public APIs expose only approved, active, and unexpired events.

## Folder structure

```text
event-guide/
  frontend/
    src/components
    src/pages
    src/services
    src/context
    src/hooks
    src/locales
    src/assets
    src/App.jsx
    src/main.jsx
    src/index.css
  backend/
    config/
    models/
    controllers/
    routes/
    middleware/
    services/
    jobs/
    utils/
    server.js
    .env.example
  README.md
```

## Required npm packages

**Frontend:** React, Vite, React Router DOM, Axios, Lucide React, i18next, react-i18next, Leaflet, React Leaflet.

**Backend:** Express, Mongoose, bcryptjs, JSON Web Token, cookie-parser, Helmet, CORS, express-rate-limit, dotenv, Multer, Cloudinary, node-cron, Axios, RSS Parser.

## MongoDB Atlas setup

1. Create an Atlas project and M0 cluster.
2. Add a database user and network rule.
3. Copy the connection string.
4. Set `MONGODB_URI` in `backend/.env`.
5. Mongoose creates the configured collections and geospatial indexes.

## Environment variables

Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, and `PORT`.

Optional integrations: Cloudinary credentials, AI API key, and Firebase project settings.
The frontend uses `VITE_API_URL`, defaulting to `http://localhost:5000/api`.

## Run locally

```powershell
npm install
npm run dev
```

In another terminal:

```powershell
cd backend
npm install
npm run dev
```

## Local demo event data

The development database can be populated with 15 clearly marked demo events:

```powershell
cd backend
npm run seed
```

Run it from the `backend` directory. The command is idempotent and uses stable demo source URLs, so rerunning it does not create duplicate events or modify existing real events. It refuses to run when `NODE_ENV=production`.

For the complete application walkthrough, seed 19 categories with three city examples each, plus demo users, groups, memberships, saved events, notification preferences, notifications, and reports:

```powershell
cd C:\Users\KCET\Desktop\EvenTora\backend
npm run seed:complete
```

This additive, idempotent seed refuses production mode and any MongoDB database other than `eventora`. It only updates rows carrying its own stable demo keys, creates demo accounts as inactive with random unusable password hashes, and never deletes existing records.

## All-India district demo database

Seed all districts in the geographic master dataset with three demo events per district:

```powershell
cd C:\Users\KCET\Desktop\EvenTora\backend
npm run seed:india
```

The district seed uses public TopoJSON district boundaries, MongoDB bulk writes and stable `demo://eventora/district/...` source URLs. Repeated runs update only demo records and never delete or overwrite real user-created events.

Verify MongoDB counts:

```powershell
cd C:\Users\KCET\Desktop\EvenTora\backend
node -e "import('dotenv').then(async ({default:d})=>{d.config();const m=(await import('mongoose')).default;await m.connect(process.env.MONGODB_URI);const e=(await import('./models/Event.js')).default;const x=(await import('./models/District.js')).default;console.log({districts:await x.countDocuments(),demoEvents:await e.countDocuments({sourceType:'demo'}),missingImages:await e.countDocuments({sourceType:'demo',$or:[{images:{$exists:false}}, {images:{$size:0}}]}),missingCoordinates:await e.countDocuments({sourceType:'demo',$or:[{'coordinates.coordinates':{$exists:false}},{'coordinates.coordinates':{$size:0}}]})});await m.disconnect();})"
```

Verify APIs:

```powershell
curl.exe http://localhost:5000/api/districts/states
curl.exe "http://localhost:5000/api/districts?state=TAMIL%20NADU"
curl.exe "http://localhost:5000/api/events?state=Tamil%20Nadu&district=Chennai&limit=12"
```
