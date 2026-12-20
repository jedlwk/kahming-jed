/* =========================================================
   Vendor invites. Each vendor's details live on the Vendors tab of the Sheet
   and come in by their link, so this page holds no names or addresses.
   ========================================================= */
const CONFIG = { MUSIC: "builtin", API_URL: "__API_URL__" };
const DAY = "2027-03-06T10:30:00+08:00";

// a vendor row from the Sheet, in the shape the page draws from
function fromSheet(x) {
  return {
    // the same five looks as LOOKS in Code.gs; anything else gets the garden look
    craft: ["film", "makeup", "garden", "paint", "negative"].includes(x.look) ? x.look : "garden", tone: x.tone, company: x.company, people: x.people, tag: x.tag || "Our wedding",
    call: { at: x.arrive || null, until: x.until || "", ask: x.ask || "", what: x.plan || x.place,
      place: { name: x.place, addr: x.address, map: x.map || x.address } },
    dear: x.message, callText: x.callNote, bye: x.bye, plan: x.plan || "", askLunch: x.askLunch !== false,
  };
}

// section labels: plain words, the same for everyone, so the look carries the theme
const LABELS = { note: "A note from us", call: "Your call time", day: "The day", lunch: "Lunch", us: "A little of us", end: "" };

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const T = en => en;
const LANG = "en";
const token = decodeURIComponent(location.hash.slice(1) || "").trim();
let invite = null;
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const joinNames = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " & " + list[list.length - 1];
const mins = t => { const m = /^(\d+)(?:\.(\d+))?(am|pm)$/.exec(t || ""); if (!m) return -1; let h = +m[1] % 12; if (m[3] === "pm") h += 12; return h * 60 + (+m[2] || 0); };

// Laptops show our names in one row. The & sits on the page's middle line, in line with the date
// below, so the shorter name gets padding on its outer side (as much as the row has room for).
function centerNames() {
  const box = document.querySelector(".cover .names"), [a, b] = box ? box.querySelectorAll(".n") : [];
  if (!a || !b) return;
  a.style.paddingLeft = b.style.paddingRight = "";
  if (getComputedStyle(box).display !== "flex") return;   // phones stack the names
  const gap = parseFloat(getComputedStyle(box).columnGap) || 0, kids = [...box.children];
  const used = kids.reduce((s, k) => s + k.getBoundingClientRect().width, 0) + gap * (kids.length - 1);
  const wa = a.getBoundingClientRect().width, wb = b.getBoundingClientRect().width;
  const pad = Math.max(0, Math.min(Math.abs(wa - wb), box.clientWidth - used));
  if (wa < wb) a.style.paddingLeft = pad + "px"; else b.style.paddingRight = pad + "px";
}

/* ---------- wax seal: a small sign of each craft ---------- */
const SEAL_ICON = {
  film: `<path d="M51 44 L77 60 L51 76 Z" fill="rgba(255,255,255,.93)" stroke="rgba(255,255,255,.93)" stroke-width="3" stroke-linejoin="round"/>`,
  makeup: `<g transform="rotate(38 60 60)" fill="rgba(255,255,255,.93)"><rect x="56.5" y="62" width="7" height="27" rx="3.5"/><rect x="55.5" y="53" width="9" height="10" rx="1.5" opacity=".75"/><path d="M55.5 54 C52 45 55 36 60 30 C65 36 68 45 64.5 54 Z"/></g>`,
  garden: `<g transform="translate(60 60)" fill="rgba(255,255,255,.93)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-12" rx="8" ry="12" transform="rotate(${a})"/>`).join("")}<circle r="6" fill="var(--seal, var(--accent))"/><circle r="3.2"/></g>`,
  paint: `<g fill="rgba(255,255,255,.93)"><path fill-rule="evenodd" d="M60 36 C80 36 90 48 88 60 C86 72 74 70 70 76 C66 83 70 88 60 88 C42 88 32 76 32 62 C32 46 44 36 60 36 Z M47 70 a5 5 0 1 0 0.1 0 Z"/></g><g fill="var(--seal, var(--accent))"><circle cx="50" cy="50" r="4.2"/><circle cx="63" cy="46" r="4.2"/><circle cx="75" cy="54" r="4.2"/></g>`,
  negative: `<path fill-rule="evenodd" fill="rgba(255,255,255,.93)" d="M38 45 h10 l4 -6 h16 l4 6 h10 a4 4 0 0 1 4 4 v22 a4 4 0 0 1 -4 4 h-44 a4 4 0 0 1 -4 -4 v-22 a4 4 0 0 1 4 -4 Z M60 47.5 a11.5 11.5 0 1 0 0.01 0 Z"/><circle cx="60" cy="59" r="6.5" fill="rgba(255,255,255,.93)"/><circle cx="79" cy="50.5" r="2.2" fill="var(--seal, var(--accent))"/>`,
};
function drawSeal(svg) {
  const R = rng(5), n = 30; let d = "";
  for (let i = 0; i <= n; i++) {
    const a = i / n * 6.283, r = 55 + (R() - .5) * 7;
    d += (i ? "L" : "M") + (60 + Math.cos(a) * r).toFixed(1) + " " + (60 + Math.sin(a) * r).toFixed(1);
  }
  svg.innerHTML = `<defs><radialGradient id="sg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient></defs>
    <path d="${d}Z" fill="var(--seal, var(--accent))"/><path d="${d}Z" fill="url(#sg)"/>
    <circle cx="60" cy="60" r="42" fill="none" stroke="rgba(0,0,0,.16)" stroke-width="3"/>
    <circle cx="60" cy="60" r="41" fill="none" stroke="#e2c98f" stroke-opacity=".85" stroke-width="1.8"/>
    ${invite ? SEAL_ICON[invite.craft] : ""}`;
}

/* ---------- words ---------- */
function render(v) {
  const L = { ...LABELS, cover: v.tag }, place = v.call.place, who = joinNames(v.people);
  document.body.dataset.craft = v.craft;
  if (v.tone) document.body.dataset.tone = v.tone;
  document.title = `For ${who} · jed & kah ming`;
  // the envelope
  $(".env-head small").textContent = "Specially for";
  for (const sel of ["#envName", "#cardName"]) $(sel).innerHTML = v.people.map(p => `<span class="nm">${esc(p)}</span>`).join(" &amp; ");
  $(".solem-tag").textContent = v.company || v.tag;
  $(".solem-tag").classList.toggle("co", !!v.company);
  // section labels; film negatives also get frame numbers
  $$("[data-k]").forEach((el, i) => {
    const text = L[el.dataset.k];
    el.innerHTML = !text ? "" : v.craft === "negative" ? `<b class="fr">${String(i + 1).padStart(2, "0")}A</b>${esc(text)}` : esc(text);
  });
  $("#where").textContent = v.company || place.name;
  $("#where").classList.toggle("co", !!v.company);
  $("#dear").textContent = "";
  $("#letter").innerHTML = `<span class="hi">Hi ${esc(v.people.join(" and "))}!</span>${esc(v.dear)}`;
  // call time
  // the time itself sits in .tm, so a drawing can sit snugly around it
  const time = v.call.at ? `<span class="tm">${esc(v.call.at)}</span>` + (v.call.until ? `<small>to ${esc(v.call.until)}</small>` : "")
    : v.call.ask ? `<span class="tm"><span class="ask">Ask ${esc(v.call.ask)}</span></span><small>for the time</small>` : `<span class="tm"><span class="ask">To be confirmed</span></span>`;
  $("#callHead").textContent = place.name;
  $("#callText").innerHTML = esc(v.callText);
  $("#callCard").innerHTML = callCard(v, time, place);
  $("#ways").innerHTML = /altro zafferano/i.test(place.name) ? WAYS : "";
  // the day: their own plan if the Sheet gives one, or the usual times with their line in place
  let rows = planRows(v.plan);
  if (!rows) {
    rows = [
      { t: "10.30am", w: "Tea ceremony", n: "At Altro Zafferano" },
      { t: "11am", w: "Solemnisation" },
      { t: "11.30am", w: "Guests arrive", n: "Any time until 12.30pm" },
      { t: "12.30pm", w: "Lunch" },
      { t: "3pm", w: "End" },
    ];
    const you = { t: v.call.at || "TBC", w: v.call.what, n: v.call.ask ? `Ask ${v.call.ask} for the time` : "", you: true };
    // their line goes after the last timed line that comes before it, or first if it has no time
    const at = mins(v.call.at);
    let after = 0;
    rows.forEach((r, i) => { const m = mins(r.t); if (at >= 0 && m >= 0 && m <= at) after = i + 1; });
    rows.splice(after, 0, you);
  }
  // a time range like 6.45-7.15am needs a wider time column
  $("#timeline").classList.toggle("wide", rows.some(r => String(r.t).length > 7));
  // a longer plan sits closer together, so the whole day fits on one screen
  $("#timeline").classList.toggle("long", rows.length > 6);
  $("#timeline").innerHTML = rows.map(r => `<li class="${r.you ? "you" : ""}"><span class="t">${esc(r.t)}</span><span class="w">${esc(r.w)}${r.you ? `<i class="you-tag">${v.people.length > 1 ? "You two" : "You"}</i>` : ""}${r.n ? `<small>${esc(r.n)}</small>` : ""}</span></li>`).join("");
  // lunch, photos, goodbye
  $("#lunchText").textContent = v.people.length > 1
    ? "Let us know for each of you if you'd like lunch and if there's anything you don't eat."
    : "Let us know if you'd like lunch and if there's anything you don't eat.";
  $("#usText").textContent = "";
  $("#bye").textContent = v.bye;
  $("#endArt").innerHTML = ART[v.craft](v);
  $("#coverMotif").innerHTML = MOTIF[v.craft] ? MOTIF[v.craft](v) : "";
  const days = Math.floor((new Date(DAY) - new Date()) / 86400000);
  $("#daysLeft").textContent = days > 0 ? `${days} days to go` : "";
  if (v.askLunch) renderLunch();
  else $("#lunch")?.remove();
}

// A plan written in the Sheet, one line per time: "6-8am: Bride makeup (you)". Lines can sit on
// separate lines in the cell or between | marks. A plan without times gives null, so the usual day shows.
function planRows(text) {
  const lines = String(text || "").split(/\n|\s\|\s|\|/).map(s => s.trim()).filter(Boolean);
  // the time ends at the first colon that isn't inside it, so 10:30am: Tea ceremony works too
  const rows = lines.map(l => /^(.{1,24}?):(?!\d{2})\s*(.+)$/.exec(l));
  if (!lines.length || rows.some(m => !m)) return null;
  return rows.map(m => ({ t: m[1].trim(), w: m[2].replace(/\s*\(you\)\s*$/i, "").trim(), you: /\(you\)\s*$/i.test(m[2]) }));
}

const WAYS = `<div class="card"><div class="ic" title="Parking"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16v-3.5L6 8h12l2 4.5V16z"/><path d="M4 16v2h3v-2M17 16v2h3v-2"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/><path d="M6.8 11h10.4"/></svg></div><div><span class="label">By car</span><p>Park at Republic Plaza, 9 Raffles Place. It's about 3 minutes' walk.</p></div></div>`;

/* ---------- lunch ---------- */
let editing = false, lunch = null;
async function api(method, body) {
  if (window.DRAFT) {
    // local preview: answers stay in this browser
    const key = "vlunch:" + token;
    if (method === "GET") { let saved = null; try { saved = JSON.parse(localStorage.getItem(key)); } catch (e) {} return DRAFT[token] ? { ok: true, vendor: DRAFT[token], lunch: saved } : { ok: false }; }
    const saved = { people: body.people, updated: new Date().toISOString() };
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
    await new Promise(r => setTimeout(r, 300));
    return { ok: true, lunch: saved };
  }
  const stop = window.AbortController ? new AbortController() : null;
  const timer = stop && setTimeout(() => stop.abort(), method === "GET" ? 30000 : 60000);
  try {
    const r = method === "GET"
      ? await fetch(CONFIG.API_URL + "?kind=vendor&t=" + encodeURIComponent(token), stop ? { signal: stop.signal } : {})
      : await fetch(CONFIG.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ kind: "vendor", t: token, ...body }), ...(stop ? { signal: stop.signal } : {}) });
    return await r.json();
  } finally { clearTimeout(timer); }
}
const PLATE = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="4"/><path d="M2.5 4v5c0 1 .8 1.8 1.8 1.8M4.3 4v16M21.5 4c-1.6 1.6-2 4-2 6.5h2V20"/></svg>`;
const NOPE = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>`;
function renderLunch() {
  const v = invite, saved = lunch, body = $("#lunchBody"), pair = v.people.length > 1;
  const complete = !!saved && v.people.every((n, i) => saved.people[i] && (saved.people[i].lunch === "yes" || saved.people[i].lunch === "no"));
  if (complete && !editing) {
    body.innerHTML = `<div class="card lunch-done">
      <span class="label">Got it! Thanks!!</span>
      ${saved.people.map(p => `<p><b>${pair ? esc(p.name) + ": " : ""}</b>${p.lunch === "yes" ? "Yes please!" : "It's okay! Thanks!!"}${p.lunch === "yes" && p.diet ? `<small>${esc(p.diet)}</small>` : ""}</p>`).join("")}
      <div class="row"><button class="btn" type="button" id="lunchChange">Change</button></div>
    </div>`;
    $("#lunchChange").onclick = () => { editing = true; renderLunch(); };
    return;
  }
  const was = i => (saved && saved.people[i]) || {};
  body.innerHTML = `<form id="lform" class="lunch-form" novalidate>
    ${v.people.map((name, i) => `<div class="person" data-i="${i}">
      ${pair ? `<h3>${esc(name)}</h3>` : ""}
      <div class="opts" role="radiogroup" aria-label="Lunch for ${esc(name)}?">
        <label><input type="radio" name="l${i}" value="yes" ${was(i).lunch === "yes" ? "checked" : ""}><span>${PLATE}Yes please!</span></label>
        <label><input type="radio" name="l${i}" value="no" ${was(i).lunch === "no" ? "checked" : ""}><span>${NOPE}It's okay! Thanks!!</span></label>
      </div>
      <div class="diet" ${was(i).lunch === "yes" ? "" : "hidden"}>
        <label for="d${i}">Anything you don't eat?</label>
        <textarea id="d${i}" name="d${i}" maxlength="300" placeholder="no onion, no garlic, ...">${esc(was(i).diet || "")}</textarea>
      </div>
    </div>`).join("")}
    <div class="err" id="lerr" role="alert"></div>
    <div class="row">${complete ? `<button class="btn" type="button" id="lcancel">Cancel</button>` : ""}<button class="btn solid" type="submit" id="lsend">Send</button></div>
  </form>`;
  const form = $("#lform");
  form.addEventListener("change", e => {
    const m = /^l(\d+)$/.exec(e.target.name || "");
    if (m) form.querySelector(`.person[data-i="${m[1]}"] .diet`).hidden = e.target.value !== "yes";
  });
  if ($("#lcancel")) $("#lcancel").onclick = () => { editing = false; renderLunch(); };
  let sending = false;
  form.onsubmit = async e => {
    e.preventDefault();
    if (sending) return;
    const people = v.people.map((name, i) => {
      const pick = form.querySelector(`input[name="l${i}"]:checked`);
      return { name, lunch: pick ? pick.value : "", diet: pick && pick.value === "yes" ? form.querySelector(`#d${i}`).value.trim() : "" };
    });
    if (people.some(p => !p.lunch)) { $("#lerr").textContent = pair ? "Please pick one for each of you." : "Please pick one."; return; }
    sending = true; $("#lerr").textContent = ""; $("#lsend").disabled = true; $("#lsend").textContent = "Sending…";
    try {
      const res = await api("POST", { people });
      if (!res.ok) throw new Error(res.error || "failed");
      lunch = res.lunch || { people };
      editing = false;
      renderLunch();
    } catch (x) {
      sending = false; $("#lsend").disabled = false; $("#lsend").textContent = "Send";
      $("#lerr").textContent = "We couldn't send that. Please check your connection and try again.";
    }
  };
}
