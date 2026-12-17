# TraceOps

TraceOps is a full-stack observability and incident management platform built with the MERN stack. It lets teams register services, ingest structured logs via scoped API keys, automatically deduplicate recurring errors into incidents, and inspect live telemetry from a dark-themed React dashboard.

---

## Features

- **Service Registry & Scoped API Keys**: Register services by environment (production, staging, development). Each service receives a one-time API key stored as a SHA-256 hash in MongoDB, with built-in key rotation and deletion.
- **Structured Log Ingestion Pipeline**: Ingest logs (debug, info, warn, error, fatal) with arbitrary JSON metadata via POST /api/ingest authenticated with x-api-key.
- **Automated Incident Detection & Deduplication**: Repeated errors from the same service are fingerprinted and grouped into a single incident with incremented occurrence counts.
- **Incident Lifecycle Management**: Acknowledge and resolve incidents from a split-view queue with real-time overview metric sync.
- **Analytics & Aggregation**: MongoDB aggregation pipelines power dashboard metrics (total services, total logs, errors in the last 24h, incident counts, and top noisy services).
- **Observability Dashboard UI**: Service Map & Overview, 3-Pane Log Explorer with level facets and JSON inspector, and an optional 5-second Live Auto-Refresh toggle.
- **Authentication**: JWT-based user authentication (register, login, me) protecting dashboard API routes.

---

## Tech Stack

- **Backend**: Node.js, Express, MongoDB (Atlas), Mongoose, JWT, Node crypto (SHA-256)
- **Frontend**: React, Vite, Axios, Lucide React, custom dark-theme CSS
- **Testing**: Jest, Supertest

---

## Project Structure

```text
traceops/
├── client/                 # React + Vite dashboard
│   ├── src/
│   │   ├── api/client.js   # Axios instance with JWT interceptor
│   │   ├── App.jsx         # Auth, Service Map, Log Explorer, Incidents, Services
│   │   └── index.css       # Dark observability theme
│   └── package.json
├── server/                 # Node.js + Express API
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── middleware/     # Auth & error handling
│   │   ├── models/         # User, Service, Log, Incident schemas
│   │   ├── routes/         # auth, services, ingest, logs, incidents, analytics
│   │   ├── seed.js         # Demo data seeder
│   │   └── server.js       # Express entry point
│   └── package.json
└── README.md


## Getting Started

### 1. Start the Backend
```bash
cd server
npm install
npm run dev
```

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

### 3. Seed Demo Data (Optional)
```bash
cd server
node src/seed.js
```

---

## API Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| POST | /api/auth/register | Public | Create a new user account |
| POST | /api/auth/login | Public | Sign in and receive a JWT |
| GET | /api/auth/me | JWT | Get the authenticated user |
| GET | /api/services | JWT | List all registered services |
| POST | /api/services | JWT | Register a service (returns one-time API key) |
| POST | /api/services/:id/rotate-key | JWT | Rotate a service API key |
| DELETE | /api/services/:id | JWT | Delete a service |
| POST | /api/ingest | x-api-key | Ingest a structured log entry |
| GET | /api/logs | JWT | Query ingested logs |
| GET | /api/incidents | JWT | List detected incidents |
| PATCH | /api/incidents/:id | JWT | Update incident status |
| GET | /api/analytics/overview | JWT | Get aggregated platform metrics |

---

## License

MIT
