import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

const WMO_CODES = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Dense drizzle",
  56: "Freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

function weatherLabel(code) {
  return WMO_CODES[code] ?? "Unknown";
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Upstream ${res.status}`);
  return res.json();
}

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/search", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (q.length < 2) {
    return res.json({ results: [] });
  }
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", q);
    url.searchParams.set("count", "8");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");
    const data = await fetchJson(url.toString());
    const results = (data.results ?? []).map((r) => ({
      id: `${r.latitude},${r.longitude}`,
      name: r.name,
      admin1: r.admin1,
      country: r.country,
      latitude: r.latitude,
      longitude: r.longitude,
      label: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
    }));
    res.json({ results });
  } catch (e) {
    res.status(502).json({ error: "Search failed", detail: String(e.message) });
  }
});

app.get("/api/weather", async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: "lat and lon are required numbers" });
  }
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set("current", [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "is_day",
    ].join(","));
    url.searchParams.set("daily", [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
    ].join(","));
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("forecast_days", "7");

    const data = await fetchJson(url.toString());
    const cur = data.current;
    const daily = data.daily;

    const payload = {
      timezone: data.timezone,
      current: cur
        ? {
            time: cur.time,
            temperatureC: cur.temperature_2m,
            apparentC: cur.apparent_temperature,
            humidity: cur.relative_humidity_2m,
            windKmh: cur.wind_speed_10m,
            windDir: cur.wind_direction_10m,
            isDay: Boolean(cur.is_day),
            weatherCode: cur.weather_code,
            summary: weatherLabel(cur.weather_code),
          }
        : null,
      daily: daily
        ? {
            dates: daily.time,
            codes: daily.weather_code,
            maxC: daily.temperature_2m_max,
            minC: daily.temperature_2m_min,
            summaries: (daily.weather_code ?? []).map(weatherLabel),
          }
        : null,
    };
    res.json(payload);
  } catch (e) {
    res.status(502).json({ error: "Weather fetch failed", detail: String(e.message) });
  }
});

app.listen(PORT, () => {
  console.log(`Weather app: http://localhost:${PORT}`);
});
