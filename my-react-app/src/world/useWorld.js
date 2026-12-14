import { useEffect, useMemo, useState } from "react";
import { BIOME_IDS, HOME, buildWorld } from "./model";

const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${HOME.lat}&longitude=${HOME.lon}` +
  "&current=temperature_2m,weather_code,wind_speed_10m" +
  "&daily=sunrise,sunset&forecast_days=1" +
  `&timezone=${encodeURIComponent(HOME.tz)}`;

function minutesOf(isoLocal) {
  const [h, m] = isoLocal.slice(11, 16).split(":").map(Number);
  return h * 60 + m;
}

// Parse the response at the boundary; anything malformed counts as offline.
function parseWeather(json) {
  const c = json?.current;
  const d = json?.daily;
  if (!c || typeof c.weather_code !== "number" || !d?.sunrise?.[0] || !d?.sunset?.[0]) return null;
  return {
    code: c.weather_code,
    tempC: c.temperature_2m,
    windKmh: c.wind_speed_10m,
    sunrise: minutesOf(d.sunrise[0]),
    sunset: minutesOf(d.sunset[0]),
  };
}

// ?biome=desert&time=day sets the overrides, so a link can share a particular look.
function fromQuery(key, allowed) {
  const v = new URLSearchParams(window.location.search).get(key);
  return allowed.includes(v) ? v : null;
}

export function useWorld() {
  const [now, setNow] = useState(() => new Date());
  const [live, setLive] = useState(null);
  const [biomeOverride, setBiomeOverride] = useState(() => fromQuery("biome", BIOME_IDS));
  const [timeOverride, setTimeOverride] = useState(() => fromQuery("time", ["day", "night"]));

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch(WEATHER_URL)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => { if (!cancelled) setLive(parseWeather(json)); })
        .catch(() => { if (!cancelled) setLive(null); });
    load();
    const id = setInterval(load, 15 * 60 * 1000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const world = useMemo(
    () => buildWorld({ now, live, biomeOverride, timeOverride }),
    [now, live, biomeOverride, timeOverride]
  );

  return { world, biomeOverride, setBiomeOverride, timeOverride, setTimeOverride };
}
