// TEAMSPORA weather proxy. The WeatherAPI key lives only in the Cloudflare secret WEATHER_KEY.
export default {
  async fetch(request, env) {
    const j = (o, s) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
    const url = new URL(request.url);
    if (request.method !== "GET" || url.pathname !== "/weather") return j({ error: "not_found" }, 404);
    if (request.headers.get("X-TS-App") !== "teamspora") return j({ error: "forbidden" }, 403);
    const lat = parseFloat(url.searchParams.get("lat"));
    const lon = parseFloat(url.searchParams.get("lon"));
    const city = (url.searchParams.get("q") || "").trim();
    let q;
    if (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) q = lat.toFixed(1) + "," + lon.toFixed(1);
    else if (city.length >= 2 && city.length <= 80 && !/[&?#=\/\\<>]/.test(city)) q = city;
    else return j({ error: "bad_request" }, 400);
    if (!env.WEATHER_KEY) return j({ error: "not_configured" }, 500);
    const api = "https://api.weatherapi.com/v1/forecast.json?key=" + env.WEATHER_KEY +
      "&q=" + encodeURIComponent(q) + "&days=2&aqi=yes&alerts=no";
    const r = await fetch(api, { cf: { cacheTtl: 1800, cacheEverything: true } });
    if (r.status === 400) return j({ error: "place_not_found" }, 404);
    if (r.status === 429 || r.status === 403) return j({ error: "quota" }, 429);
    if (!r.ok) return j({ error: "upstream" }, 502);
    return new Response(await r.text(), { headers: { "content-type": "application/json", "cache-control": "public, max-age=1800" } });
  }
};
