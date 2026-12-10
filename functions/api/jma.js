const JMA_WMAP_LIST_URL = "https://www.jma.go.jp/bosai/weather_map/data/list.json";
const JMA_WMAP_PNG_BASE = "https://www.jma.go.jp/bosai/weather_map/data/png/";
const HIMAWARI_BASE = "https://www.data.jma.go.jp/mscweb/data/himawari/img/jpn/jpn_b13_";
const HOLIDAYS_JP_URL = "https://holidays-jp.github.io/api/v1/date.json";

const pad2 = (n) => String(n).padStart(2, "0");

function formatJstLabel(utcDate) {
  const jst = new Date(utcDate.getTime() + 9 * 3600 * 1000);
  return `${pad2(jst.getUTCMonth() + 1)}/${pad2(jst.getUTCDate())} ${pad2(jst.getUTCHours())}:${pad2(jst.getUTCMinutes())}`;
}

function parseJmaFileJst(filename) {
  const m = String(filename || "").match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})/);
  if (!m) return "";
  const utc = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
  return formatJstLabel(utc);
}

async function checkHimawariFresh(tUtc, nowUtc) {
  const hhmm = `${pad2(tUtc.getUTCHours())}${pad2(tUtc.getUTCMinutes())}`;
  const rawUrl = `${HIMAWARI_BASE}${hhmm}.jpg`;
  try {
    const res = await fetch(rawUrl, { method: "HEAD" });
    if (!res.ok) return null;
    const lm = res.headers.get("Last-Modified");
    if (!lm) return null;
    const lmMs = Date.parse(lm);
    if (Number.isNaN(lmMs)) return null;
    if (lmMs >= tUtc.getTime() - 5 * 60 * 1000 && lmMs <= nowUtc.getTime() + 3600 * 1000) {
      const ver = `${tUtc.getUTCFullYear()}${pad2(tUtc.getUTCMonth() + 1)}${pad2(tUtc.getUTCDate())}${hhmm}`;
      return { url: `${rawUrl}?v=${ver}`, jst: formatJstLabel(tUtc) };
    }
  } catch (_) {}
  return null;
}

async function fetchHimawariFrames() {
  const nowUtc = new Date();
  const baseMs = nowUtc.getTime() - 10 * 60 * 1000;
  const startUtc = new Date(baseMs);
  startUtc.setUTCMinutes(Math.floor(startUtc.getUTCMinutes() / 10) * 10, 0, 0);

  const probeTimes = Array.from({ length: 10 }, (_, i) => new Date(startUtc.getTime() - i * 10 * 60 * 1000));
  const probeResults = await Promise.all(probeTimes.map((t) => checkHimawariFresh(t, nowUtc)));
  let latestIdx = probeResults.findIndex((r) => r !== null);

  if (latestIdx === -1) {
    const fbBase = new Date(nowUtc.getTime() - 90 * 60 * 1000);
    fbBase.setUTCMinutes(Math.floor(fbBase.getUTCMinutes() / 10) * 10, 0, 0);
    const fb = [];
    for (let i = 11; i >= 0; i--) {
      const t = new Date(fbBase.getTime() - i * 30 * 60 * 1000);
      const hhmm = `${pad2(t.getUTCHours())}${pad2(t.getUTCMinutes())}`;
      const ver = `${t.getUTCFullYear()}${pad2(t.getUTCMonth() + 1)}${pad2(t.getUTCDate())}${hhmm}`;
      fb.push({ url: `${HIMAWARI_BASE}${hhmm}.jpg?v=${ver}`, jst: formatJstLabel(t) });
    }
    return fb;
  }

  const latestUtc = probeTimes[latestIdx];
  const latestFrame = probeResults[latestIdx];
  const olderTimes = Array.from({ length: 11 }, (_, i) => new Date(latestUtc.getTime() - (i + 1) * 30 * 60 * 1000));
  const olderFrames = await Promise.all(olderTimes.map((t) => checkHimawariFresh(t, nowUtc)));
  const valid = olderFrames.filter(Boolean).reverse();
  valid.push(latestFrame);
  return valid;
}

async function fetchWeatherMaps() {
  const result = { near: {} };
  try {
    const res = await fetch(JMA_WMAP_LIST_URL);
    if (!res.ok) return result;
    const data = await res.json();
    const candidates = [data?.near, data?.near_monochrome];
    for (const key of ["now", "ft24", "ft48"]) {
      let chosen = "";
      for (const src of candidates) {
        if (src && Array.isArray(src[key]) && src[key].length > 0) {
          const sorted = src[key].map((x) => String(x || "").trim()).filter(Boolean).sort();
          if (sorted.length > 0) {
            chosen = sorted[sorted.length - 1];
            break;
          }
        }
      }
      if (chosen) {
        result.near[key] = { url: `${JMA_WMAP_PNG_BASE}${chosen}`, jst: parseJmaFileJst(chosen) };
      }
    }
  } catch (_) {}
  return result;
}

async function fetchHolidays() {
  try {
    const res = await fetch(HOLIDAYS_JP_URL);
    if (res.ok) return await res.json();
  } catch (_) {}
  return {};
}

export async function onRequestGet(context) {
  const cacheKey = new Request(context.request.url, { method: "GET" });
  try {
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;
  } catch (_) {}

  const [himawari, wmap, holidays] = await Promise.all([
    fetchHimawariFrames(),
    fetchWeatherMaps(),
    fetchHolidays(),
  ]);

  const response = new Response(
    JSON.stringify({ updated_at: new Date().toISOString(), himawari, wmap, holidays }),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    }
  );

  try {
    context.waitUntil(caches.default.put(cacheKey, response.clone()));
  } catch (_) {}

  return response;
}