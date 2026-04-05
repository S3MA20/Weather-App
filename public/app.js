const input = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const suggestionsEl = document.getElementById("suggestions");
const weatherSection = document.getElementById("weather-section");
const errorEl = document.getElementById("error");
const weatherBgEl = document.getElementById("weather-bg");
const weatherEffectsEl = document.getElementById("weather-effects");

const placeTitle = document.getElementById("place-title");
const placeSub = document.getElementById("place-sub");
const summaryEl = document.getElementById("summary");
const tempEl = document.getElementById("temp");
const feelsEl = document.getElementById("feels");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const obsTimeEl = document.getElementById("obs-time");
const iconEl = document.getElementById("weather-icon");
const forecastEl = document.getElementById("forecast");

let debounce;
let activePlace = null;

/** Curated Unsplash photos (weather-themed); requires network for first paint of each type */
const ATMOSPHERE_BACKGROUNDS = {
  default: "",
  "clear-day":
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1920&q=80",
  "clear-night":
    "https://images.unsplash.com/photo-1444080748397-442cd95d3e68?auto=format&fit=crop&w=1920&q=80",
  partly:
    "https://images.unsplash.com/photo-1527482797697-8795b05a13fe?auto=format&fit=crop&w=1920&q=80",
  cloudy:
    "https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=1920&q=80",
  fog: "https://images.unsplash.com/photo-1485236715568-ddc5ee6ca227?auto=format&fit=crop&w=1920&q=80",
  rain: "https://images.unsplash.com/photo-1428592951351-090eb7cdee1e?auto=format&fit=crop&w=1920&q=80",
  snow: "https://images.unsplash.com/photo-1491002052544-05c896f648e8?auto=format&fit=crop&w=1920&q=80",
  thunder:
    "https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?auto=format&fit=crop&w=1920&q=80",
};

function atmosphereKeyFromCode(code, isDay) {
  if (code >= 95) return "thunder";
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return "snow";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code === 45 || code === 48) return "fog";
  if (code === 3) return "cloudy";
  if (code === 1 || code === 2) return "partly";
  if (code === 0) return isDay ? "clear-day" : "clear-night";
  return isDay ? "partly" : "cloudy";
}

function setDefaultAtmosphere() {
  weatherBgEl.classList.add("weather-bg--default");
  weatherBgEl.style.backgroundImage = "";
  weatherEffectsEl.className = "weather-effects";
  document.body.dataset.atmosphere = "default";
}

function setAtmosphereFromWeather(code, isDay) {
  const key = atmosphereKeyFromCode(code, isDay);
  document.body.dataset.atmosphere = key;
  weatherBgEl.classList.remove("weather-bg--default");
  const url = ATMOSPHERE_BACKGROUNDS[key];
  if (url) {
    weatherBgEl.style.backgroundImage = `url("${url}")`;
  }

  weatherEffectsEl.className = "weather-effects";
  if (key === "rain" || key === "thunder") {
    weatherEffectsEl.classList.add("effects-rain");
  }
  if (key === "snow") {
    weatherEffectsEl.classList.add("effects-snow");
  }
  if (key === "thunder") {
    weatherEffectsEl.classList.add("effects-lightning");
  }
}

function svgWrap(inner, size = 64, extraClass = "") {
  const cls = `w-ico${extraClass ? ` ${extraClass}` : ""}`;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}

function iconSvgForCode(code, isDay, size = 64, extraClass = "") {
  const sun = `<circle cx="30" cy="28" r="11" class="ico-stroke ico-fill-sun" stroke-width="2.25"/>
    <g class="ico-stroke ico-sun-rays" stroke-width="2.25" stroke-linecap="round">
      <path d="M30 9v4M30 43v4M9 28h4M47 28h4"/><path d="M14 14l3 3M43 43l3 3M46 14l-3 3M17 43l-3 3"/>
    </g>`;
  const moon = `<path class="ico-stroke ico-fill-moon" stroke-width="2.25" d="M38 11a14 14 0 1 0 12 24 11.5 11.5 0 1 1-12-24z"/>`;
  const cloud = `<path class="ico-stroke ico-fill-cloud" stroke-width="2" d="M46 40h4a8 8 0 0 0 0-16h-.2a10 10 0 0 0-19-3.5A10 10 0 0 0 14 36h6"/>`;
  const cloudFront = `<path class="ico-stroke ico-fill-cloud" stroke-width="2" d="M48 36h4a8 8 0 0 0 0-15h-.2a10 10 0 0 0-18.5-3.5A10 10 0 0 0 18 36h10"/>`;
  const cloudSmall = `<path class="ico-stroke ico-fill-cloud" stroke-width="1.75" d="M44 38h3a6.5 6.5 0 0 0 0-13h-.2a8 8 0 0 0-15-3.2A8 8 0 0 0 16 38h8"/>`;

  if (code === 0) {
    return svgWrap(isDay ? sun : moon, size, extraClass);
  }
  if (code === 1 || code === 2) {
    if (!isDay) {
      return svgWrap(
        `${moon}${cloudSmall}`,
        size,
        extraClass
      );
    }
    return svgWrap(
      `<circle cx="24" cy="26" r="9" class="ico-stroke ico-fill-sun" stroke-width="2"/>
      <g class="ico-stroke ico-sun-rays" stroke-width="2" stroke-linecap="round">
        <path d="M24 13v3M24 36v3M13 26h3M32 26h3"/><path d="M16 16l2 2M30 34l2 2M32 16l-2 2M18 34l-2 2"/>
      </g>${cloudFront}`,
      size,
      extraClass
    );
  }
  if (code === 3) {
    return svgWrap(
      `${cloud}<path class="ico-stroke ico-fill-cloud ico-cloud-back" stroke-width="2" d="M20 44h28a7 7 0 0 0 0-14h-.1a9 9 0 0 0-17-2.5"/>`,
      size,
      extraClass
    );
  }
  if (code === 45 || code === 48) {
    return svgWrap(
      `${cloudSmall}<path class="ico-stroke ico-fog-lines" stroke-width="2" stroke-linecap="round" d="M10 22h44M8 30h40M12 38h36"/>`,
      size,
      extraClass
    );
  }
  if (code >= 51 && code <= 67) {
    return svgWrap(
      `${cloud}<g class="ico-rain ico-drop" stroke-linecap="round" stroke-width="2"><path d="M22 46v10"/><path d="M32 44v12"/><path d="M42 46v10"/></g>`,
      size,
      extraClass
    );
  }
  if (code >= 71 && code <= 77) {
    return svgWrap(
      `${cloud}<g class="ico-snow" stroke-width="1.75" stroke-linecap="round"><path class="ico-stroke" d="M24 48l3.5 3.5m0-3.5L24 52M38 47l3.5 3.5m0-3.5L38 51"/></g>`,
      size,
      extraClass
    );
  }
  if (code >= 80 && code <= 82) {
    return svgWrap(
      `${cloud}<g class="ico-rain ico-drop" stroke-linecap="round" stroke-width="2"><path d="M18 44v8"/><path d="M28 42v11"/><path d="M38 44v9"/><path d="M48 42v8"/></g>`,
      size,
      extraClass
    );
  }
  if (code >= 85 && code <= 86) {
    return svgWrap(
      `${cloud}<g class="ico-snow"><circle class="ico-stroke" cx="26" cy="50" r="2"/><circle class="ico-stroke" cx="38" cy="48" r="2"/><circle class="ico-stroke" cx="48" cy="52" r="2"/></g>`,
      size,
      extraClass
    );
  }
  if (code >= 95) {
    return svgWrap(
      `${cloud}<path class="ico-bolt" d="M33 28l-9 13h9l-5 15 13-18h-8l5-10z"/>
      <g class="ico-rain ico-drop" stroke-linecap="round" stroke-width="1.75"><path d="M18 48v6"/><path d="M50 48v6"/></g>`,
      size,
      extraClass
    );
  }
  return svgWrap(isDay ? sun : moon, size, extraClass);
}

function forecastIconHtml(code) {
  return iconSvgForCode(code, true, 40, "w-ico--sm");
}

function hideError() {
  errorEl.classList.add("hidden");
  errorEl.textContent = "";
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.classList.remove("hidden");
}

function formatDateShort(iso) {
  const d = new Date(iso + (iso.includes("T") ? "" : "T12:00:00"));
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

async function runSearch() {
  const q = input.value.trim();
  hideError();
  suggestionsEl.classList.add("hidden");
  suggestionsEl.innerHTML = "";
  if (q.length < 2) {
    showError("Enter at least 2 characters.");
    return;
  }
  try {
    const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Search failed");
    const results = data.results ?? [];
    if (!results.length) {
      showError("No cities found. Try another spelling.");
      return;
    }
    suggestionsEl.innerHTML = "";
    results.forEach((item) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = item.label;
      btn.addEventListener("click", () => selectPlace(item));
      li.appendChild(btn);
      suggestionsEl.appendChild(li);
    });
    suggestionsEl.classList.remove("hidden");
  } catch (e) {
    showError(e.message || "Could not search.");
  }
}

async function selectPlace(place) {
  activePlace = place;
  input.value = place.name;
  suggestionsEl.classList.add("hidden");
  suggestionsEl.innerHTML = "";
  hideError();
  weatherSection.classList.add("hidden");

  try {
    const url = `/api/weather?lat=${place.latitude}&lon=${place.longitude}`;
    const r = await fetch(url);
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Weather failed");

    placeTitle.textContent = place.name;
    placeSub.textContent = [place.admin1, place.country].filter(Boolean).join(" · ");

    const cur = data.current;
    if (!cur) throw new Error("No current conditions returned.");

    setAtmosphereFromWeather(cur.weatherCode, cur.isDay);

    summaryEl.textContent = cur.summary;
    tempEl.textContent = `${Math.round(cur.temperatureC)}°`;
    feelsEl.textContent = `Feels like ${Math.round(cur.apparentC)}°`;
    humidityEl.textContent = `${cur.humidity}%`;
    windEl.textContent = `${Math.round(cur.windKmh)} km/h`;
    obsTimeEl.textContent = new Date(cur.time).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
    iconEl.innerHTML = iconSvgForCode(cur.weatherCode, cur.isDay);

    forecastEl.innerHTML = "";
    const d = data.daily;
    if (d && d.dates) {
      for (let i = 0; i < d.dates.length; i++) {
        const li = document.createElement("li");
        const ic = document.createElement("span");
        ic.className = "forecast-icon";
        ic.innerHTML = forecastIconHtml(d.codes[i]);
        const day = document.createElement("span");
        day.className = "day";
        day.textContent = formatDateShort(d.dates[i]);
        const desc = document.createElement("span");
        desc.className = "desc";
        desc.textContent = d.summaries[i] ?? "";
        const range = document.createElement("span");
        range.className = "range";
        const hi = Math.round(d.maxC[i]);
        const lo = Math.round(d.minC[i]);
        range.textContent = `${hi}° / ${lo}°`;
        li.append(ic, day, desc, range);
        forecastEl.appendChild(li);
      }
    }

    weatherSection.classList.remove("hidden");
  } catch (e) {
    setDefaultAtmosphere();
    showError(e.message || "Could not load weather.");
  }
}

searchBtn.addEventListener("click", runSearch);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    runSearch();
  }
});
input.addEventListener(
  "input",
  () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      const q = input.value.trim();
      if (q.length >= 2) runSearch();
      else {
        suggestionsEl.classList.add("hidden");
        suggestionsEl.innerHTML = "";
      }
    }, 320);
  },
  { passive: true }
);

document.addEventListener("click", (e) => {
  if (!suggestionsEl.contains(e.target) && e.target !== input && e.target !== searchBtn) {
    suggestionsEl.classList.add("hidden");
  }
});

setDefaultAtmosphere();
