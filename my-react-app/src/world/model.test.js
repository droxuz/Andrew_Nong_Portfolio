import { pickBiome, weatherKind, skyAt, buildWorld } from "./model";

describe("pickBiome", () => {
  test("snowfall gives the snow biome in any season", () => {
    expect(pickBiome("snow", 2, 4).biome).toBe("snow");
  });
  test("winter gives the snow biome", () => {
    expect(pickBiome("clear", -3, 12).biome).toBe("snow");
  });
  test("summer or warm weather gives the desert", () => {
    expect(pickBiome("clear", 20, 7).biome).toBe("desert");
    expect(pickBiome("clear", 27, 10).biome).toBe("desert");
  });
  test("spring gives the jungle", () => {
    expect(pickBiome("rain", 12, 4).biome).toBe("jungle");
  });
  test("fall gives the forest", () => {
    expect(pickBiome("cloudy", 11, 10).biome).toBe("forest");
  });
});

test("weather codes map to drawable kinds", () => {
  expect(weatherKind(0)).toBe("clear");
  expect(weatherKind(3)).toBe("cloudy");
  expect(weatherKind(63)).toBe("rain");
  expect(weatherKind(73)).toBe("snow");
  expect(weatherKind(95)).toBe("storm");
});

describe("skyAt", () => {
  const sunrise = 7 * 60, sunset = 17 * 60;
  test("the sun is up and centred at midday", () => {
    const sky = skyAt(12 * 60, sunrise, sunset, "clear");
    expect(sky.isDay).toBe(true);
    expect(sky.sun).toBeCloseTo(0.5, 1);
    expect(sky.darkness).toBe(0);
  });
  test("the moon is up and the sky is dark at midnight", () => {
    const sky = skyAt(0, sunrise, sunset, "clear");
    expect(sky.isDay).toBe(false);
    expect(sky.moon).toBeGreaterThan(0);
    expect(sky.darkness).toBe(1);
  });
});

test("a visitor's biome choice overrides the live one", () => {
  const live = { code: 73, tempC: -4, windKmh: 20, sunrise: 450, sunset: 1000 };
  const world = buildWorld({ now: new Date("2026-12-13T17:00:00Z"), live, biomeOverride: "desert", timeOverride: null });
  expect(world.biome).toBe("desert");
  expect(world.weather.kind).toBe("clear");
});
