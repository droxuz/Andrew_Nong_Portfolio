// The world model: pure functions from (time, weather, overrides) to what the scenes draw.

export const HOME = { name: "Toronto", lat: 43.7735, lon: -79.5019, tz: "America/Toronto" };

export const LAYERS = [
  { id: "sky", label: "Sky" },
  { id: "surface", label: "Surface" },
  { id: "underground", label: "Underground" },
  { id: "caverns", label: "Caverns" },
  { id: "underworld", label: "Underworld" },
];

export const BIOME_IDS = ["forest", "snow", "desert", "jungle"];

export const BIOMES = {
  forest: {
    label: "Forest",
    defaultWeather: "clear",
    top: ["#5CBB3F", "#4AA534", "#77CF52"],
    soil: ["#8B5A3C", "#7A4E34", "#9C6948"],
    soilWall: "#4A3024",
    stone: ["#7C7C88", "#6A6A76", "#8E8E9A"],
    cave: ["#6C6C78", "#5C5C68", "#7E7E8A"],
    caveWall: "#2A2730",
    hills: ["#5B9E77", "#457F5E"],
    tree: "oak",
  },
  snow: {
    label: "Snow",
    defaultWeather: "snow",
    top: ["#F4F8FC", "#E2ECF6", "#FFFFFF"],
    soil: ["#DCE8F3", "#C8D9EA", "#EAF2F9"],
    soilWall: "#6E8098",
    stone: ["#9AD3F2", "#7DBFE6", "#B9E3F8"],
    cave: ["#7FC2EA", "#64ABD9", "#A6DAF6"],
    caveWall: "#22344F",
    hills: ["#A9BDD3", "#8CA4BF"],
    tree: "pine",
  },
  desert: {
    label: "Desert",
    defaultWeather: "clear",
    top: ["#E7CC80", "#D8B86A", "#F1DC98"],
    soil: ["#DDBF72", "#CCAA5E", "#E9D08A"],
    soilWall: "#8E6A3D",
    stone: ["#BC9157", "#A87F49", "#CDA468"],
    cave: ["#B08550", "#9A7244", "#C29A62"],
    caveWall: "#43301C",
    hills: ["#DDBE7E", "#C9A464"],
    tree: "cactus",
  },
  jungle: {
    label: "Jungle",
    defaultWeather: "rain",
    top: ["#7FD13F", "#62B52D", "#98E05A"],
    soil: ["#5A4334", "#4C382B", "#6A5040"],
    soilWall: "#2E231B",
    stone: ["#4E3B2E", "#403024", "#5E8F2E"],
    cave: ["#4A392C", "#3C2E23", "#5A8A2C"],
    caveWall: "#1C1712",
    hills: ["#3F8C3B", "#2E6F31"],
    tree: "mahogany",
  },
};

// WMO weather codes (Open-Meteo) to the handful of kinds the scenes can draw.
export function weatherKind(code) {
  if (code == null) return "clear";
  if (code <= 1) return "clear";
  if (code <= 3 || code === 45 || code === 48) return "cloudy";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "rain";
}

const KIND_LABEL = { clear: "Clear", cloudy: "Cloudy", rain: "Rain", snow: "Snow", storm: "Thunderstorm" };

function seasonOf(month) {
  if (month === 12 || month <= 2) return "winter";
  if (month <= 5) return "spring";
  if (month <= 8) return "summer";
  return "fall";
}

// The surface biome follows the weather first, then the season.
export function pickBiome(kind, tempC, month) {
  const season = seasonOf(month);
  if (kind === "snow") return { biome: "snow", reason: `It’s snowing in ${HOME.name}` };
  if (season === "winter") return { biome: "snow", reason: `It’s winter in ${HOME.name}` };
  if (tempC != null && tempC >= 25) return { biome: "desert", reason: `It’s ${Math.round(tempC)}°C in ${HOME.name}` };
  if (season === "summer") return { biome: "desert", reason: `It’s summer in ${HOME.name}` };
  if (season === "spring") return { biome: "jungle", reason: `It’s spring in ${HOME.name}` };
  return { biome: "forest", reason: `It’s fall in ${HOME.name}` };
}

// Wall-clock parts in the home time zone.
export function homeClock(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: HOME.tz, hour12: false, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric",
  }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  const hour = get("hour") % 24;
  return { month: get("month"), day: get("day"), minutes: hour * 60 + get("minute") };
}

export function formatMinutes(m) {
  const h = Math.floor(m / 60) % 24;
  const mm = String(Math.floor(m % 60)).padStart(2, "0");
  return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? "AM" : "PM"}`;
}

// Rough sunrise and sunset for home, used when the weather service is unreachable.
function approxSun(date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start) / 86400000);
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
  const rad = Math.PI / 180;
  const cosH = -Math.tan(HOME.lat * rad) * Math.tan(decl * rad);
  const halfDay = (Math.acos(Math.max(-1, Math.min(1, cosH))) / rad) * 4;
  const utcOffset = -new Date(date.toLocaleString("en-US", { timeZone: "UTC" })).getTime() / 60000 +
    new Date(date.toLocaleString("en-US", { timeZone: HOME.tz })).getTime() / 60000;
  const noon = 720 - HOME.lon * 4 + utcOffset;
  return { sunrise: noon - halfDay, sunset: noon + halfDay };
}

// 0 = new moon, 0.5 = full moon.
export function moonPhase(date) {
  const synodic = 29.530588853;
  const knownNew = Date.UTC(2000, 0, 6, 18, 14);
  const days = (date.getTime() - knownNew) / 86400000;
  return (((days % synodic) + synodic) % synodic) / synodic;
}

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const x = hex(a), y = hex(b);
  const k = Math.max(0, Math.min(1, t));
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("");
}

const SKY = {
  night: ["#060A22", "#18224A"],
  twilight: ["#2A3576", "#E9895A"],
  day: ["#2C6BD4", "#8FCBFF"],
  storm: ["#3A4352", "#76808E"],
};

// Sun and moon positions as 0..1 progress across their arcs, plus sky colours.
export function skyAt(minutes, sunrise, sunset, kind) {
  const dayLen = sunset - sunrise;
  const isDay = minutes >= sunrise && minutes < sunset;
  const sunP = (minutes - sunrise) / dayLen;
  const nightLen = 1440 - dayLen;
  const moonP = (((minutes - sunset) % 1440) + 1440) % 1440 / nightLen;
  const altitude = isDay ? Math.sin(sunP * Math.PI) : -Math.sin(Math.min(1, moonP) * Math.PI);

  let top, bottom;
  if (altitude >= 0.25) [top, bottom] = SKY.day;
  else if (altitude >= 0) {
    const t = altitude / 0.25;
    top = mix(SKY.twilight[0], SKY.day[0], t);
    bottom = mix(SKY.twilight[1], SKY.day[1], t);
  } else if (altitude >= -0.2) {
    const t = -altitude / 0.2;
    top = mix(SKY.twilight[0], SKY.night[0], t);
    bottom = mix(SKY.twilight[1], SKY.night[1], t);
  } else [top, bottom] = SKY.night;

  const gloom = kind === "storm" ? 0.7 : kind === "rain" || kind === "snow" ? 0.5 : kind === "cloudy" ? 0.25 : 0;
  const dayness = Math.max(0, Math.min(1, (altitude + 0.2) / 0.45));
  top = mix(top, SKY.storm[0], gloom * dayness);
  bottom = mix(bottom, SKY.storm[1], gloom * dayness);

  return {
    top, bottom, isDay,
    sun: isDay ? sunP : null,
    moon: isDay ? null : Math.min(1, moonP),
    darkness: 1 - dayness, // 0 in full day, 1 at night
  };
}

// Combine live data and visitor overrides into one description of the world.
export function buildWorld({ now, live, biomeOverride, timeOverride }) {
  const clock = homeClock(now);
  const sun = live?.sunrise != null ? { sunrise: live.sunrise, sunset: live.sunset } : approxSun(now);

  const liveKind = live ? weatherKind(live.code) : "clear";
  const picked = pickBiome(live ? liveKind : null, live?.tempC ?? null, clock.month);
  const biome = biomeOverride ?? picked.biome;

  let kind = liveKind;
  if (biomeOverride) {
    const typical = BIOMES[biomeOverride].defaultWeather;
    kind = liveKind === "rain" || liveKind === "storm" ? (biomeOverride === "snow" ? "snow" : biomeOverride === "desert" ? "clear" : liveKind) : typical;
  }

  const minutes = timeOverride === "day" ? (sun.sunrise + sun.sunset) / 2
    : timeOverride === "night" ? (sun.sunset + 1440 + sun.sunrise) / 2 % 1440
    : clock.minutes;

  return {
    biome,
    reason: biomeOverride ? `You picked the ${BIOMES[biomeOverride].label.toLowerCase()}` : picked.reason,
    live: Boolean(live),
    weather: {
      kind,
      label: KIND_LABEL[kind],
      tempC: live?.tempC ?? null,
      windKmh: live?.windKmh ?? 12,
    },
    timeLabel: formatMinutes(clock.minutes),
    sky: skyAt(minutes, sun.sunrise, sun.sunset, kind),
    moonPhase: moonPhase(now),
  };
}
