/* ---------- local preview only: switch between vendors ---------- */
function showDraftBar() {
  if (self !== top) return;
  const bar = document.createElement("div"); bar.className = "demo-bar";
  bar.innerHTML = "Draft: " + Object.keys(DRAFT).map(k => `<a href="#${k}" class="${k === token ? "on" : ""}">${k}</a>`).join("")
    + ` <span>|</span> <a href="?phone=1#${token || Object.keys(DRAFT)[0]}">phone</a>`;
  bar.onclick = e => { if (e.target.tagName === "A") setTimeout(() => location.reload(), 10); };
  document.body.appendChild(bar);
}
// shows the draft inside a phone-sized frame on a laptop
function phoneFrame() {
  const t = location.hash.slice(1) || Object.keys(DRAFT)[0];
  document.documentElement.innerHTML = `<head><meta charset="utf-8"><title>Phone preview</title><style>
    body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#ece6dc;font:14px system-ui,sans-serif;color:#555}
    .phone{width:390px;height:min(844px,calc(100vh - 90px));border:12px solid #2b2627;border-radius:48px;overflow:hidden;box-shadow:0 30px 60px -20px rgba(0,0,0,.4);background:#fff}
    iframe{width:100%;height:100%;border:0;display:block}
    nav a{color:#555;margin:0 6px}nav a.on{color:#000;font-weight:600}
  </style></head><body>
    <nav>Phone preview: ${Object.keys(DRAFT).map(k => `<a href="?phone=1#${k}" class="${k === t ? "on" : ""}">${k}</a>`).join("")} | <a href="./_vendors.html#${t}">back to laptop view</a></nav>
    <div class="phone"><iframe src="./_vendors.html#${t}" title="Invite on a phone"></iframe></div></body>`;
  document.querySelectorAll("nav a").forEach(a => a.onclick = () => setTimeout(() => location.reload(), 10));
}

(async function init() {
  if (window.DRAFT && self === top && new URLSearchParams(location.search).has("phone")) return phoneFrame();
  if (window.DRAFT) showDraftBar();
  $$("[data-seal]").forEach(drawSeal);
  const fail = msg => { $("#loading").hidden = true; $("#nolink").hidden = false; if (msg) $("#nolinkMsg").textContent = msg; };
  if (!token) return fail(window.DRAFT ? "Pick a vendor above." : "");
  let res;
  try { res = await api("GET"); } catch (e) { return fail("We couldn't load this page. Please check your connection and try again."); }
  if (!res || !res.ok) return fail("We couldn't find this invite. Please check the link we sent you.");
  invite = fromSheet(res.vendor);
  lunch = res.lunch || null;
  $$("[data-seal]").forEach(drawSeal);
  render(invite);
  // flower lovers get flowers down both sides of every page
  if (invite.craft === "garden") $$("#pages > .page:not(.cover):not(.photos)").forEach(p => {
    if (!p.querySelector(".spray.l")) p.insertAdjacentHTML("afterbegin", `<img class="spray l" src="assets/side-left.webp" alt="">`);
    if (!p.querySelector(".spray.r")) p.insertAdjacentHTML("afterbegin", `<img class="spray r" src="assets/side-right.webp" alt="">`);
  });
  // the viewfinder's timecode runs from the moment the page opens, at 25 frames a second
  if (invite.craft === "film") {
    const t0 = performance.now(), p2 = n => String(n).padStart(2, "0");
    setInterval(() => { const f = Math.floor((performance.now() - t0) / 40), s = Math.floor(f / 25); const tc = $("#tc"); if (tc) tc.textContent = `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}:${p2(f % 25)}`; }, 40);
  }
  const fit = () => ["#envName", "#cardName"].forEach(sel => { const el = $(sel); if (!el || !el.offsetWidth) return; el.style.fontSize = ""; let fs = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > el.clientWidth + 1 && fs > 20) { fs -= 1; el.style.fontSize = fs + "px"; } });
  const fitAll = () => { fit(); centerNames(); };
  document.fonts.ready.then(fitAll); addEventListener("resize", fitAll);
  $("#loading").hidden = true;
  $("#pages").hidden = false;
  $("#pages").tabIndex = -1;
  setupPages();
  setupMusic();
  autoStartMusic();
  setupFlyers();
  setupGallery();
  const env = $("#envelope"), wrap = $("#envWrap");
  env.hidden = false; wrap.focus({ preventScroll: true });
  env.addEventListener("click", openEnvelope);
  wrap.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openEnvelope(); } });
})();
