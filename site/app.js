// Watchfaces: a small client-side router over catalog.json (built by tools/build_site.py).
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const size = b => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " KB");
const EMAIL = "hassandev45@gmail.com";
const mail = (subject, body = "") => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

let C; // catalog
const S = { cat: "All", q: "", sort: "likes", dev: localStorage.getItem("wf-device") || "band10pro",
  likes: { counts: {}, mine: new Set() }, dl: {} };
const TITLE = "Free Xiaomi Watch Faces for Mi Band, Redmi Watch & Watch S4";
const CATS = () => ["Popular", "All", ...C.categories];
const inCat = (f, c) => c === "All" || (c === "Popular" ? C.popular.includes(f.id) : f.category === c);
const devOf = id => C.devices.find(d => d.id === id) || C.devices[0];
const faceOf = id => C.faces.find(f => f.id === id);
const fileOf = (f, d) => `/faces/${f.id}/${f.id}_${d.id}.face`;
const icon = {
  dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 5-5m-5 5-5-5M4 19h16"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m5-5-5 5 5 5"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7Z"/></svg>',
  img: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
};

// ---------------------------------------------------------------- device mockup
// The face is drawn at 336x480 and scaled (d.s) into the centre of the watch's screen, exactly as the port does.
function device(f, d, { strap = false, live = false, eager = false } = {}) {
  const round = d.w === d.h && d.r * 2 >= d.w;
  const style = `--w:${d.w};--h:${d.h};--rx:${round ? 50 : (d.r / d.w) * 100}%;--ry:${round ? 50 : (d.r / d.h) * 100}%;` +
    `--iw:${((336 * d.s) / d.w) * 100}%;--ih:${((480 * d.s) / d.h) * 100}%`;
  const inner = live
    ? `<iframe src="/viewer/?embed=1&src=${encodeURIComponent(fileOf(f, d))}" title="${esc(f.name)} running live on ${esc(d.name)}"></iframe>`
    : `<img src="/faces/${f.id}/preview.webp"${f.anim ? ` data-anim="/faces/${f.id}/anim.webp"` : ""} alt="${esc(f.name)} watch face on ${esc(d.name)}" width="336" height="480" ${eager ? "" : 'loading="lazy"'} decoding="async">`;
  return `<div class="device${round ? " round" : ""}${strap ? " strap" : ""}" style="${style}"><div class="screen">${inner}</div></div>`;
}

// ---------------------------------------------------------------- pages
function home() {
  const n = C.faces.length, show = ["aurora", "nixie", "bonsai"].map(faceOf).filter(Boolean);
  const [d1, d2, d3] = ["band9", "band10pro", "watchs4"].map(devOf);
  return `
  <section class="hero wrap" data-enter>
    <div class="hero-grid">
      <div class="hero-copy">
        <a class="announce" href="#browse" data-link><span class="dot" aria-hidden="true"></span><span class="free">Free and open source</span><span class="sep" aria-hidden="true"></span>See the most liked ${icon.arrow}</a>
        <h1>Free <span class="hl">Xiaomi</span> watch faces for your band.</h1>
        <p class="lead">${n} hand-made faces for Mi Band, Redmi Watch and Xiaomi Watch, from painted scenes to playable games. Preview each one on your watch, download it and install it with Gadgetbridge.</p>
        <button type="button" class="hero-search" data-search>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <span>Search ${n} faces, try "retro" or "flappy"</span><kbd>Ctrl K</kbd>
        </button>
        <div class="actions">
          <a class="btn primary" href="#browse" data-link>Browse ${n} faces ${icon.arrow}</a>
          <a class="btn" href="${C.repo}" target="_blank" rel="noopener">View on GitHub</a>
        </div>
        <ul class="works" aria-label="Works with">
          <li>${icon.check} Mi Band 8, 9, 10 Pro</li><li>${icon.check} Mi Band 9, 10</li>
          <li>${icon.check} Redmi Watch 4, 6</li><li>${icon.check} Xiaomi Watch S3, S4</li>
        </ul>
      </div>
      <div class="hero-show" aria-label="Three faces on three watches">
        ${show[2] ? `<a class="show s1" href="/face/${show[2].id}" data-link aria-label="${esc(show[2].name)}">${device(show[2], d1, { strap: true, eager: true })}</a>` : ""}
        ${show[0] ? `<a class="show s2" href="/face/${show[0].id}" data-link aria-label="${esc(show[0].name)}">${device(show[0], d2, { strap: true, eager: true })}</a>` : ""}
        ${show[1] ? `<a class="show s3" href="/face/${show[1].id}" data-link aria-label="${esc(show[1].name)}">${device(show[1], d3, { strap: true, eager: true })}</a>` : ""}
      </div>
    </div>
    <div class="stats">
      <div><b>${n}</b><span>watch faces</span></div>
      <div><b>${C.devices.length}</b><span>bands and watches</span></div>
      <div><b data-total="dl">${fmt(total(S.dl))}</b><span>downloads</span></div>
      <div><b data-total="likes">${fmt(total(S.likes.counts))}</b><span>likes</span></div>
    </div>
  </section>

  <section id="browse" class="wrap browse">
    <div class="sec-head"><span class="sec-num">01</span><h2 class="label">Browse the faces</h2><span class="dash"></span></div>
    <div class="browse-grid">
      <aside class="side">
        <h3 class="label">Categories</h3>
        <div class="cats" id="cats"></div>
        <h3 class="label">Your watch</h3>
        <div class="devs" id="devs"></div>
        <p class="side-note">Every face is built for each watch's own screen. Don't see yours? <a href="${mail("Watch request")}">Ask for it</a>.</p>
      </aside>
      <div class="results">
        <div class="toolbar">
          <label class="field search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input id="q" type="search" placeholder="Search by name or style" value="${esc(S.q)}" aria-label="Search faces">
          </label>
          <label class="field sel"><span class="sr">Sort</span>
            <select id="sort" aria-label="Sort faces">
              <option value="likes">Most liked</option><option value="dl">Most downloaded</option><option value="featured">Featured</option><option value="az">Name A to Z</option><option value="za">Name Z to A</option>
            </select>
          </label>
        </div>
        <p class="count" id="count" aria-live="polite"></p>
        <div class="grid" id="grid"></div>
        <div class="empty" id="empty" hidden>
          <p>No faces match that.</p>
          <button class="btn" type="button" id="clear">Clear filters</button>
        </div>
      </div>
    </div>
  </section>

  <section id="faq" class="wrap faq">
    <div class="sec-head"><span class="sec-num">02</span><h2 class="label">Questions</h2><span class="dash"></span></div>
    <div class="faq-grid">
      ${C.faq.map(x => `<div class="faq-item"><h3>${esc(x.q)}</h3><p>${esc(x.a)}</p></div>`).join("")}
    </div>
  </section>`;
}

function matches(f, q) {
  if (!q) return true;
  const hay = `${f.name} ${f.category} ${f.description}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
}

function bindBrowse() {
  const d = devOf(S.dev);
  $("#cats").innerHTML = CATS().map(c =>
    `<button type="button" class="side-item${S.cat === c ? " on" : ""}${c === "Popular" ? " pop" : ""}" data-cat="${esc(c)}" aria-pressed="${S.cat === c}">
      <span>${esc(c)}</span><span class="num">${C.faces.filter(f => inCat(f, c)).length}</span></button>`).join("");
  $("#devs").innerHTML = C.devices.map(x =>
    `<button type="button" class="side-item${x.id === d.id ? " on" : ""}" data-dev="${x.id}" aria-pressed="${x.id === d.id}">
      <span>${esc(x.name)}</span>${x.tested ? '<span class="pill">Tested</span>' : ""}</button>`).join("");
  $("#sort").value = S.sort;
  const list = C.faces.filter(f => inCat(f, S.cat) && matches(f, S.q));
  if (S.sort === "likes") list.sort((a, b) => likesOf(b) - likesOf(a));
  else if (S.sort === "dl") list.sort((a, b) => dlsOf(b) - dlsOf(a));
  else if (S.sort !== "featured") list.sort((a, b) => a.name.localeCompare(b.name) * (S.sort === "az" ? 1 : -1));
  else if (S.cat === "Popular") list.sort((a, b) => C.popular.indexOf(a.id) - C.popular.indexOf(b.id));
  $("#count").textContent = `${list.length} ${list.length === 1 ? "face" : "faces"} for ${d.name}`;
  $("#grid").innerHTML = list.map(f => card(f, d)).join("");
  $("#empty").hidden = list.length > 0;
}

function card(f, d) {
  const b = f.files[d.id];
  return `<article class="card">
    <a class="card-link" href="/face/${f.id}" data-link>
      <div class="card-media">${device(f, d)}</div>
      <div class="card-body"><h3>${esc(f.name)}</h3><p>${esc(f.category)}<span data-dls="${f.id}">${dlText(f)}</span></p></div>
    </a>
    ${likeBtn(f, "icon-btn like")}
    ${b ? `<a class="icon-btn dl" href="${fileOf(f, d)}" download data-face="${f.id}" aria-label="Download ${esc(f.name)} for ${esc(d.name)}, ${size(b)}" title="Download for ${esc(d.name)} (${size(b)})">${icon.dl}</a>` : ""}
  </article>`;
}

// ---------------------------------------------------------------- likes and downloads (worker/index.js keeps them in D1)
const likesOf = f => S.likes.counts[f.id] || 0;
const dlsOf = f => S.dl[f.id] || 0;
const total = o => Object.values(o).reduce((a, b) => a + b, 0);
const fmt = n => n.toLocaleString("en");
const dlWord = n => `${fmt(n)} ${n === 1 ? "download" : "downloads"}`;
const dlText = f => dlsOf(f) ? ` · ${dlWord(dlsOf(f))}` : "";
function paintCounts() {
  $$("[data-dls]").forEach(el => { const n = dlsOf(faceOf(el.dataset.dls)); el.textContent = el.closest("dd") ? (n ? dlWord(n) : "Be the first") : n ? ` · ${dlWord(n)}` : ""; });
  $$("[data-total]").forEach(el => { el.textContent = fmt(total(el.dataset.total === "dl" ? S.dl : S.likes.counts)); });
}
function countDownload(id) {
  fetch("/api/downloads", { method: "POST", keepalive: true, headers: { "content-type": "application/json", "x-device": DEVICE }, body: JSON.stringify({ id }) })
    .then(r => r.ok ? r.json() : Promise.reject()).then(j => { S.dl[id] = j.n; paintCounts(); }).catch(() => {});
}
function likeBtn(f, cls) {
  const on = S.likes.mine.has(f.id), n = likesOf(f);
  return `<button type="button" class="${cls}${on ? " on" : ""}" data-like="${f.id}" aria-pressed="${on}"
    aria-label="${on ? "Unlike" : "Like"} ${esc(f.name)}, ${n} ${n === 1 ? "like" : "likes"}">${icon.heart}<span class="n">${n || ""}</span>${cls.includes("wide") ? `<span>${on ? "Liked" : "Like this face"}</span>` : ""}</button>`;
}
function paintLikes(id) {
  $$(`[data-like${id ? `="${id}"` : ""}]`).forEach(b => {
    const f = faceOf(b.dataset.like), tmp = document.createElement("div");
    tmp.innerHTML = likeBtn(f, b.className.replace(/\s*\bon\b/, ""));
    b.replaceWith(tmp.firstElementChild);
  });
}
// a random id per browser; the worker allows one like per face per device and per network
const DEVICE = localStorage.getItem("wf-id") || (localStorage.setItem("wf-id", crypto.randomUUID()), localStorage.getItem("wf-id"));
async function toggleLike(id) {
  const on = !S.likes.mine.has(id), was = S.likes.counts[id] || 0;
  S.likes.mine[on ? "add" : "delete"](id); S.likes.counts[id] = Math.max(0, was + (on ? 1 : -1)); paintLikes(id);
  try {
    const r = await fetch("/api/likes", { method: "POST", headers: { "content-type": "application/json", "x-device": DEVICE }, body: JSON.stringify({ id, liked: on }) });
    if (!r.ok) throw r.status;
    const j = await r.json();
    S.likes.counts[id] = j.n;
    S.likes.mine[j.liked ? "add" : "delete"](id);
  } catch (status) {
    S.likes.mine[on ? "delete" : "add"](id); S.likes.counts[id] = was;
    toast(status === 429 ? "That's a lot of likes. Wait a minute and try again." : "Couldn't save that like. Try again in a moment.");
  }
  paintLikes(id); paintCounts();
}

function facePage(f) {
  const d = devOf(S.dev), i = C.faces.indexOf(f);
  const prev = C.faces[(i - 1 + C.faces.length) % C.faces.length], next = C.faces[(i + 1) % C.faces.length];
  const more = C.faces.filter(x => x.category === f.category && x !== f).slice(0, 4);
  return `
  <div class="wrap face-page" data-enter>
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="/#browse" data-link>Faces</a><span aria-hidden="true">/</span>
      <a href="/?c=${encodeURIComponent(f.category)}#browse" data-link>${esc(f.category)}</a><span aria-hidden="true">/</span>
      <span aria-current="page">${esc(f.name)}</span>
    </nav>
    <div class="face-grid">
      <div class="stage-card">
        <div class="tabs" role="tablist" aria-label="Preview mode">
          <button type="button" role="tab" id="tabPrev" aria-selected="true">${icon.img} Preview</button>
          <button type="button" role="tab" id="tabLive" aria-selected="false">${icon.play} Live</button>
        </div>
        <div class="stage" id="stage"></div>
        <p class="stage-hint" id="stageHint"></p>
        <div class="dev-switch" role="radiogroup" aria-label="Watch" id="devSwitch"></div>
      </div>
      <div class="face-info">
        <span class="badge">${esc(f.category)}</span>
        <h1>${esc(f.name)}</h1>
        <p class="lead">${esc(f.description)}</p>
        <div id="dlBox"></div>
        ${likeBtn(f, "btn like wide")}
        <div class="box steps">
          <h2 class="label">Install in three steps</h2>
          <ol>
            <li><span>Download the <code>.face</code> file for your watch.</span></li>
            <li><span>Open it with <a href="https://gadgetbridge.org/" target="_blank" rel="noopener">Gadgetbridge</a> on your phone and tap <b>Install</b>.</span></li>
            <li><span>On the watch, long-press the home screen and pick <b>${esc(f.name)}</b>.</span></li>
          </ol>
          <a class="more-link" href="/install" data-link>First time? Full install guide ${icon.arrow}</a>
        </div>
        <dl class="specs" id="specs"></dl>
        <p class="help">${icon.mail} Something wrong with this face? <a id="report" href="#">Email me</a> and I'll fix it.</p>
      </div>
    </div>
    ${more.length ? `<section class="more">
      <div class="sec-head"><span class="sec-num">+</span><h2 class="label">More ${esc(f.category)} faces</h2><span class="dash"></span></div>
      <div class="grid four" id="moreGrid"></div></section>` : ""}
    <nav class="pager" aria-label="Other faces">
      <a href="/face/${prev.id}" data-link class="btn">${icon.back} ${esc(prev.name)}</a>
      <a href="/face/${next.id}" data-link class="btn">${esc(next.name)} ${icon.arrow}</a>
    </nav>
  </div>`;
}

function bindFace(f) {
  let live = false;
  const draw = () => {
    const d = devOf(S.dev), b = f.files[d.id];
    $("#stage").innerHTML = device(f, d, { strap: true, live, eager: true });
    $("#stageHint").textContent = live
      ? "Running the real face in your browser with sample data. Click to tap, hold to long-press."
      : `How it looks on the ${d.name} (${d.w} x ${d.h}).`;
    $("#tabPrev").setAttribute("aria-selected", !live);
    $("#tabLive").setAttribute("aria-selected", live);
    $("#devSwitch").innerHTML = C.devices.filter(x => f.files[x.id]).map(x =>
      `<button type="button" role="radio" aria-checked="${x.id === d.id}" data-dev="${x.id}">${esc(x.name.replace(/^(Mi|Xiaomi) /, ""))}</button>`).join("");
    $("#dlBox").innerHTML = b
      ? `<a class="btn primary big" href="${fileOf(f, d)}" download data-face="${f.id}">${icon.dl} Download for ${esc(d.name)} <span class="sz">${size(b)}</span></a>
         <p class="note">${d.tested ? `${icon.check} Tested on a real ${esc(d.name)}.` : `Built for the ${esc(d.name)} screen and checked in the viewer. Not yet tried on a real one, so <a href="${mail(`Tried ${f.name} on ${d.name}`)}">tell me</a> how it goes.`}</p>`
      : `<p class="note">Not available for ${esc(d.name)} yet.</p>`;
    $("#specs").innerHTML = [
      ["Watch", d.name], ["Screen", `${d.w} x ${d.h}${d.w === d.h ? ", round" : ""}`],
      ["File", b ? `${f.id}_${d.id}.face` : "-"], ["Size", b ? size(b) : "-"],
      ["Downloads", `<span data-dls="${f.id}">${dlsOf(f) ? dlWord(dlsOf(f)) : "Be the first"}</span>`],
      ["Made by", f.author_url ? `<a href="${esc(f.author_url)}" target="_blank" rel="noopener">${esc(f.author)}</a>` : esc(f.author || "Community")],
      ["Try it", `<a href="/viewer/?src=${encodeURIComponent(fileOf(f, d))}" target="_blank" rel="noopener">Open in the face viewer</a>`],
    ].map(([k, v]) => `<dt>${k}</dt><dd>${k === "Watch" || k === "File" ? esc(v) : v}</dd>`).join("");
    $("#report").href = mail(`Problem: ${f.name} on ${d.name}`, `Face: ${f.name}\nWatch: ${d.name}\nWhat happened:\n`);
    if ($("#moreGrid")) $("#moreGrid").innerHTML = C.faces.filter(x => x.category === f.category && x !== f).slice(0, 4).map(x => card(x, d)).join("");
  };
  $("#tabPrev").onclick = () => { live = false; draw(); };
  $("#tabLive").onclick = () => { live = true; draw(); };
  $(".tabs").onkeydown = e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    live = !live; draw(); (live ? $("#tabLive") : $("#tabPrev")).focus();
  };
  $("#devSwitch").onclick = e => { const b = e.target.closest("[data-dev]"); if (b) { setDev(b.dataset.dev); draw(); } };
  draw();
}

const installPage = () => `
  <div class="wrap doc" data-enter>
    <p class="eyebrow">Guide</p>
    <h1>Install a watch face on a Mi Band or Xiaomi watch</h1>
    <p class="lead">Watch faces go on your watch with <a href="https://gadgetbridge.org/" target="_blank" rel="noopener">Gadgetbridge</a>, a free, open-source Android app. Pairing takes about ten minutes the first time; after that each face takes seconds.</p>

    <div class="doc-step"><span class="n">1</span><div>
      <h2>Pair once with Mi Fitness</h2>
      <p>Install Mi Fitness, log in and pair your watch as usual. This registers the watch to your Xiaomi account and creates its auth key.</p>
    </div></div>
    <div class="doc-step"><span class="n">2</span><div>
      <h2>Get the auth key</h2>
      <p>On a PC, run the <a href="https://github.com/PiotrMachowski/Xiaomi-cloud-tokens-extractor" target="_blank" rel="noopener">Xiaomi Cloud Tokens Extractor</a> and log in with the same Xiaomi account. Find your watch in the list: its <code>TOKEN</code>, 32 hex characters, is the auth key. Keep it private. It changes every time you pair with Mi Fitness again.</p>
    </div></div>
    <div class="doc-step"><span class="n">3</span><div>
      <h2>Move the watch to Gadgetbridge</h2>
      <p>Force-stop or uninstall Mi Fitness, since only one app can talk to the watch. Install <a href="https://f-droid.org/packages/nodomain.freeyourgadget.gadgetbridge/" target="_blank" rel="noopener">Gadgetbridge from F-Droid</a>, tap <b>+</b>, long-press your watch in the scan, paste the key into <b>Auth Key</b>, go back and tap the watch to pair.</p>
    </div></div>
    <div class="doc-step"><span class="n">4</span><div>
      <h2>Install the face</h2>
      <p>Download the <code>.face</code> for your watch from this site. Open it with Gadgetbridge and tap <b>Install</b>, or go to your watch in Gadgetbridge, then <b>Watchfaces</b>, then <b>+</b>. Image-heavy faces take up to about 20 seconds.</p>
    </div></div>
    <div class="doc-step"><span class="n">5</span><div>
      <h2>Switch to it</h2>
      <p>Long-press the watch's home screen, swipe to the new face and tap it. Or in Gadgetbridge's watchface manager, tap it and choose <b>Set</b>.</p>
    </div></div>

    <div class="box">
      <h2 class="label">Good to know</h2>
      <ul>
        <li><b>Updating:</b> a newer version of a face keeps the same ID, so installing it again replaces the old one.</li>
        <li><b>Removing:</b> Gadgetbridge, watchface manager, the face, <b>Delete</b>. Switch to another face first; the active one can't be deleted.</li>
        <li><b>Games and tools</b> (Flappy Bird, Tic Tac Toe, Calculator, Expenses) are watch faces too. Long-press empty space to leave them.</li>
        <li><b>Stuck on a face?</b> In Gadgetbridge's watchface manager, tap another face and choose <b>Set</b>.</li>
        <li><b>Try before installing:</b> every face has a <b>Live</b> tab that runs it in your browser.</li>
      </ul>
    </div>
    <p class="help">${icon.mail} Still stuck? Email <a href="${mail("Install help")}">${EMAIL}</a> with your watch model and what you see.</p>
  </div>`;

const submitPage = () => `
  <div class="wrap doc" data-enter>
    <p class="eyebrow">Community</p>
    <h1>Submit your watch face</h1>
    <p class="lead">Made a face for a Xiaomi band or watch? Send it in. If it works and looks good, it goes on this site with your name on it, free for everyone.</p>
    <div class="two">
      <div class="box">
        <h2>By email</h2>
        <p>The easy way. Send me:</p>
        <ul>
          <li>the <code>.face</code> file, and which watch it's for</li>
          <li>a screenshot, ideally 336 x 480</li>
          <li>its name, a one-line description, and how you'd like to be credited</li>
          <li>the Lua or EasyFace project, if you're happy to share it</li>
        </ul>
        <a class="btn primary" href="${mail("Watch face submission", "Face name:\nWatch:\nOne-line description:\nCredit me as (name + link):\n\nAttach the .face file and a screenshot.")}">${icon.mail} Email ${EMAIL}</a>
      </div>
      <div class="box">
        <h2>On GitHub</h2>
        <p>For developers. Open a pull request that adds one folder, and attach your <code>.face</code> files as a zip:</p>
<pre><code>faces/your-face/
  face.json     name, category,
                description, author
  preview.png   336 x 480 screenshot</code></pre>
        <a class="btn" href="${C.repo}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">Read CONTRIBUTING.md ${icon.arrow}</a>
      </div>
    </div>
    <div class="box">
      <h2 class="label">What gets in</h2>
      <ul>
        <li>It installs and runs on the watch it's built for, and you can still long-press to leave it.</li>
        <li>It shows real watch data, or plays or does something useful.</li>
        <li>It's your own work, or you have the right to share every image and font in it.</li>
      </ul>
      <p class="muted">Building your first one? The <a href="/viewer/" target="_blank" rel="noopener">face viewer</a> runs any <code>.face</code> in the browser, and <a href="https://github.com/m0tral/EasyFace" target="_blank" rel="noopener">EasyFace</a> compiles them.</p>
    </div>
  </div>`;

const notFound = () => `<div class="wrap doc"><p class="eyebrow">404</p><h1>No face here</h1><p class="lead">That page doesn't exist. <a href="/#browse" data-link>Browse all faces</a>.</p></div>`;

// ---------------------------------------------------------------- router
function setDev(id) { S.dev = devOf(id).id; localStorage.setItem("wf-device", S.dev); }

function render() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(location.search);
  const main = $("#main");
  let title = TITLE;
  // first load of a page tools/prerender.py already wrote: keep its markup (no flash), just wire it up
  const pre = main.dataset.pre === path && !location.search;
  main.removeAttribute("data-pre");
  const m = path.match(/^\/face\/([\w-]+)$/);
  if (path === "/") {
    S.cat = CATS().includes(params.get("c")) ? params.get("c") : "All";
    S.q = params.get("q") || "";
    if (!pre) main.innerHTML = home();
    bindBrowse();
  } else if (m && faceOf(m[1])) {
    const f = faceOf(m[1]);
    title = `${f.name} · Free Xiaomi watch face for Mi Band, Redmi Watch`;
    if (!pre) main.innerHTML = facePage(f);
    bindFace(f);
  } else if (path === "/install") { title = "How to install a watch face on a Mi Band or Xiaomi watch"; if (!pre) main.innerHTML = installPage(); }
  else if (path === "/submit") { title = "Submit a watch face · Watchfaces"; if (!pre) main.innerHTML = submitPage(); }
  else { title = "Not found · Watchfaces"; main.innerHTML = notFound(); }
  document.title = title;
  $$(".nav a").forEach(a => a.toggleAttribute("aria-current", new URL(a.href).pathname === path && !a.hash));
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  else scrollTo(0, 0);
}

function go(url, replace) {
  const u = new URL(url, location.href);
  if (u.pathname === location.pathname && u.search === location.search && u.hash) {
    history[replace ? "replaceState" : "pushState"](null, "", u);
    document.getElementById(u.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  history[replace ? "replaceState" : "pushState"](null, "", u);
  render();
}

// keep browse filters in the URL without re-rendering the page
function syncQuery() {
  const p = new URLSearchParams();
  if (S.cat !== "All") p.set("c", S.cat);
  if (S.q) p.set("q", S.q);
  history.replaceState(null, "", "/" + (p.size ? "?" + p : "") + location.hash);
}

document.addEventListener("click", e => {
  const a = e.target.closest("a");
  if (a?.hasAttribute("download")) return countDownload(a.dataset.face), toast(`Downloading <b>${esc(a.getAttribute("href").split("/").pop())}</b>. Open it with Gadgetbridge to install. <a href="/install" data-link>How?</a>`);
  if (a && a.matches("[data-link]") && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
    e.preventDefault(); return go(a.href);
  }
  if (e.target.closest("[data-search]")) return openSearch();
  const lk = e.target.closest("[data-like]");
  if (lk) return toggleLike(lk.dataset.like);
  const cat = e.target.closest("[data-cat]"), dv = e.target.closest(".devs [data-dev]");
  if (cat) { S.cat = cat.dataset.cat; syncQuery(); bindBrowse(); }
  if (dv) { setDev(dv.dataset.dev); bindBrowse(); }
  if (e.target.closest("#clear")) { S.cat = "All"; S.q = ""; $("#q").value = ""; syncQuery(); bindBrowse(); }
});
document.addEventListener("input", e => {
  if (e.target.id === "q") { S.q = e.target.value.trim(); syncQuery(); bindBrowse(); }
});
document.addEventListener("change", e => {
  if (e.target.id === "sort") { S.sort = e.target.value; bindBrowse(); }
});
addEventListener("popstate", render);

// hover a card (or a hero watch) to play its recorded clip
const clipOf = e => {
  const el = e.target.closest?.(".card, .show");
  return el && !el.contains(e.relatedTarget) && el.querySelector(`img[data-anim]`);
};
document.addEventListener("pointerover", e => { const i = clipOf(e); if (i && e.pointerType === "mouse" && !matchMedia("(prefers-reduced-motion: reduce)").matches) i.src = i.dataset.anim; });
document.addEventListener("pointerout", e => { const i = clipOf(e); if (i) i.src = i.src.replace(/anim\.webp$/, "preview.webp"); });

// ---------------------------------------------------------------- theme, toast, search dialog
function syncThemeBtn() {
  const dark = document.documentElement.dataset.theme === "dark";
  $("#themeBtn").setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
}
$("#themeBtn").onclick = () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = t; localStorage.setItem("wf-theme", t); syncThemeBtn();
};
syncThemeBtn();

let toastT;
function toast(html) {
  const t = $("#toast"); t.innerHTML = html; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 5000);
}

const dlg = $("#searchDlg"), input = $("#cmdkInput"), list = $("#cmdkList");
let hits = [], sel = 0;
function drawHits() {
  const q = input.value.trim();
  hits = C.faces.filter(f => matches(f, q)).slice(0, 8);
  sel = Math.min(sel, Math.max(hits.length - 1, 0));
  list.innerHTML = hits.length ? hits.map((f, i) =>
    `<a href="/face/${f.id}" data-link role="option" aria-selected="${i === sel}" class="cmdk-item">
      <img src="/faces/${f.id}/preview.webp" alt="" width="28" height="40"><span>${esc(f.name)}</span><span class="muted">${esc(f.category)}</span></a>`).join("")
    : `<p class="cmdk-empty">No faces found.</p>`;
}
function openSearch() { if (!C) return; input.value = ""; sel = 0; drawHits(); dlg.showModal(); input.focus(); }
$("#searchBtn").onclick = openSearch;
addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dlg.open ? dlg.close() : openSearch(); }
  else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { e.preventDefault(); openSearch(); }
});
input.oninput = () => { sel = 0; drawHits(); };
input.onkeydown = e => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % (hits.length || 1); drawHits(); }
  if (e.key === "Enter") { e.preventDefault(); if (hits[sel]) { dlg.close(); go("/face/" + hits[sel].id); } }
};
list.onclick = e => { if (e.target.closest("a")) dlg.close(); };
dlg.onclick = e => { if (e.target === dlg) dlg.close(); };

// ---------------------------------------------------------------- boot
fetch("/catalog.json").then(r => r.json()).then(c => {
  C = c;
  input.placeholder = `Search ${C.faces.length} faces...`;
  render();
  fetch("/api/likes", { headers: { "x-device": DEVICE } }).then(r => r.ok ? r.json() : Promise.reject()).then(l => {
    S.likes = { counts: l.counts, mine: new Set(l.mine) }; S.dl = l.downloads || {};
    if ((S.sort === "likes" || S.sort === "dl") && $("#grid")) bindBrowse(); else paintLikes();
    paintCounts();
  }).catch(() => {});
}).catch(() => { $("#main").innerHTML = `<div class="wrap doc"><h1>Couldn't load the faces</h1><p class="lead">Refresh the page, or email <a href="mailto:${EMAIL}">${EMAIL}</a>.</p></div>`; });
