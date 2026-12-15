<div align="center">

<img src="client/public/favicon.svg" alt="WeatherApp logo" width="88" />

# WeatherApp

**See the weather as if you were looking up at the sky.**

The sun, moon, clouds, rain and fog are drawn in 3D from the real forecast of the place you pick.<br />
Drag through the day and watch the sky change. The interface is in Vietnamese.

[**Live app**](https://solaceon.vercel.app) · [API](#api) · [Report an issue](https://github.com/Hank62-dev/WeatherApp/issues)

[![License: MIT](https://img.shields.io/badge/license-MIT-059669.svg)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?logo=threedotjs&logoColor=white)
![Fastify 5](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)
![MongoDB 8](https://img.shields.io/badge/MongoDB-8-47a248?logo=mongodb&logoColor=white)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/sky-dusk.webp" />
  <img src="docs/images/sky-day.webp" alt="WeatherApp showing the sky over Ho Chi Minh City" width="860" />
</picture>

</div>

---

## Table of contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API](#api)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Data sources](#data-sources)
- [License](#license)

## Features

| | |
|---|---|
| 🌤️ **A real sky** | A shader draws the sky. The sun, the moon and the moon's phase are placed from the coordinates and the time. |
| 🌧️ **Live weather** | Rain, snow, fog, thunder and wind follow the hourly forecast. |
| ⏳ **Travel through time** | Drag along the temperature curve, from yesterday to six days ahead. |
| 🌍 **3D globe search** | Find any place in the world and see where it is on a globe. |
| 📍 **Your places** | Use your current location, or go back to a recent search. |
| 🌡️ **°C and °F** | Switch units at any time. |
| ♿ **Accessible** | Works with a keyboard and respects the reduced motion setting. |

<p align="center">
  <img src="docs/images/sky-night.webp" alt="The night sky with a half moon" width="420" />
  &nbsp;
  <img src="docs/images/globe.webp" alt="Searching for Paris on the 3D globe" width="420" />
</p>

## How it works

1. **Pick** a place by searching, or use your current location.
2. **Look up**: the sky is drawn for that place, at its local time.
3. **Drag** the time slider, or choose another day, to see how the weather changes.

## Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, TanStack Query, Zustand, Zod |
| **3D and motion** | Three.js, React Three Fiber, GLSL shaders, SunCalc, D3, Motion |
| **Backend** | Node.js, Fastify 5, Zod, signed cookies, rate limiting |
| **Database** | MongoDB 8 (optional, for search history) |
| **Tooling** | pnpm workspaces, ESLint, Vitest, Docker Compose, Vercel |

## Architecture

```mermaid
flowchart LR
    Web["Web app<br/>(React + Three.js)"]

    subgraph API["server (Fastify)"]
        HTTP["presentation<br/>routes, validation"]
        App["application<br/>use cases"]
        Domain["domain<br/>entities, rules"]
        Infra["infrastructure<br/>cache, database, clients"]
    end

    Web -- "/api + signed cookie" --> HTTP --> App --> Domain
    Infra -. implements ports .-> App
    Infra --> Meteo["Open-Meteo"]
    Infra -- fallback --> Photon["Photon"]
    Infra --> DB[("MongoDB")]
```

- **`client`** follows Feature-Sliced Design: `app → pages → widgets → features → entities → shared`.
- **`server`** follows Clean Architecture, so the forecast provider and the database can be replaced without touching the rules.

ESLint reports an import that goes the wrong way between layers.

## Getting started

### Prerequisites

- [Node.js 22+](https://nodejs.org)
- [pnpm](https://pnpm.io/installation)
- [Docker](https://www.docker.com), only if you want search history to survive a restart

### 1. Clone and install

```bash
git clone https://github.com/Hank62-dev/WeatherApp.git
cd WeatherApp
pnpm install
cp server/.env.example server/.env
```

### 2. Configure

Open `server/.env` and set `COOKIE_SECRET`. This command creates one:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then start MongoDB, or leave `MONGODB_URI` empty to keep the history in memory:

```bash
docker compose up -d
```

### 3. Run

```bash
pnpm dev
```

Open **http://localhost:5173**. The API runs on `http://localhost:4000`.

## Configuration

Defined in `server/.env` (see [`server/.env.example`](server/.env.example)):

| Variable | Description |
|---|---|
| `COOKIE_SECRET` | Signs the visitor cookie. At least 32 characters. **Required.** |
| `MONGODB_URI` | MongoDB connection string. When empty, search history is kept in memory and lost on restart. |
| `CLIENT_ORIGIN` | Origins allowed to call the API, separated by commas. |
| `PORT` | API port. Defaults to `4000`. |

No weather API key is needed.

## API

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/forecast?latitude=&longitude=` | Hourly and daily forecast |
| `GET` | `/api/places?q=` | Search for places |
| `GET` `POST` `DELETE` | `/api/history` | Recent searches of this browser |
| `DELETE` | `/api/history/:placeId` | Remove one recent search |

Errors use the Problem Details format ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)).

## Scripts

Run from the repository root:

| Command | Description |
|---|---|
| `pnpm dev` | Start the web app and the API |
| `pnpm build` | Type-check and build both |
| `pnpm test` | Run the tests |
| `pnpm lint` | Check code rules and layer boundaries |
| `pnpm typecheck` | Check types |

## Deployment

The app runs on **Vercel** as one project, configured in [`vercel.json`](vercel.json): `client` becomes a static site and `server` becomes a function under `/api`.

Set `COOKIE_SECRET` in the project's environment variables. Add `MONGODB_URI` too if search history should last, because functions do not keep their memory.

## Project structure

```text
WeatherApp/
├── client/
│   └── src/
│       ├── app/              # Entry, providers, global styles
│       ├── pages/            # Home
│       ├── widgets/          # Sky scene, current weather, week
│       ├── features/         # Select a place, travel time, switch unit
│       ├── entities/         # Forecast, place
│       └── shared/           # UI kit, API client, helpers
├── server/
│   └── src/
│       ├── domain/           # Entities, errors, repository contracts
│       ├── application/      # Use cases and ports
│       ├── infrastructure/   # Open-Meteo, Photon, MongoDB, cache
│       └── presentation/     # HTTP routes
├── api/                      # Vercel function entry
├── docs/images/              # README screenshots
├── docker-compose.yml        # Local MongoDB
└── vercel.json
```

## Data sources

- Forecasts and place names: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Its free tier is for non-commercial use only.
- Place names when Open-Meteo does not answer: [Photon](https://photon.komoot.io/), with data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## License

Released under the [MIT License](LICENSE). © 2025 Võ Gia Huy.
