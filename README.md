# Munich Café Guide

A modern, responsive web application for discovering cafés across Munich by neighborhood (**Stadtteil**), price range, opening status, and atmosphere—powered by live **Google Maps JavaScript API** and **Places API (New)** data.

## Features

- **Munich District (Stadtteil) Selector**: Filter cafés across *All Districts*, *Maxvorstadt*, *Schwabing*, *Glockenbachviertel*, *Haidhausen*, *Neuhausen-Nymphenburg*, *Sendling*, *Altstadt-Lehel*, and *Bogenhausen* with automatic map re-centering.
- **Interactive Split View**: Scrollable café card grid alongside a live Google Map (`@vis.gl/react-google-maps` with `AdvancedMarker` and `InfoWindow`). Hovering or selecting a card highlights its map pin and vice versa. Mobile users can toggle cleanly between **List** and **Map** views.
- **Price & Atmosphere Filters**: Filter by price tier (`€`, `€€`, `€€€`), **Open Now**, **Outdoor Terrace**, **Breakfast & Brunch**, **Dog Friendly**, and text search by café name or street.
- **Photo Gallery & Detail Drawer ("See the Vibe")**: Click any café to browse Google Place Photos with contributor attributions, verified Munich street addresses, direct **Open in Google Maps** links, opening hours, amenities, and recent Google reviews.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons
- **Maps & Places**: `@vis.gl/react-google-maps`, Google Maps JavaScript API (`marker` & `places` libraries)
- **Backend Proxy**: Node.js + Express (`server.ts`) for `/api/cafes`, `/api/places/:placeId`, and `/api/place-photo`

## Prerequisites

1. **Node.js** v22 or later
2. A **Google Cloud Project** with billing enabled and the following APIs enabled:
   - **Maps JavaScript API**
   - **Places API (New)**
3. A Google Maps Platform API key restricted to your allowed HTTP referrers and the two APIs above. See [API Key Best Practices](https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys).

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and add your Google Maps API key:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_GOOGLE_MAPS_API_KEY="YOUR_GOOGLE_MAPS_API_KEY"
   ```

3. **Start the development server** (runs on `http://localhost:3000`):
   ```bash
   npm run dev
   ```

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` |
| `npm run build` | Builds the production frontend bundle into `dist/` |
| `npm run start` | Runs `node server.ts` in production mode (`NODE_ENV=production`) |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |

## Deploying

### Full-Stack Node Hosting (Render, Railway, Cloud Run, Fly.io)
Build the client and start the Express server:
```bash
npm run build
NODE_ENV=production npm run start
```
Set `VITE_GOOGLE_MAPS_API_KEY` at build time (for the client bundle) and runtime (for the `/api/*` fallback routes).

### Static GitHub Pages (`github.io`)
When `VITE_GOOGLE_MAPS_API_KEY` is provided at build time, café searches, photos, and details run directly in the browser via the Google Maps JavaScript SDK (`Place.searchByText` and `place.fetchFields`):
1. If deploying to a project subpath (`https://<user>.github.io/<repo>/`), add `base: '/<repo>/'` in `vite.config.ts`.
2. Add `VITE_GOOGLE_MAPS_API_KEY` as a GitHub Actions repository secret and pass it during `npm run build`.
3. Deploy the generated `dist/` folder to GitHub Pages, and restrict your API key to your `https://<user>.github.io/*` HTTP referrer in Google Cloud Console.

## Terms & Attribution

This project uses Google Maps Platform services. Usage may incur costs against your Google Cloud billing account and is subject to the [Google Maps Platform Terms of Service](https://cloud.google.com/maps-platform/terms) and [Google Privacy Policy](https://policies.google.com/privacy).
