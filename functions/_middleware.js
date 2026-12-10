function withSecurityHeaders(response, isOwnerPage = false) {
  const res = new Response(response.body, response);
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Permissions-Policy", "geolocation=(), camera=()");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (isOwnerPage) {
    res.headers.set("Cache-Control", "no-store");
  }
  return res;
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const escAttr = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));

  async function resolveIcon(candidates) {
    for (const cand of candidates) {
      try {
        const res = await context.env.ASSETS.fetch(new Request(`${url.origin}${cand}`, { method: "HEAD" }));
        if (res.ok) return cand;
      } catch (_) {}
    }
    return "/icon-512.png";
  }

  async function loadSiteJson(slug) {
    try {
      const jsonRes = await context.env.ASSETS.fetch(new Request(`${url.origin}/sites/${slug}.json`));
      if (jsonRes.ok) return await jsonRes.json();
    } catch (_) {}
    return null;
  }

  // 0. biyori 案内ページ（/about/）
  if (url.pathname === "/about" || url.pathname === "/about/") {
    if (url.pathname === "/about") {
      return Response.redirect(`${url.origin}/about/${url.search || ""}`, 302);
    }
    const res = await context.env.ASSETS.fetch(new Request(`${url.origin}/about.html`));
    return withSecurityHeaders(res, false);
  }

  // 1. 旧URL（/?s=宿ID や /）へ来た場合は /p/<宿ID>/ へ自動リダイレクト
  if (url.pathname === "/" || url.pathname === "/index.html") {
    const rawSlug = (url.searchParams.get("s") || "demo").trim();
    const slug = rawSlug.replace(/[^a-zA-Z0-9_-]/g, "") || "demo";
    return Response.redirect(`${url.origin}/p/${encodeURIComponent(slug)}/`, 302);
  }

  // 2. 旧オーナーURL（/owner.html?id=<slug>&k=<token>）は独立スコープ /owner/<slug>/?k=<token> へ転送
  if (url.pathname === "/owner.html") {
    const slug = (url.searchParams.get("id") || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const ownerKey = (url.searchParams.get("k") || "").replace(/[^A-Za-z0-9_-]/g, "");
    if (slug && ownerKey) {
      return Response.redirect(
        `${url.origin}/owner/${encodeURIComponent(slug)}/?k=${encodeURIComponent(ownerKey)}`,
        302
      );
    }
    return withSecurityHeaders(await context.next(), true);
  }

  // 3. オーナー専用独立スコープ（/owner/<slug>/?k=<token>）
  const ownerMatch = url.pathname.match(/^\/owner\/([a-zA-Z0-9_-]+)(\/)?$/);
  if (ownerMatch) {
    const slug = ownerMatch[1];
    const ownerKey = (url.searchParams.get("k") || "").replace(/[^A-Za-z0-9_-]/g, "");
    if (!ownerMatch[2]) {
      return Response.redirect(
        `${url.origin}/owner/${encodeURIComponent(slug)}/${ownerKey ? `?k=${encodeURIComponent(ownerKey)}` : ""}`,
        302
      );
    }

    const res = await context.env.ASSETS.fetch(new Request(`${url.origin}/owner.html`));
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return withSecurityHeaders(res, true);

    const site = await loadSiteJson(slug);
    const pageTitle = site?.name ? `${site.name}｜ひと言投稿` : "ひと言投稿｜オーナー専用";
    const iconPath = await resolveIcon([`/sites/${slug}_owner.png`, "/owner-icon.png", `/sites/${slug}.png`, "/icon-512.png", "/icon.png"]);
    const manifestHref = `/api/manifest?role=owner&s=${encodeURIComponent(slug)}&k=${encodeURIComponent(ownerKey)}`;

    const rewritten = new HTMLRewriter()
      .on("title", { element(el) { el.setInnerContent(pageTitle); } })
      .on("head", {
        element(el) {
          el.append(
            `<meta name="referrer" content="no-referrer">` +
            `<meta name="apple-mobile-web-app-capable" content="yes">` +
            `<meta name="mobile-web-app-capable" content="yes">` +
            `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">` +
            `<meta name="apple-mobile-web-app-title" content="ひと言投稿">` +
            `<link rel="apple-touch-icon" sizes="512x512" href="${iconPath}">` +
            `<link rel="icon" type="image/png" href="${iconPath}">` +
            `<link rel="manifest" href="${escAttr(manifestHref)}">`,
            { html: true }
          );
        },
      })
      .transform(res);

    return withSecurityHeaders(rewritten, true);
  }

  // 4. フロント横長モニター（/m/<宿ID>/）
  const monMatch = url.pathname.match(/^\/m\/([a-zA-Z0-9_-]+)(\/)?$/);
  if (monMatch) {
    const slug = monMatch[1];
    if (!monMatch[2]) {
      const qs = url.search || "";
      return Response.redirect(`${url.origin}/m/${encodeURIComponent(slug)}/${qs}`, 302);
    }

    const res = await context.env.ASSETS.fetch(new Request(`${url.origin}/monitor.html`));
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return withSecurityHeaders(res, false);

    const site = await loadSiteJson(slug);
    const pageTitle = site?.name ? `${site.name}｜WEATHER & LIVE MONITOR` : "WEATHER & LIVE MONITOR";
    const iconPath = await resolveIcon(["/icon-512.png", `/sites/${slug}.png`, "/icon.png"]);

    const rewritten = new HTMLRewriter()
      .on("title", { element(el) { el.setInnerContent(pageTitle); } })
      .on("head", {
        element(el) {
          el.append(
            `<meta name="referrer" content="no-referrer">` +
            `<link rel="icon" href="/favicon.ico" sizes="any">` +
            `<link rel="icon" type="image/png" href="${iconPath}">` +
            `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
            { html: true }
          );
        },
      })
      .transform(res);

    return withSecurityHeaders(rewritten, false);
  }

  // 5. お客様用 店舗別スマホパス（/p/<宿ID>/）
  const match = url.pathname.match(/^\/p\/([a-zA-Z0-9_-]+)(\/)?$/);
  if (!match) {
    return withSecurityHeaders(await context.next(), false);
  }

  const slug = match[1];
  if (!match[2]) {
    const qs = url.search || "";
    return Response.redirect(`${url.origin}/p/${encodeURIComponent(slug)}/${qs}`, 302);
  }

  const res = await context.env.ASSETS.fetch(new Request(`${url.origin}/`));
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return withSecurityHeaders(res, false);

  const site = await loadSiteJson(slug);
  const siteName = site?.name ? `${site.name}｜気象＆ライブモニター` : "気象＆ライブモニター";
  const shortName = site?.name ? (site.app_short_name || site.name) : "気象モニター";
  const iconPath = await resolveIcon([`/sites/${slug}.png`, "/icon-512.png", "/icon.png"]);

  const rewritten = new HTMLRewriter()
    .on("title", { element(el) { el.setInnerContent(siteName); } })
    .on("head", {
      element(el) {
        el.append(
          `<meta name="referrer" content="no-referrer">` +
          `<meta name="apple-mobile-web-app-capable" content="yes">` +
          `<meta name="mobile-web-app-capable" content="yes">` +
          `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">` +
          `<meta name="apple-mobile-web-app-title" content="${escAttr(shortName)}">` +
          `<link rel="apple-touch-icon" sizes="512x512" href="${iconPath}">` +
          `<link rel="icon" href="/favicon.ico" sizes="any">` +
          `<link rel="icon" type="image/png" href="${iconPath}">` +
          `<link rel="manifest" href="/api/manifest?s=${encodeURIComponent(slug)}">`,
          { html: true }
        );
      },
    })
    .transform(res);

  return withSecurityHeaders(rewritten, false);
}