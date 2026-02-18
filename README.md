# Time Log App

A clean, card-based Time Log web application for tracking daily office work and reviewing monthly summaries.

## Features

- Log entries with date, time range, type, description, remarks, and assignment source.
- Automatic duration calculation and validation for time ranges.
- Recent log list with type badges.
- Monthly summary table with totals and type breakdowns.
- CSV export for monthly summary reports.

## Tech Stack

- React + TypeScript
- Vite
- SCSS (Sass)
- Express + MySQL 8

## Getting Started

Install dependencies and start the dev server:

```powershell
npm install
npm run dev
```

Build for production:

```powershell
npm run build
```

### Frontend API Base

By default, the frontend calls `http://localhost:4000`. To override, create a `.env` file in the root with:

```powershell
VITE_API_BASE=http://localhost:4000
```

## Backend API (MySQL)

The API lives in `server/` and connects to the MySQL 8 Docker container defined in `docker-compose.yml`.

### Setup

```powershell
cd server
npm install
```

Create a `.env` file based on `.env.example` and update credentials if needed.

Start the API:

```powershell
npm run dev
```

### Endpoints

- `GET /api/time-logs` (optional query: `?month=YYYY-MM`)
- `GET /api/time-logs/:id`
- `POST /api/time-logs`
- `PUT /api/time-logs/:id`
- `DELETE /api/time-logs/:id`

Example payload for create/update:

```json
{
	"logDate": "2026-02-18",
	"timeFrom": "09:00",
	"timeTo": "11:30",
	"type": "Functional",
	"description": "Requirements review",
	"remark": "Client sync",
	"assignedFrom": "Team Lead"
}
```

## Notes

- Entries are stored in local component state. Hook up an API or storage layer if persistence is needed.
- Update the styles in `src/App.scss` and `src/styles/index.scss` to match your brand.
