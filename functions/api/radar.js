const JMA_HEADERS = { "User-Agent": "Mozilla/5.0 (PensionWeatherWeb/1.0)" };

function parseUtcMs(ts) {
  const s = String(ts || "").trim();
  if (!/^\d{14}$/.test(s)) return null;
  return Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10), +s.slice(10, 12), +s.slice(12, 14));
}

function formatUtcTs(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

function formatJst(ms) {
  const d = new Date(ms + 9 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

function latLonToTile(lat, lon, z) {
  const n = Math.pow(2, z);
  const rad = (lat * Math.PI) / 180;
  return {
    z,
    x: Math.floor(((lon + 180) / 360) * n),
    y: Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n)
  };
}

async function fetchJson(url) {
  try {
    const res = await fetch(url, { headers: JMA_HEADERS, cf: { cacheTtl: 1800, cacheEverything: true } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function probeZoom(rainInfo, lat, lon) {
  if (!rainInfo) return { z: null, statuses: {} };
  const zooms = [8, 6, 4];
  const results = await Promise.all(
    zooms.map(async (z) => {
      const t = latLonToTile(lat, lon, z);
      const url = `https://www.jma.go.jp/bosai/jmatile/data/${rainInfo.kind}/${rainInfo.base}/none/${rainInfo.valid}/surf/${rainInfo.elem}/${t.z}/${t.x}/${t.y}.png`;
      try {
        const res = await fetch(url, { headers: JMA_HEADERS, cf: { cacheTtl: 1800, cacheEverything: true } });
        if (res.body) { try { await res.body.cancel(); } catch {} }
        return [z, res.status];
      } catch {
        return [z, 0];
      }
    })
  );
  const statuses = {};
  let chosen = null;
  for (const [z, st] of results) {
    statuses[`z${z}`] = st;
    if (chosen === null && st === 200) chosen = z;
  }
  return { z: chosen, statuses };
}

function nearest(list, targetMs, maxMs = 3600000) {
  let best = null, bestDiff = maxMs + 1;
  for (const item of list) {
    const diff = Math.abs(item.ms - targetMs);
    if (diff < bestDiff) { bestDiff = diff; best = item; }
  }
  return best;
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const qLat = Number(reqUrl.searchParams.get("lat"));
  const qLon = Number(reqUrl.searchParams.get("lon"));
  const probeLat = Number.isFinite(qLat) && qLat >= 20 && qLat <= 50 ? qLat : 35.68;
  const probeLon = Number.isFinite(qLon) && qLon >= 120 && qLon <= 150 ? qLon : 139.76;

  const [rasrfList, snowList] = await Promise.all([
    fetchJson("https://www.jma.go.jp/bosai/jmatile/data/rasrf/targetTimes.json"),
    fetchJson("https://www.jma.go.jp/bosai/jmatile/data/snow/targetTimes.json")
  ]);

  // 1. 雨（rasrf）：実況(bt===vt) と 予報(vt>bt, basetime別) に仕分け
  const obsMap = new Map();
  const fcstByBase = new Map();
  for (const it of Array.isArray(rasrfList) ? rasrfList : []) {
    const vt = String(it?.validtime || ""), bt = String(it?.basetime || "");
    const elems = Array.isArray(it?.elements) ? it.elements : [];
    if (!vt || !bt || (elems.length && !elems.includes("rasrf"))) continue;
    const vMs = parseUtcMs(vt), bMs = parseUtcMs(bt);
    if (vMs === null || bMs === null) continue;

    const rec = { base: bt, valid: vt, kind: "rasrf", elem: "rasrf", ms: vMs };
    if (bt === vt) {
      obsMap.set(vt, rec);
    } else if (vMs > bMs && vMs - bMs <= 6 * 3600000 + 300000) {
      if (!fcstByBase.has(bt)) fcstByBase.set(bt, new Map());
      fcstByBase.get(bt).set(vt, rec);
    }
  }

  // 2. 雪（snow）：validtime ごとに最新の basetime を保持
  const snowMap = new Map();
  let snowElem = "snowf03h";
  for (const it of Array.isArray(snowList) ? snowList : []) {
    const vt = String(it?.validtime || ""), bt = String(it?.basetime || "");
    const elems = Array.isArray(it?.elements) ? it.elements : [];
    const chosen = ["snowf03h", "snowf06h", "snowd"].find((e) => elems.includes(e));
    const vMs = parseUtcMs(vt);
    if (!vt || !bt || !chosen || vMs === null) continue;
    const prev = snowMap.get(vt);
    if (!prev || bt > prev.base) {
      snowMap.set(vt, { base: bt, valid: vt, elem: chosen, ms: vMs });
      snowElem = chosen;
    }
  }

  const obsAll = Array.from(obsMap.values()).sort((a, b) => a.ms - b.ms);
  const snowAll = Array.from(snowMap.values()).sort((a, b) => a.ms - b.ms);

  // 3. 最優先：直近の正時(:00)発表セット（+1h〜+6hの未来タイルが生きていれば正時ジャストで組む）
  let mode = "latest";
  let nowObs = null;
  let pastObs = [];
  let futureList = [];
  let fcstProbe = { z: null, statuses: {} };

  const hourlyObsDesc = obsAll.filter((o) => o.valid.endsWith("0000")).reverse().slice(0, 2);
  for (const cand of hourlyObsDesc) {
    const sample1h = {
      base: cand.valid,
      valid: formatUtcTs(cand.ms + 3600000),
      kind: "rasrf",
      elem: "rasrf",
      ms: cand.ms + 3600000
    };
    const p = await probeZoom(sample1h, probeLat, probeLon);
    if (p.z !== null) {
      mode = "hourly";
      nowObs = cand;
      pastObs = obsAll.filter((o) => o.ms < cand.ms && o.valid.endsWith("0000")).slice(-3);
      futureList = [1, 2, 3, 4, 5, 6].map((h) => ({
        base: cand.valid,
        valid: formatUtcTs(cand.ms + h * 3600000),
        kind: "rasrf",
        elem: "rasrf",
        ms: cand.ms + h * 3600000
      }));
      fcstProbe = p;
      break;
    }
  }

  // 4. フォールバック：正時発表の未来タイルが取得できない場合のみ最新の10分更新セットを使用
  if (mode !== "hourly") {
    const bases = Array.from(fcstByBase.entries())
      .map(([bt, m]) => ({ bt, bMs: parseUtcMs(bt), list: Array.from(m.values()).sort((a, b) => a.ms - b.ms) }))
      .sort((a, b) => b.bMs - a.bMs);
    const picked = bases.find((b) => b.list.length >= 3) || bases[0] || null;

    const anchorMs = picked?.bMs ?? obsAll.at(-1)?.ms ?? Date.now();
    nowObs = (picked && obsMap.get(picked.bt)) || nearest(obsAll, anchorMs, 3600000) || obsAll.at(-1) || null;
    pastObs = obsAll.filter((o) => o.ms <= anchorMs - 30 * 60000 && o.valid.endsWith("0000")).slice(-3);
    futureList = picked ? picked.list.slice(0, 6) : [];
    fcstProbe = await probeZoom(futureList[0] || null, probeLat, probeLon);
  }

  const obsProbe = await probeZoom(nowObs || pastObs[0] || null, probeLat, probeLon);
  const obsZ = obsProbe.z ?? 8;
  const fcstZ = fcstProbe.z ?? 4;

  const frames = [];
  const add = (r, isPast, isNow, isFuture) => {
    if (!r) return;
    const s = nearest(snowAll, r.ms, 3600000);
    frames.push({
      validtime: r.valid,
      jst: formatJst(r.ms),
      isNow,
      isPast,
      isFuture,
      rain: { base: r.base, valid: r.valid, kind: r.kind, elem: r.elem, z: isFuture ? fcstZ : obsZ },
      snow: s ? { base: s.base, valid: s.valid, elem: s.elem } : null
    });
  };

  pastObs.forEach((r) => add(r, true, false, false));
  if (nowObs) add(nowObs, false, true, false);
  futureList.forEach((r) => add(r, false, false, true));

  const nowIdx = Math.max(0, frames.findIndex((f) => f.isNow));
  return new Response(
    JSON.stringify({
      ver: 7,
      mode,
      frames,
      nowIdx,
      hasSnow: frames.some((f) => f.snow !== null),
      snowElem,
      probe: { obs: obsProbe.statuses, fcst: fcstProbe.statuses }
    }),
    { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=1800" } }
  );
}