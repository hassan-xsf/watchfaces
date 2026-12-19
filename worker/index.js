// Likes API. Everything else is the static site in dist/ (wrangler.jsonc runs this only for /api/*).
//   GET  /api/likes                 -> { counts: { id: n }, mine: [id] }
//   POST /api/likes { id, liked }   -> { id, n, liked }
// Anti-spam, kept simple:
//   - one like per face per network (salted IP hash) AND per device (random id the page keeps in
//     localStorage, sent as x-device); a like is ignored if either already liked that face
//   - at most 20 like/unlike requests a minute per network (Workers rate limiting binding)
//   - POST only from the site itself (Origin check), so other pages can't fire likes
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function hash(env, s) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode((env.SALT || "") + s));
  return [...new Uint8Array(h)].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("");
}
const DEVICE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (url.pathname !== "/api/likes") return json({ error: "not found" }, 404);
    const db = env.DB;
    const voter = await hash(env, req.headers.get("cf-connecting-ip") || "local");
    const dev = req.headers.get("x-device") || "";
    const device = DEVICE.test(dev) ? await hash(env, "device:" + dev) : null;

    if (req.method === "GET") {
      const [c, m] = await db.batch([
        db.prepare("SELECT face, n FROM counts WHERE n > 0"),
        db.prepare("SELECT DISTINCT face FROM votes WHERE voter = ?1 OR device = ?2").bind(voter, device),
      ]);
      return json({ counts: Object.fromEntries(c.results.map(r => [r.face, r.n])), mine: m.results.map(r => r.face) });
    }

    if (req.method === "POST") {
      if (req.headers.get("origin") !== url.origin) return json({ error: "forbidden" }, 403);
      if (!device) return json({ error: "missing device" }, 400);
      if (env.LIMIT && !(await env.LIMIT.limit({ key: voter })).success) return json({ error: "slow down" }, 429);
      let body;
      try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
      const id = String(body?.id || ""), liked = body?.liked === true;
      if (!/^[a-z0-9-]{1,48}$/.test(id)) return json({ error: "bad id" }, 400);
      const cat = await (await env.ASSETS.fetch(new URL("/catalog.json", url))).json();
      if (!cat.faces.some(f => f.id === id)) return json({ error: "unknown face" }, 404);
      const [, , r, m] = await db.batch([
        liked
          // ignored when this network (primary key) or this device (unique index) already liked it
          ? db.prepare("INSERT OR IGNORE INTO votes (voter, face, at, device) VALUES (?1, ?2, ?3, ?4)").bind(voter, id, Date.now(), device)
          : db.prepare("DELETE FROM votes WHERE face = ?1 AND (voter = ?2 OR device = ?3)").bind(id, voter, device),
        db.prepare("INSERT INTO counts (face, n) VALUES (?1, (SELECT COUNT(*) FROM votes WHERE face = ?1)) ON CONFLICT (face) DO UPDATE SET n = excluded.n").bind(id),
        db.prepare("SELECT n FROM counts WHERE face = ?").bind(id),
        db.prepare("SELECT 1 FROM votes WHERE face = ?1 AND (voter = ?2 OR device = ?3) LIMIT 1").bind(id, voter, device),
      ]);
      return json({ id, n: r.results[0]?.n || 0, liked: m.results.length > 0 });
    }
    return json({ error: "method not allowed" }, 405);
  },
};
