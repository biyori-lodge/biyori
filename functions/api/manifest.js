export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const rawSlug = (url.searchParams.get("s") || "demo").trim();
  const slug = rawSlug.replace(/[^a-zA-Z0-9_-]/g, "") || "demo";
  const isOwner = url.searchParams.get("role") === "owner";
  const ownerKey = String(url.searchParams.get("k") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);

  const appScope = isOwner
    ? `/owner/${encodeURIComponent(slug)}/`
    : `/p/${encodeURIComponent(slug)}/`;
  const startUrl = isOwner
    ? `${appScope}?k=${encodeURIComponent(ownerKey)}`
    : appScope;

  let name = isOwner ? "オーナーひと言投稿" : "気象＆ライブモニター";
  let shortName = isOwner ? "ひと言投稿" : "気象モニター";

  try {
    const jsonRes = await context.env.ASSETS.fetch(
      new Request(`${url.origin}/sites/${slug}.json`)
    );
    if (jsonRes.ok) {
      const site = await jsonRes.json();
      if (site.name) {
        name = isOwner ? `${site.name}｜ひと言投稿` : `${site.name}｜気象＆ライブモニター`;
        shortName = isOwner ? "ひと言投稿" : (site.app_short_name || site.name);
      }
    }
  } catch (_) {}

  const iconCandidates = isOwner
    ? [`/sites/${slug}_owner.png`, "/owner-icon.png", `/sites/${slug}.png`, "/icon-512.png", "/icon.png"]
    : [`/sites/${slug}.png`, "/icon-512.png", "/icon.png"];

  let iconPath = "/icon-512.png";
  for (const cand of iconCandidates) {
    try {
      const headRes = await context.env.ASSETS.fetch(
        new Request(`${url.origin}${cand}`, { method: "HEAD" })
      );
      if (headRes.ok) {
        iconPath = cand;
        break;
      }
    } catch (_) {}
  }

  const icons = [
    {
      src: iconPath,
      sizes: "512x512",
      type: "image/png",
      purpose: "any maskable",
    },
  ];
  if (iconPath === "/icon-512.png") {
    icons.unshift({
      src: "/icon-192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any maskable",
    });
  }

  const manifest = {
    id: appScope,
    name,
    short_name: shortName,
    start_url: startUrl,
    scope: appScope,
    display: "standalone",
    background_color: isOwner ? "#1C1917" : "#0B1120",
    theme_color: isOwner ? "#B45309" : "#0B1120",
    icons,
  };

  return new Response(JSON.stringify(manifest), {
    headers: {
      "content-type": "application/manifest+json; charset=utf-8",
      "cache-control": isOwner ? "no-store" : "public, max-age=60",
    },
  });
}