// The field overview and full flight tool share the same units, location and freshness check.
window.LaBFieldForecast = (() => {
  const DEFAULT_LAT = 42.67;
  const DEFAULT_LON = -83.03;
  const cache = new Map();
  const inflight = new Map();

  function buildUrl(lat, lon) {
    return (
      "https://api.open-meteo.com/v1/forecast?latitude=" +
      encodeURIComponent(lat) +
      "&longitude=" +
      encodeURIComponent(lon) +
      "&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility,precipitation,cloud_cover" +
      "&hourly=temperature_2m,weather_code,wind_speed_10m,wind_speed_80m,wind_direction_10m,wind_gusts_10m,visibility,precipitation,precipitation_probability,cloud_cover" +
      "&forecast_hours=15&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto"
    );
  }

  async function load(opts) {
    const o = opts || {};
    const lat = Number.isFinite(o.lat) ? Number(o.lat.toFixed(4)) : DEFAULT_LAT;
    const lon = Number.isFinite(o.lon) ? Number(o.lon.toFixed(4)) : DEFAULT_LON;
    const key = lat + "," + lon;
    const force = Boolean(o.force);

    const hit = cache.get(key);
    if (!force && hit && Date.now() - hit.at < 600000) return hit.data;
    if (!force && inflight.has(key)) return inflight.get(key);

    const task = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        const response = await fetch(buildUrl(lat, lon), {
          signal: controller.signal,
        });
        if (!response.ok) throw Error("Forecast unavailable");
        const data = await response.json();
        const w = data.current;
        if (
          !w ||
          ![
            w.wind_speed_10m,
            w.wind_gusts_10m,
            w.wind_direction_10m,
            w.temperature_2m,
          ].every(Number.isFinite)
        )
          throw Error("Missing readings");
        const time =
          Date.parse(w.time + "Z") - (data.utc_offset_seconds || 0) * 1000;
        const stale = !Number.isFinite(time) || Date.now() - time > 10800000;
        const result = { ...data, stale };
        cache.set(key, { at: Date.now(), data: result });
        return result;
      } finally {
        clearTimeout(timer);
        inflight.delete(key);
      }
    })();

    inflight.set(key, task);
    return task;
  }

  return { load };
})();
