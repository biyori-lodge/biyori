const JMA_HEADERS = { "User-Agent": "Mozilla/5.0 (PensionWeatherWeb/1.0)" };

const WARNING_CODE_MAP = {
  "32": ["暴風雪特別警報", "special"],
  "33": ["大雨特別警報", "special"],
  "35": ["暴風特別警報", "special"],
  "36": ["大雪特別警報", "special"],
  "37": ["波浪特別警報", "special"],
  "38": ["高潮特別警報", "special"],
  "02": ["暴風雪警報", "warning"],
  "03": ["大雨警報", "warning"],
  "04": ["洪水警報", "warning"],
  "05": ["暴風警報", "warning"],
  "06": ["大雪警報", "warning"],
  "07": ["波浪警報", "warning"],
  "08": ["高潮警報", "warning"],
  "10": ["大雨注意報", "advisory"],
  "12": ["大雪注意報", "advisory"],
  "13": ["風雪注意報", "advisory"],
  "14": ["雷注意報", "advisory"],
  "15": ["強風注意報", "advisory"],
  "16": ["波浪注意報", "advisory"],
  "17": ["融雪注意報", "advisory"],
  "18": ["洪水注意報", "advisory"],
  "19": ["高潮注意報", "advisory"],
  "20": ["濃霧注意報", "advisory"],
  "21": ["乾燥注意報", "advisory"],
  "22": ["なだれ注意報", "advisory"],
  "23": ["低温注意報", "advisory"],
  "24": ["霜注意報", "advisory"],
  "25": ["着氷注意報", "advisory"],
  "26": ["着雪注意報", "advisory"],
  "27": ["その他の注意報", "advisory"]
};

const LEVEL_RANK = { none: 0, advisory: 1, warning: 2, special: 3 };

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const office = String(reqUrl.searchParams.get("office") || "").replace(/[^0-9]/g, "");
  const city = String(reqUrl.searchParams.get("city") || "").replace(/[^0-9]/g, "");
  const cityName = String(reqUrl.searchParams.get("name") || "").trim().slice(0, 30);

  const emptyRes = {
    ok: false,
    city_name: cityName,
    office_code: office,
    city_code: city,
    level: "none",
    items: [],
    report_hm: ""
  };

  if (office.length !== 6 || city.length !== 7) {
    return new Response(JSON.stringify(emptyRes), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" }
    });
  }

  const cacheKey = new Request(reqUrl.toString(), { method: "GET" });
  try {
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;
  } catch (_) {}

  const candidates = [office];
  if (!office.endsWith("0000")) {
    candidates.push(`${office.slice(0, 2)}0000`);
    if (office.startsWith("46")) candidates.push("460100");
  }

  let payload = null;
  for (const oc of candidates) {
    try {
      const res = await fetch(`https://www.jma.go.jp/bosai/warning/data/warning/${oc}.json`, {
        headers: JMA_HEADERS,
        cf: { cacheTtl: 600, cacheEverything: true }
      });
      if (res.ok) {
        payload = await res.json();
        break;
      }
    } catch (_) {}
  }

  if (!payload || typeof payload !== "object") {
    return new Response(JSON.stringify(emptyRes), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=180" }
    });
  }

  const out = { ...emptyRes, ok: true };
  const mHm = String(payload.reportDatetime || "").match(/T(\d{2}:\d{2})/);
  if (mHm) out.report_hm = mHm[1];

  const seen = new Set();
  const activeItems = [];
  for (const areaType of Array.isArray(payload.areaTypes) ? payload.areaTypes : []) {
    for (const area of Array.isArray(areaType?.areas) ? areaType.areas : []) {
      if (String(area?.code || "").trim() !== city) continue;
      for (const w of Array.isArray(area?.warnings) ? area.warnings : []) {
        const status = String(w?.status || "").trim();
        const code = String(w?.code || "").trim().padStart(2, "0");
        if (status !== "発表" && status !== "継続") continue;
        if (seen.has(code) || !WARNING_CODE_MAP[code]) continue;
        seen.add(code);
        const [name, level] = WARNING_CODE_MAP[code];
        activeItems.push({ code, name, level });
        if (LEVEL_RANK[level] > LEVEL_RANK[out.level]) {
          out.level = level;
        }
      }
    }
  }

  activeItems.sort((a, b) => (LEVEL_RANK[b.level] - LEVEL_RANK[a.level]) || a.code.localeCompare(b.code));
  out.items = activeItems;

  const response = new Response(JSON.stringify(out), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=900"
    }
  });
  try {
    context.waitUntil(caches.default.put(cacheKey, response.clone()));
  } catch (_) {}
  return response;
}