/**
 * RSVP backend for the wedding invitation.
 * Lives in a Google Sheet (Extensions > Apps Script). Guest names stay in the sheet,
 * so the public page only sees an invite after someone opens its link.
 */

// Paste the address of the published invitation page here (no # at the end).
const SITE_URL = 'https://jedlwk.github.io/kahming-jed';
// RSVPs can be changed until this moment (Singapore time).
const DEADLINE = new Date('2027-01-06T23:59:59+08:00');
// You always get an email for each reply and note. To add more people, use Invites > Set who gets emails.
// Their addresses are kept in the script's own settings, not in this file, so they never reach the public repo.

const COURSES = ['starter', 'pasta', 'main', 'dessert'];
// The dishes a guest can pick. Keep this the same as COURSES in site/index.html.
const MENU = { starter: ['Burrata', 'Foie Gras'], pasta: ['Stracciatella', 'Wagyu Beef Cheek'], main: ['Cod Fish', 'Beef Striploin'], dessert: ['Tiramisu', 'Cheesecake'] };
const GUESTS = 'Guests';
const RESPONSES = 'Responses';
const HISTORY = 'History';
const SUMMARY = 'Summary';
const NOTES = 'Notes';
// Guests columns. The code finds each one by its header, so the order can change.
// A name can hold English and Chinese, like "Mum / 老妈". The invite shows the Chinese part in Chinese.
const GUEST_HEADERS = ['Token', 'Guest 1', 'Gender 1 (F/M)', 'Guest 2', 'Gender 2 (F/M)', 'Guest 3', 'Gender 3 (F/M)',
  'Solemnisation (Y/N)', 'Chinese option (Y/N)', 'Start in Chinese (Y/N)', 'Family (Jed / Kah Ming)', 'Link',
  'Sent?', 'Reply', 'Notes sent', 'Photos sent'];
// Mark Sent? with DONE once you've sent that invite. The Summary counts a guest as invited from then on.
// The script fills in the last three. A blank Reply means that invite hasn't replied yet.
const FILLED = ['Reply', 'Notes sent', 'Photos sent'];
// Vendors get their own invite page (vendor.html), one row per invite on the Vendors tab.
// Two people share a row, like "Sam & Alex". Arrive and Until are times like 6.15am.
// Ask for time names who has the time when it isn't fixed yet. Look picks the design:
// film, makeup, garden, paint or negative.
// Plan is their plan for the day, one line per time, like "6-8am: Bride makeup (you)". Put the lines
// on separate lines in the cell or between | marks, and mark their part with (you). A Plan with no
// times is just their own line, shown with the usual times of the day.
// Ask about lunch: N skips the lunch question. The script fills in the last five columns.
const VENDORS = 'Vendors';
const VENDOR_HEADERS = ['Token', 'Company', 'Names', 'Look', 'Tone', 'Tag', 'Arrive', 'Until', 'Ask for time', 'Place',
  'Address', 'Map search', 'Plan', 'Call note', 'Message', 'Goodbye', 'Ask about lunch (Y/N)', 'Link',
  'Lunch 1', 'Food note 1', 'Lunch 2', 'Food note 2', 'Replied'];
const LOOKS = ['film', 'makeup', 'garden', 'paint', 'negative'];

/** Adds a menu to the sheet, then brings the Summary up to date, so the day counts are right whenever you open it. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Invites')
    .addItem('Set up sheets', 'setup')
    .addItem('Make links for new guests', 'makeLinks')
    .addItem('Make links for new vendors', 'makeVendorLinks')
    .addItem('Refresh summary', 'refreshSummary')
    .addItem('Set who gets emails', 'setRecipients')
    .addToUi();
  // waits for a guest's save that is refreshing it right now, and skips if that takes too long
  try {
    const lock = LockService.getScriptLock();
    if (lock.tryLock(10000)) {
      try { refreshSummary(); } finally { lock.releaseLock(); }
    }
  } catch (x) { console.error('Summary refresh on open failed: ' + x); }
}

/** Creates the four tabs with their headers. Safe to run again. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const make = (name, headers) => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(headers).setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    return sh;
  };
  const guests = make(GUESTS, GUEST_HEADERS);
  // an older Guests tab gets any missing columns added at the end
  const key = h => String(h).toLowerCase().split('(')[0].trim();
  const have = guests.getRange(1, 1, 1, Math.max(guests.getLastColumn(), 1)).getValues()[0].map(key);
  GUEST_HEADERS.forEach(h => {
    if (have.indexOf(key(h)) < 0) { have.push(key(h)); guests.getRange(1, have.length).setValue(h).setFontWeight('bold'); }
  });
  make(RESPONSES, ['Token', 'Guest', 'Attending', 'Starter', 'Pasta', 'Main', 'Dessert', 'Message', 'First reply', 'Last updated', 'Times changed', 'Email', 'Food note']);
  make(HISTORY, ['When', 'Token', 'Invite', 'Change']);
  make(NOTES, ['When', 'Token', 'From', 'Note', 'Photos']);
  photoFolder_();
  make(SUMMARY, ['Item', 'Count', '%', 'Out of']);
  make(VENDORS, VENDOR_HEADERS);
}

/** Finds each Guests column by its header. */
function guestCols_(header) {
  const at = re => header.findIndex(h => re.test(String(h).trim()));
  return {
    token: at(/^token/i), link: at(/^link/i), solem: at(/^solem/i),
    zh: at(/^chinese/i), zhFirst: at(/^start in chinese/i), family: at(/^family/i), sent: at(/^sent/i),
    guests: [1, 2, 3].map(n => ({ name: at(new RegExp('^guest ' + n + '\\b', 'i')), gender: at(new RegExp('^gender ' + n + '\\b', 'i')) }))
      .filter(c => c.name >= 0),
  };
}
const yes_ = v => /^y/i.test(String(v || '').trim());
// Family can say whose family it is, like "Jed" or "Kah Ming". Anything except blank or N counts.
const marked_ = v => { const t = String(v || '').trim(); return !!t && !/^no?$/i.test(t); };
// Sent? counts once it says DONE, or anything else except blank, N, No, FALSE, 0, Not yet, TBC or Pending
const sentMark_ = v => { const t = String(v || '').trim(); return !!t && !/^(no?|false|0|not\b.*|tbc|tbd|pending)$/i.test(t); };
// Guest text going into the sheet. Text that starts with = + - or @ would be read as a formula,
// so it gets a ' in front, which the sheet keeps as plain text and doesn't show.
const cell_ = v => typeof v === 'string' && /^[=+\-@']/.test(v) ? "'" + v : v;
function guestsIn_(r, c) {
  return c.guests.map(g => ({
    name: String(r[g.name] || '').trim(),
    gender: g.gender >= 0 && String(r[g.gender]).trim().toUpperCase() === 'M' ? 'M' : 'F',
  })).filter(g => g.name);
}

/** Makes a link code like weiling-marcus-k3x9: the names, then a random end so links can't be guessed. */
function makeToken_(guests, used) {
  // English part only, so "Mum / 老妈" becomes "mum"
  const slug = n => String(n || '').split(/\s+\/\s+/)[0].toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const names = guests.map(g => slug(g.name)).filter(Boolean).join('-') || 'invite';
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let t;
  do {
    let end = '';
    for (let i = 0; i < 4; i++) end += chars[Math.floor(Math.random() * chars.length)];
    t = names + '-' + end;
  } while (used.has(t));
  used.add(t);
  return t;
}

/** Gives every guest row without a token a new one, and writes its link. Warns about a row copied with its token. */
function makeLinks() {
  const sh = SpreadsheetApp.getActive().getSheetByName(GUESTS);
  const rows = sh.getDataRange().getValues();
  const c = guestCols_(rows[0]);
  const used = new Set(rows.slice(1).map(r => String(r[c.token]).trim()).filter(Boolean));
  const seen = new Set(), copies = [];
  for (let i = 1; i < rows.length; i++) {
    const guests = guestsIn_(rows[i], c);
    if (!guests.length) continue;
    let t = String(rows[i][c.token]).trim();
    if (!t) {
      t = makeToken_(guests, used);
      sh.getRange(i + 1, c.token + 1).setValue(t);
    }
    if (seen.has(t)) copies.push(i + 1);
    seen.add(t);
    if (c.link >= 0) sh.getRange(i + 1, c.link + 1).setValue(SITE_URL + '/#' + t);
  }
  if (copies.length) SpreadsheetApp.getUi().alert('Row ' + copies.join(', ') + ' has the same Token as a row above it, so both open the same invite. Clear the Token on the copy, then run this again.');
}

function findInvite_(token) {
  token = String(token || '').trim();
  if (!token) return null;
  const rows = SpreadsheetApp.getActive().getSheetByName(GUESTS).getDataRange().getValues();
  const c = guestCols_(rows[0]);
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[c.token]).trim() !== token) continue;
    // only family rows get the Chinese option; some of them open in Chinese
    const zh = c.zh >= 0 && yes_(r[c.zh]);
    return {
      guests: guestsIn_(r, c),
      solem: c.solem >= 0 && yes_(r[c.solem]),
      family: zh || (c.family >= 0 && marked_(r[c.family])),
      // Jed's family sees the couple's Chinese names, Jed's first
      side: c.family >= 0 && /^jed\b/i.test(String(r[c.family]).trim()) ? 'jed' : '',
      zh: zh,
      lang: zh && c.zhFirst >= 0 && yes_(r[c.zhFirst]) ? 'zh' : 'en',
    };
  }
  return null;
}

/**
 * Finds each guest's Responses row and gives its place in rows, or -1 for a guest with no reply yet.
 * A guest matches by name first. A guest renamed after replying keeps their reply by place,
 * but only when the invite has exactly one row per guest, and never a row another guest already has.
 */
function matchRows_(rows, token, guests) {
  token = String(token || '').trim();
  const mine = [];
  if (token) rows.forEach((r, k) => { if (String(r[0]).trim() === token) mine.push(k); });
  const taken = new Set();
  const at = guests.map(g => {
    const k = mine.find(k => !taken.has(k) && String(rows[k][1]).trim() === g.name);
    if (k === undefined) return -1;
    taken.add(k);
    return k;
  });
  if (mine.length === guests.length) {
    const spare = mine.filter(k => !taken.has(k));
    at.forEach((k, i) => { if (k < 0 && spare.length) at[i] = spare.shift(); });
  }
  return at;
}

function readRsvp_(token, invite) {
  const rows = SpreadsheetApp.getActive().getSheetByName(RESPONSES).getDataRange().getValues();
  const at = matchRows_(rows, token, invite.guests);
  const found = at.filter(k => k > 0);
  if (!found.length) return null;
  const people = at.map(k => {
    if (k < 1) return {};
    const r = rows[k];
    const p = { attending: r[2] === 'Yes' ? 'yes' : 'no' };
    COURSES.forEach((c, j) => { if (r[3 + j]) p[c] = r[3 + j]; });
    if (r[12]) p.food = String(r[12]);
    return p;
  });
  // every save writes the same email and message to each guest's row, so the first one has them
  const first = rows[Math.min.apply(null, found)];
  return { people: people, message: first[7] || '', updated: first[9], email: first[11] || '' };
}

/** Everyone who gets reply and note emails: you, plus anyone added with Set who gets emails. */
function notifyTo_() {
  const extra = PropertiesService.getScriptProperties().getProperty('NOTIFY') || '';
  const all = [Session.getEffectiveUser().getEmail()].concat(extra.split(/[,;\s]+/));
  const seen = new Set();
  return all.map(e => e.trim()).filter(e => e && !seen.has(e.toLowerCase()) && seen.add(e.toLowerCase())).join(',');
}

/** Menu item: asks who else should get emails, and saves it privately. */
function setRecipients() {
  const ui = SpreadsheetApp.getUi(), props = PropertiesService.getScriptProperties();
  const now = props.getProperty('NOTIFY') || '';
  const res = ui.prompt('Who else gets an email?', 'Type their emails, separated by commas. You always get one.\nNow: ' + (now || 'only you'), ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  const list = res.getResponseText().split(/[,;\s]+/).filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  props.setProperty('NOTIFY', list.join(', '));
  ui.alert(list.length ? 'Emails will also go to ' + list.join(', ') + '.' : 'Emails will go only to you.');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Page load: returns the invite and any saved reply. */
function doGet(e) {
  if (e.parameter.kind === 'vendor') return json_(vendorGet_(e.parameter.t));
  const token = e.parameter.t;
  const invite = findInvite_(token);
  if (!invite) return json_({ ok: false, error: 'not_found' });
  return json_({ ok: true, invite: invite, rsvp: readRsvp_(token, invite), locked: new Date() > DEADLINE });
}

/** All form posts land here. Notes and photos have their own handlers. */
function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  if (body.kind === 'vendor') return saveVendorLunch_(body);
  if (body.action === 'photo') return savePhoto_(body);
  if (body.action === 'note') return saveNote_(body);
  return saveRsvp_(e);
}

/** Saves one guest photo into a Drive folder that only you can see. */
function savePhoto_(body) {
  const invite = findInvite_(body.t);
  if (!invite) return json_({ ok: false, error: 'not_found' });
  const data = String(body.data || '');
  if (!/^image\/(jpeg|png|webp)$/.test(body.type) || data.length > 12e6) return json_({ ok: false, error: 'invalid' });
  const who = invite.guests.map(g => g.name).join(' & ');
  const stamp = Utilities.formatDate(new Date(), 'Asia/Singapore', 'yyyy-MM-dd HHmmss');
  const ext = body.type === 'image/png' ? 'png' : body.type === 'image/webp' ? 'webp' : 'jpg';
  const blob = Utilities.newBlob(Utilities.base64Decode(data), body.type, `${who} ${stamp} ${Math.floor(Math.random() * 1000)}.${ext}`);
  photoFolder_().createFile(blob);
  return json_({ ok: true });
}

function photoFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const folder = DriveApp.createFolder('kah ming & jed: photos from guests');
  props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

/** Saves a note to the Notes tab, then emails it to you. */
function saveNote_(body) {
  const token = String(body.t || '').trim();
  const invite = findInvite_(token);
  if (!invite) return json_({ ok: false, error: 'not_found' });
  const note = String(body.note || '').slice(0, 2000);
  // how many photos went through, as a whole number from 0 to 30 (the page sends 30 at most)
  const photos = Math.max(0, Math.min(30, Math.floor(Number(body.photos) || 0)));
  if (!note && !photos) return json_({ ok: false, error: 'invalid' });
  const who = invite.guests.map(g => g.name).join(' & ');
  const ss = SpreadsheetApp.getActive();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = ss.getSheetByName(NOTES) || ss.insertSheet(NOTES);
    if (sh.getLastRow() === 0) sh.appendRow(['When', 'Token', 'From', 'Note', 'Photos']);
    sh.appendRow([new Date(), token, cell_(who), cell_(note), photos]);
  } finally {
    lock.releaseLock();
  }
  // the note is saved now, so the email and the refresh can't make it look failed
  notify_(token, who, 'A note from ' + who, () => (note ? '"' + note + '"\n\n' : '') + (photos ? photos + ' photo(s) added to ' + photoFolder_().getUrl() + '\n\n' : '') + 'Sheet: ' + ss.getUrl());
  afterSave_();
  return json_({ ok: true });
}

/** RSVP submit: saves the reply and logs what changed, then emails you and refreshes the Summary. */
function saveRsvp_(e) {
  const body = JSON.parse(e.postData.contents);
  const token = String(body.t || '').trim();
  const invite = findInvite_(token);
  if (!invite) return json_({ ok: false, error: 'not_found' });
  if (new Date() > DEADLINE) return json_({ ok: false, error: 'closed' });

  const people = (body.people || []).slice(0, invite.guests.length);
  const message = String(body.message || '').slice(0, 600);
  const email = String(body.email || '').trim().slice(0, 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, error: 'invalid' });
  const valid = people.length === invite.guests.length && people.every(p => p && (p.attending === 'yes' || p.attending === 'no'));
  if (!valid) return json_({ ok: false, error: 'invalid' });
  // anyone coming can tick Other Dietary Preferences and leave a food note
  people.forEach(p => { p.food = p.attending === 'yes' ? String(p.food || '').trim().slice(0, 300) : ''; });

  const who = invite.guests.map(g => g.name).join(' & ');
  const ss = SpreadsheetApp.getActive();
  const changes = [];
  let before = null;
  // the lock covers only the reading and writing, so replies that come in together don't wait long
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    before = readRsvp_(token, invite);
    // a dish must be on the menu, or be the one already saved for that guest
    const offMenu = people.some((p, i) => p.attending === 'yes' && COURSES.some(c => {
      const d = String(p[c] || ''), had = before && before.people[i] ? String(before.people[i][c] || '') : '';
      return d && MENU[c].indexOf(d) < 0 && d !== had;
    }));
    if (offMenu) {
      // shows in History, so a menu that no longer matches the page gets noticed
      const hs = ss.getSheetByName(HISTORY);
      if (hs) hs.appendRow([new Date(), token, cell_(who), 'Reply refused: a dish not on MENU in Code.gs. Check it matches COURSES in the page.']);
      return json_({ ok: false, error: 'invalid' });
    }

    const sh = ss.getSheetByName(RESPONSES);
    const rows = sh.getDataRange().getValues();
    const now = new Date();
    // an older Responses tab gets the Food note header
    if (!String(rows[0][12] || '').trim()) sh.getRange(1, 13).setValue('Food note').setFontWeight('bold');
    const at = matchRows_(rows, token, invite.guests);

    invite.guests.forEach((g, i) => {
      const p = people[i];
      const yes = p.attending === 'yes';
      const dishes = COURSES.map(c => (yes ? String(p[c] || '') : ''));
      const row = [token, g.name, yes ? 'Yes' : 'No'].concat(dishes, [message]).map(cell_);
      const k = at[i];
      if (k < 1) {
        sh.appendRow(row.concat([now, now, 0, cell_(email), cell_(p.food)]));
        changes.push(g.name + ': ' + describe_(p));
      } else {
        const old = before && before.people[i];
        const changed = describe_(old || {}) !== describe_(p);
        sh.getRange(k + 1, 1, 1, 8).setValues([row]);
        sh.getRange(k + 1, 10).setValue(now);
        sh.getRange(k + 1, 12, 1, 2).setValues([[cell_(email), cell_(p.food)]]);
        if (changed) {
          sh.getRange(k + 1, 11).setValue(Number(rows[k][10] || 0) + 1);
          changes.push(g.name + ': ' + describe_(old || {}) + '  >  ' + describe_(p));
        }
      }
    });
    if (before && before.message !== message) changes.push('Message: "' + message + '"');
    if (before && (before.email || '') !== email) changes.push('Email: ' + (email || 'none'));
    const hs = ss.getSheetByName(HISTORY);
    if (changes.length && hs) hs.appendRow([now, token, cell_(who), cell_(changes.join('\n'))]);
  } finally {
    lock.releaseLock();
  }

  // the reply is saved now, so the email and the refresh can't make it look failed
  if (changes.length) {
    const subject = (before ? 'RSVP changed: ' : 'New RSVP: ') + who;
    notify_(token, who, subject, () => changes.join('\n') + (email && !before ? '\nEmail: ' + email : '') + (message && !before ? '\n\nMessage: "' + message + '"' : '') + '\n\nSheet: ' + ss.getUrl());
  }
  afterSave_();
  return json_({ ok: true, rsvp: readRsvp_(token, invite), locked: false });
}

/** Emails you about a save. If it can't go, for example once the day's email limit is used up, History says so. */
function notify_(token, who, subject, text) {
  try {
    MailApp.sendEmail(notifyTo_(), subject, text());
  } catch (x) {
    console.error('Email failed: ' + x);
    try {
      const hs = SpreadsheetApp.getActive().getSheetByName(HISTORY);
      if (hs) hs.appendRow([new Date(), token, cell_(who), cell_("The email to you didn't send: " + String((x && x.message) || x))]);
    } catch (y) {}
  }
}

/** Refreshes the Summary and the Guests columns after a save. A problem here never fails the guest's save. */
function afterSave_() {
  const lock = LockService.getScriptLock();
  let got = false;
  try {
    lock.waitLock(30000);
    got = true;
    refreshSummary();
  } catch (x) {
    console.error('Refresh after a save failed: ' + x);
  } finally {
    if (got) lock.releaseLock();
  }
}

function describe_(p) {
  if (!p || !p.attending) return 'no reply';
  if (p.attending === 'no') return "can't make it";
  return 'coming (' + COURSES.map(c => p[c] || 'no ' + c).join(', ') + (p.food ? ', food note: "' + p.food + '"' : '') + ')';
}

/** Fills in the Summary tab, with a % next to most counts, then the Guests columns. */
function refreshSummary() {
  const ss = SpreadsheetApp.getActive();
  const grows = ss.getSheetByName(GUESTS).getDataRange().getValues();
  const gc = guestCols_(grows[0]);
  const resp = ss.getSheetByName(RESPONSES).getDataRange().getValues().slice(1);
  const nsh = ss.getSheetByName(NOTES);
  const notes = nsh ? nsh.getDataRange().getValues().slice(1) : [];
  const wrote = new Set(notes.filter(x => String(x[3] || '').trim()).map(x => String(x[1]).trim()));
  const shared = new Set(notes.filter(x => photos_(x) > 0).map(x => String(x[1]).trim()));
  // one entry per guest on the Guests tab, with their Responses row once they reply.
  // An invite counts as sent once Sent? is marked, or once they reply or send a note.
  // A row copied with its token opens the invite above it, so it gets no replies of its own.
  const invites = [], people = [], seen = new Set();
  let copies = 0;
  grows.slice(1).forEach(r => {
    const guests = guestsIn_(r, gc);
    if (!guests.length) return;
    const token = String(r[gc.token] || '').trim();
    const copy = !!token && seen.has(token);
    if (copy) copies++;
    seen.add(token);
    const solem = gc.solem >= 0 && yes_(r[gc.solem]);
    const replies = copy ? guests.map(() => null) : repliesFor_(resp, token, guests);
    const replied = replies.some(Boolean);
    const told = gc.sent >= 0 ? sentMark_(r[gc.sent]) : !!token;
    const sent = told || replied || (!copy && (wrote.has(token) || shared.has(token)));
    invites.push({ token: copy ? '' : token, sent: sent, replied: replied });
    replies.forEach(x => people.push({ solem: solem, sent: sent, r: x }));
  });
  const invited = people.filter(p => p.sent), replied = people.filter(p => p.r), coming = replied.filter(p => p.r[2] === 'Yes');
  const solem = people.filter(p => p.solem), solemInvited = solem.filter(p => p.sent);
  const solemReplied = solem.filter(p => p.r), solemComing = solemReplied.filter(p => p.r[2] === 'Yes');
  const sentInvites = invites.filter(v => v.sent);
  // notes from links no longer on the Guests tab, like old tests, are left out
  const onList = new Set(invites.map(v => v.token).filter(Boolean));
  const listNotes = notes.filter(x => onList.has(String(x[1]).trim()));
  const now = new Date(), day = 864e5;

  const out = [], heads = [];
  const head = title => { if (out.length) out.push(['', '', '', '']); heads.push(out.length); out.push([title, '', '', '']); };
  const add = (item, n, of, what) => out.push([item, n, of ? Math.round(n / of * 100) + '%' : '', of ? 'of ' + of + ' ' + what : '']);

  head('Replies');
  add('Guests on the list', people.length);
  add('Invited', invited.length, people.length, 'on the list');
  add('Replied', replied.length, invited.length, 'invited');
  add('Waiting on', invited.length - replied.length, invited.length, 'invited');
  add('Coming', coming.length, replied.length, 'replied');
  add("Can't make it", replied.length - coming.length, replied.length, 'replied');
  add('Changed their reply', replied.filter(p => Number(p.r[10]) > 0).length, replied.length, 'replied');
  add('Replied in the last 7 days', replied.filter(p => p.r[8] instanceof Date && now - p.r[8] < 7 * day).length);
  // a formula, so the count goes down each day even when nothing else changes
  add('Days left to reply (by ' + Utilities.formatDate(DEADLINE, 'Asia/Singapore', 'dd MMM yyyy') + ')',
    '=MAX(0,DATE(' + Utilities.formatDate(DEADLINE, 'Asia/Singapore', 'yyyy,M,d') + ')-TODAY()+1)');

  head('Invites');
  add('Invites on the list', invites.length);
  add('Sent', sentInvites.length, invites.length, 'on the list');
  add('Not sent yet', invites.length - sentInvites.length, invites.length, 'on the list');
  add('Replied', sentInvites.filter(v => v.replied).length, sentInvites.length, 'sent');
  add('Waiting on', sentInvites.filter(v => !v.replied).length, sentInvites.length, 'sent');
  if (gc.sent < 0) add('No Sent? column on Guests, so every invite with a link counts as sent', '');
  if (copies) add('Rows with the same Token as a row above (clear it on the copy, then Make links)', copies);

  head('Solemnisation');
  add('Guests on the list', solem.length);
  add('Invited', solemInvited.length, solem.length, 'on the list');
  add('Coming', solemComing.length, solemInvited.length, 'invited');
  add("Can't make it", solemReplied.length - solemComing.length, solemInvited.length, 'invited');
  add('Waiting on', solemInvited.length - solemReplied.length, solemInvited.length, 'invited');

  head('Lunch');
  add('Guests coming', coming.length);
  COURSES.forEach((c, j) => {
    const course = c[0].toUpperCase() + c.slice(1);
    MENU[c].forEach(dish => add(course + ': ' + dish, coming.filter(p => p.r[3 + j] === dish).length, coming.length, 'coming'));
    add(course + ': none picked', coming.filter(p => !p.r[3 + j]).length, coming.length, 'coming');
  });
  add('Food notes', coming.filter(p => String(p.r[12] || '').trim()).length, coming.length, 'coming');

  // the note box sits below the reply, so notes and photos are out of the invites that replied
  head('Notes and photos');
  const answered = invites.filter(v => v.replied);
  add('Invites that sent a note', answered.filter(v => wrote.has(v.token)).length, answered.length, 'invites replied');
  add('Notes sent', listNotes.filter(x => String(x[3] || '').trim()).length);
  add('Invites that sent photos', answered.filter(v => shared.has(v.token)).length, answered.length, 'invites replied');
  add('Photos sent', listNotes.reduce((n, x) => n + photos_(x), 0));
  add("Sent a note or photos but haven't replied", invites.filter(v => v.token && !v.replied && (wrote.has(v.token) || shared.has(v.token))).length);

  // only columns A to D are the script's, so anything you add from column E on stays
  const sh = ss.getSheetByName(SUMMARY);
  sh.getRange(1, 1, Math.max(sh.getLastRow(), out.length + 1), 4).clear();
  sh.getRange(1, 1, 1, 4).setValues([['Item', 'Count', '%', 'Out of']]).setFontWeight('bold');
  sh.getRange(2, 1, out.length, 4).setValues(out);
  heads.forEach(i => sh.getRange(i + 2, 1).setFontWeight('bold'));
  sh.autoResizeColumns(1, 4);
  refreshGuests_();
}

// the photo count on a Notes row, read as a whole number from 0 up
const photos_ = x => Math.max(0, Math.floor(Number(x[4]) || 0));

/** The Responses rows for one invite, in guest order, with null for a guest who hasn't replied. */
function repliesFor_(resp, token, guests) {
  return matchRows_(resp, token, guests).map(k => (k < 0 ? null : resp[k]));
}

/** Shows on each Guests row whether they replied, and how many notes and photos they sent. */
function refreshGuests_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(GUESTS);
  const rows = sh.getDataRange().getValues();
  if (rows.length < 2) return;
  const header = rows[0].map(h => String(h).trim().toLowerCase());
  // an older Guests tab gets the three columns added at the end
  const at = FILLED.map(h => {
    let i = header.indexOf(h.toLowerCase());
    if (i < 0) { header.push(h.toLowerCase()); i = header.length - 1; sh.getRange(1, i + 1).setValue(h).setFontWeight('bold'); }
    return i;
  });
  const c = guestCols_(rows[0]);
  const resp = ss.getSheetByName(RESPONSES).getDataRange().getValues().slice(1);
  const nsh = ss.getSheetByName(NOTES);
  const notes = nsh ? nsh.getDataRange().getValues().slice(1) : [];
  const first = {};
  const out = rows.slice(1).map((r, n) => {
    const token = String(r[c.token] || '').trim();
    const guests = guestsIn_(r, c);
    if (!token || !guests.length) return ['', '', ''];
    if (first[token]) return ['Same Token as row ' + first[token], '', ''];
    first[token] = n + 2;
    const replies = repliesFor_(resp, token, guests).filter(Boolean);
    const coming = replies.filter(x => x[2] === 'Yes').length;
    const waiting = guests.length - replies.length;
    // a guest added to the invite after it replied shows as no reply yet
    const reply = !replies.length ? '' : !waiting ? (coming === guests.length ? 'Coming' : !coming ? 'Not coming' : coming + ' of ' + guests.length + ' coming')
      : [coming ? coming + ' coming' : '', replies.length - coming ? replies.length - coming + ' not coming' : '', waiting + ' no reply yet'].filter(Boolean).join(', ');
    const sent = notes.filter(x => String(x[1]).trim() === token);
    return [reply, sent.filter(x => String(x[3]).trim()).length, sent.reduce((m, x) => m + photos_(x), 0)];
  });
  at.forEach((col, j) => sh.getRange(2, col + 1, out.length, 1).setValues(out.map(o => [o[j]])));
}

/* ---------- vendors ---------- */
/** Finds each Vendors column by its header. */
function vendorCols_(header) {
  const at = re => header.findIndex(h => re.test(String(h).trim()));
  return {
    token: at(/^token\b/i), company: at(/^company\b/i), names: at(/^names?\b/i), look: at(/^look\b/i), tone: at(/^tone\b/i),
    tag: at(/^tag\b/i), arrive: at(/^arrive\b/i), until: at(/^until\b/i), ask: at(/^ask for time\b/i), place: at(/^place\b/i),
    address: at(/^address\b/i), map: at(/^map search\b/i), plan: at(/^plan\b/i), call: at(/^call note\b/i),
    askLunch: at(/^ask about lunch\b/i),
    message: at(/^message\b/i), bye: at(/^goodbye\b/i), link: at(/^link\b/i), replied: at(/^replied\b/i),
    lunch: [1, 2].map(n => ({ lunch: at(new RegExp('^lunch ' + n + '\\b', 'i')), food: at(new RegExp('^food note ' + n + '\\b', 'i')) })),
  };
}
// The sheet can turn a time like 10am into a time value, so times are read as the cell shows them
// (like 10:00 AM) and go back to the page the way people write them (10am).
function timeText_(shown) {
  const s = String(shown == null ? '' : shown).trim();
  const m = /^(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?\s*([ap])\.?m\.?$/i.exec(s) || /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(s);
  if (!m || +m[1] > 23) return s;
  let h = +m[1];
  const ap = m[3] ? m[3].toLowerCase() + 'm' : h >= 12 ? 'pm' : 'am';
  if (!m[3]) h = h % 12 || 12;
  return h + (!m[2] || m[2] === '00' ? '' : '.' + m[2]) + ap;
}
// Up to two people, written like "Sam & Alex" or "Sam and Alex"
const vendorNames_ = s => String(s || '').split(/\s*&\s*|\s+and\s+/i).map(n => n.trim()).filter(Boolean).slice(0, 2);

/** Gives every vendor row without a token a new one, like v-sam-alex-k3x9, and writes its link. */
function makeVendorLinks() {
  const ui = SpreadsheetApp.getUi(), sh = SpreadsheetApp.getActive().getSheetByName(VENDORS);
  if (!sh) return ui.alert('There is no Vendors tab yet. Run Invites > Set up sheets first.');
  const rows = sh.getDataRange().getValues(), c = vendorCols_(rows[0]);
  if (c.token < 0 || c.names < 0) return ui.alert('The Vendors tab needs its Token and Names columns. Run Invites > Set up sheets on a new tab to see them all.');
  const used = new Set(rows.slice(1).map(r => String(r[c.token]).trim()).filter(Boolean));
  const seen = new Set(), copies = [];
  for (let i = 1; i < rows.length; i++) {
    const names = vendorNames_(rows[i][c.names]);
    if (!names.length) continue;
    let t = String(rows[i][c.token]).trim();
    if (!t) {
      do { t = 'v-' + makeToken_(names.map(n => ({ name: n })), new Set()); } while (used.has(t));
      used.add(t);
      sh.getRange(i + 1, c.token + 1).setValue(t);
    }
    if (seen.has(t)) copies.push(i + 1);
    seen.add(t);
    if (c.link >= 0) sh.getRange(i + 1, c.link + 1).setValue(SITE_URL + '/vendor.html#' + t);
  }
  if (copies.length) ui.alert('Row ' + copies.join(', ') + ' has the same Token as a row above it, so both open the same page. Clear the Token on the copy, then run this again.');
}

/** The vendor invite for a link code, with its row, or null. */
function findVendor_(token) {
  token = String(token || '').trim();
  if (!token) return null;
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(VENDORS);
  if (!sh) return null;
  const range = sh.getDataRange(), rows = range.getValues(), shown = range.getDisplayValues(), c = vendorCols_(rows[0]);
  if (c.token < 0) return null;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[c.token]).trim() !== token) continue;
    const get = k => c[k] >= 0 ? String(r[c[k]] == null ? '' : r[c[k]]).trim() : '';
    const time = k => c[k] >= 0 ? timeText_(shown[i][c[k]]) : '';
    const people = vendorNames_(get('names'));
    if (!people.length) return null;
    const look = get('look').toLowerCase();
    return {
      row: i + 1, cols: c,
      vendor: {
        company: get('company'), people: people, look: LOOKS.indexOf(look) >= 0 ? look : 'garden', tone: get('tone').toLowerCase(),
        tag: get('tag'), arrive: time('arrive'), until: time('until'), ask: get('ask'), place: get('place'),
        address: get('address'), map: get('map'), plan: get('plan'), callNote: get('call'), message: get('message'), bye: get('bye'),
        // blank asks, so only a row marked N skips the lunch question
        askLunch: !/^n/i.test(get('askLunch')),
      },
      lunch: vendorLunch_(r, c, people),
    };
  }
  return null;
}

/** Their lunch answers so far, or null before they've answered. */
function vendorLunch_(r, c, people) {
  const list = people.map((name, k) => {
    const col = c.lunch[k] || { lunch: -1, food: -1 };
    const said = col.lunch >= 0 ? String(r[col.lunch]).trim().toLowerCase() : '';
    return { name: name, lunch: /^y/.test(said) ? 'yes' : /^n/.test(said) ? 'no' : '', diet: col.food >= 0 ? String(r[col.food] == null ? '' : r[col.food]).trim() : '' };
  });
  if (list.every(p => !p.lunch)) return null;
  return { people: list, updated: c.replied >= 0 && r[c.replied] instanceof Date ? r[c.replied].toISOString() : '' };
}

/** Vendor page load: the invite and any lunch answer. */
function vendorGet_(token) {
  const f = findVendor_(token);
  return f ? { ok: true, vendor: f.vendor, lunch: f.lunch } : { ok: false, error: 'not_found' };
}

/** Saves a vendor's lunch answer on their Vendors row, then emails you if it changed. */
function saveVendorLunch_(body) {
  const token = String(body.t || '').trim();
  const sent = Array.isArray(body.people) ? body.people : [];
  const ss = SpreadsheetApp.getActive();
  let who = '', changes = [];
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const f = findVendor_(token);
    if (!f) return json_({ ok: false, error: 'not_found' });
    const c = f.cols, names = f.vendor.people;
    if (sent.length !== names.length || names.some((n, k) => !c.lunch[k] || c.lunch[k].lunch < 0)) return json_({ ok: false, error: 'invalid' });
    const now = names.map((name, k) => {
      const p = sent[k] || {};
      const lunch = p.lunch === 'yes' || p.lunch === 'no' ? p.lunch : '';
      const keep = lunch === 'yes' && c.lunch[k].food >= 0;
      return { name: name, lunch: lunch, diet: keep ? String(p.diet || '').trim().slice(0, 300) : '' };
    });
    if (now.some(p => !p.lunch)) return json_({ ok: false, error: 'invalid' });
    const sh = ss.getSheetByName(VENDORS);
    who = names.join(' & ') + (f.vendor.company ? ' (' + f.vendor.company + ')' : '');
    now.forEach((p, k) => {
      const was = (f.lunch && f.lunch.people[k]) || { lunch: '', diet: '' };
      if (was.lunch === p.lunch && was.diet === p.diet) return;
      changes.push(p.name + ': ' + (p.lunch === 'yes' ? 'lunch, please' + (p.diet ? ' (' + p.diet + ')' : '') : 'no lunch'));
      sh.getRange(f.row, c.lunch[k].lunch + 1).setValue(p.lunch === 'yes' ? 'Yes' : 'No');
      if (c.lunch[k].food >= 0) sh.getRange(f.row, c.lunch[k].food + 1).setValue(cell_(p.diet));
    });
    if (changes.length && c.replied >= 0) sh.getRange(f.row, c.replied + 1).setValue(new Date());
    const hs = ss.getSheetByName(HISTORY);
    if (changes.length && hs) hs.appendRow([new Date(), token, cell_(who), cell_('Vendor lunch: ' + changes.join('; '))]);
  } finally {
    lock.releaseLock();
  }
  // the answer is saved now, so the email can't make it look failed
  if (changes.length) notify_(token, who, 'Vendor lunch: ' + who, () => changes.join('\n') + '\n\nSheet: ' + ss.getUrl());
  const after = findVendor_(token);
  return json_({ ok: true, lunch: after ? after.lunch : null });
}
