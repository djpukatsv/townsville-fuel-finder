# ⛽ Townsville Fuel Finder

Real-time fuel prices for Townsville, Queensland.
Data from the Queensland Government Fuel Prices Direct API — updates every 15 minutes.

## Features
- ✅ Real-time prices (not monthly data)
- ✅ All fuel types (U91, E10, U95, U98, Diesel, Prem. Diesel)
- ✅ Station list sorted cheapest first
- ✅ Interactive map view
- ✅ Suburb filter
- ✅ Favourites (saved locally)
- ✅ PWA — installable on phone

## Quick Start (local)

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Deploy to Railway (recommended — free tier available)

1. Push this folder to a GitHub repo
2. Go to railway.app → New Project → Deploy from GitHub
3. Add environment variable: `QLD_FUEL_API_TOKEN=ef5efa6d-969e-40e4-b206-59f9a9ff89be`
4. Railway auto-detects Node.js and deploys
5. Connect your custom domain (townsvillefuelfinder.com) in Railway settings

## Deploy to Render (alternative free option)

1. Push to GitHub
2. Go to render.com → New Web Service
3. Build command: `npm install && npm run build`
4. Start command: `node dist/server/index.js`
5. Add env var: `QLD_FUEL_API_TOKEN=ef5efa6d-969e-40e4-b206-59f9a9ff89be`

## API Token
Your token: `ef5efa6d-969e-40e4-b206-59f9a9ff89be`
Source: fuelpricesqld.com.au (Queensland Government)
