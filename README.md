# Weather app

Search for a place, view current weather and a seven-day forecast. The interface uses backgrounds and light effects that follow the conditions (clear, rain, snow, thunder, and more).

## Stack

- **Backend:** Node.js and Express — serves the static app and proxies [Open-Meteo](https://open-meteo.com/) (forecast and geocoding). No API key is required.
- **Frontend:** HTML, CSS, and vanilla JavaScript.

## Run locally

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). To restart the server when files change:

```bash
npm run dev
```

## Deploy

This app needs a **Node** runtime because of Express and the `/api/*` routes. On a host such as [Render](https://render.com) or [Railway](https://railway.app), set the install command to `npm install` and the start command to `npm start`. The server uses `process.env.PORT` when the platform provides it.

## License

MIT
