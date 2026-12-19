// Likes API. Everything else is the static site in dist/ (wrangler.jsonc runs this only for /api/*).
//   GET  /api/likes                 -> { counts: { id: n }, mine: [id] }
//   POST /api/likes { id, liked }   -> { id, n, liked }
// A visitor is a salted hash of their IP, so one like per face per network, no cookies.
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function voterOf(req, env) {
  const ip = req.headers.get("cf-connecting-ip") || "local";
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode((env.SALT || "") + ip));
  return [...new Uint8Array(h)].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (url.pathname !== "/api/likes") return json({ error: "not found" }, 404);
    const db = env.DB, voter = await voterOf(req, env);

    if (req.method === "GET") {
      const [c, m] = await db.batch([
        db.prepare("SELECT face, n FROM counts WHERE n > 0"),
        db.prepare("SELECT face FROM votes WHERE voter = ?").bind(voter),
      ]);
      return json({ counts: Object.fromEntries(c.results.map(r => [r.face, r.n])), mine: m.results.map(r => r.face) });
    }

    if (req.method === "POST") {
      let body;
      try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
      const id = String(body?.id || ""), liked = body?.liked === true;
      if (!/^[a-z0-9-]{1,48}$/.test(id)) return json({ error: "bad id" }, 400);
      const cat = await (await env.ASSETS.fetch(new URL("/catalog.json", url))).json();
      if (!cat.faces.some(f => f.id === id)) return json({ error: "unknown face" }, 404);
      const [, , r] = await db.batch([
        liked
          ? db.prepare("INSERT OR IGNORE INTO votes (voter, face, at) VALUES (?, ?, ?)").bind(voter, id, Date.now())
          : db.prepare("DELETE FROM votes WHERE voter = ? AND face = ?").bind(voter, id),
        db.prepare("INSERT INTO counts (face, n) VALUES (?1, (SELECT COUNT(*) FROM votes WHERE face = ?1)) ON CONFLICT (face) DO UPDATE SET n = excluded.n").bind(id),
        db.prepare("SELECT n FROM counts WHERE face = ?").bind(id),
      ]);
      return json({ id, n: r.results[0]?.n || 0, liked });
    }
    return json({ error: "method not allowed" }, 405);
  },
};
