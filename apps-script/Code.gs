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

/** Adds a menu to the sheet. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Invites')
    .addItem('Set up sheets', 'setup')
    .addItem('Make links for new guests', 'makeLinks')
    .addItem('Refresh summary', 'refreshSummary')
    .addItem('Set who gets emails', 'setRecipients')
    .addToUi();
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
// Family can say whose family it is, like "Jed" or "Kah Ming", and Sent? can say DONE. Anything except blank or N counts.
const marked_ = v => { const t = String(v || '').trim(); return !!t && !/^no?$/i.test(t); };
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

/** Gives every guest row without a token a new one, and writes its link. */
function makeLinks() {
  const sh = SpreadsheetApp.getActive().getSheetByName(GUESTS);
  const rows = sh.getDataRange().getValues();
  const c = guestCols_(rows[0]);
  const used = new Set(rows.slice(1).map(r => String(r[c.token])).filter(Boolean));
  for (let i = 1; i < rows.length; i++) {
    const guests = guestsIn_(rows[i], c);
    if (!guests.length) continue;
    let t = rows[i][c.token];
    if (!t) {
      t = makeToken_(guests, used);
      sh.getRange(i + 1, c.token + 1).setValue(t);
    }
    if (c.link >= 0) sh.getRange(i + 1, c.link + 1).setValue(SITE_URL + '/#' + t);
  }
}

function findInvite_(token) {
  if (!token) return null;
  const rows = SpreadsheetApp.getActive().getSheetByName(GUESTS).getDataRange().getValues();
  const c = guestCols_(rows[0]);
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[c.token]) !== String(token)) continue;
    // only family rows get the Chinese option; some of them open in Chinese
    const zh = c.zh >= 0 && yes_(r[c.zh]);
    return {
      guests: guestsIn_(r, c),
      solem: c.solem >= 0 && yes_(r[c.solem]),
      family: zh || (c.family >= 0 && marked_(r[c.family])),
      zh: zh,
      lang: zh && c.zhFirst >= 0 && yes_(r[c.zhFirst]) ? 'zh' : 'en',
    };
  }
  return null;
}

function readRsvp_(token, invite) {
  const rows = SpreadsheetApp.getActive().getSheetByName(RESPONSES).getDataRange().getValues();
  const mine = rows.slice(1).filter(r => String(r[0]) === String(token));
  if (!mine.length) return null;
  const people = invite.guests.map(g => {
    const r = mine.find(x => x[1] === g.name);
    if (!r) return {};
    const p = { attending: r[2] === 'Yes' ? 'yes' : 'no' };
    COURSES.forEach((c, j) => { if (r[3 + j]) p[c] = r[3 + j]; });
    if (r[12]) p.food = String(r[12]);
    return p;
  });
  return { people: people, message: mine[0][7] || '', updated: mine[0][9], email: mine[0][11] || '' };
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
  const token = e.parameter.t;
  const invite = findInvite_(token);
  if (!invite) return json_({ ok: false, error: 'not_found' });
  return json_({ ok: true, invite: invite, rsvp: readRsvp_(token, invite), locked: new Date() > DEADLINE });
}

/** All form posts land here. Notes and photos have their own handlers. */
function doPost(e) {
  const body = JSON.parse(e.postData.contents);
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

/** Saves a note to the Notes tab and emails it to you. */
function saveNote_(body) {
  const invite = findInvite_(body.t);
  if (!invite) return json_({ ok: false, error: 'not_found' });
  const note = String(body.note || '').slice(0, 2000);
  const photos = Number(body.photos || 0);
  if (!note && !photos) return json_({ ok: false, error: 'invalid' });
  const who = invite.guests.map(g => g.name).join(' & ');
  const ss = SpreadsheetApp.getActive();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ss.getSheetByName(NOTES) || ss.insertSheet(NOTES);
    if (sh.getLastRow() === 0) sh.appendRow(['When', 'Token', 'From', 'Note', 'Photos']);
    sh.appendRow([new Date(), body.t, who, note, photos]);
    refreshGuests_();
  } finally {
    lock.releaseLock();
  }
  const text = (note ? '"' + note + '"\n\n' : '') + (photos ? photos + ' photo(s) added to ' + photoFolder_().getUrl() + '\n\n' : '') + 'Sheet: ' + ss.getUrl();
  MailApp.sendEmail(notifyTo_(), 'A note from ' + who, text);
  return json_({ ok: true });
}

/** RSVP submit: saves the reply, logs what changed and sends an email. */
function saveRsvp_(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    const token = body.t;
    const invite = findInvite_(token);
    if (!invite) return json_({ ok: false, error: 'not_found' });
    if (new Date() > DEADLINE) return json_({ ok: false, error: 'closed' });

    const people = (body.people || []).slice(0, invite.guests.length);
    const message = String(body.message || '').slice(0, 600);
    const email = String(body.email || '').trim().slice(0, 200);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, error: 'invalid' });
    const valid = people.length === invite.guests.length && people.every(p => p.attending === 'yes' || p.attending === 'no');
    if (!valid) return json_({ ok: false, error: 'invalid' });
    // anyone coming can tick Other Dietary Preferences and leave a food note
    people.forEach(p => { p.food = p.attending === 'yes' ? String(p.food || '').trim().slice(0, 300) : ''; });

    const before = readRsvp_(token, invite);
    const sh = SpreadsheetApp.getActive().getSheetByName(RESPONSES);
    const rows = sh.getDataRange().getValues();
    const now = new Date();
    const changes = [];
    // an older Responses tab gets the Food note header
    if (!String(rows[0][12] || '').trim()) sh.getRange(1, 13).setValue('Food note').setFontWeight('bold');

    invite.guests.forEach((g, i) => {
      const p = people[i];
      const yes = p.attending === 'yes';
      const dishes = COURSES.map(c => (yes ? String(p[c] || '') : ''));
      const row = [token, g.name, yes ? 'Yes' : 'No'].concat(dishes, [message]);
      const at = rows.findIndex((r, k) => k > 0 && String(r[0]) === String(token) && r[1] === g.name);
      if (at < 0) {
        sh.appendRow(row.concat([now, now, 0, email, p.food]));
        changes.push(g.name + ': ' + describe_(p));
      } else {
        const old = before && before.people[i];
        const changed = describe_(old || {}) !== describe_(p);
        sh.getRange(at + 1, 1, 1, 8).setValues([row]);
        sh.getRange(at + 1, 10).setValue(now);
        sh.getRange(at + 1, 12, 1, 2).setValues([[email, p.food]]);
        if (changed) {
          sh.getRange(at + 1, 11).setValue(Number(rows[at][10] || 0) + 1);
          changes.push(g.name + ': ' + describe_(old || {}) + '  >  ' + describe_(p));
        }
      }
    });
    if (before && before.message !== message) changes.push('Message: "' + message + '"');
    if (before && (before.email || '') !== email) changes.push('Email: ' + (email || 'none'));

    if (changes.length) {
      const who = invite.guests.map(g => g.name).join(' & ');
      SpreadsheetApp.getActive().getSheetByName(HISTORY).appendRow([now, token, who, changes.join('\n')]);
      const subject = (before ? 'RSVP changed: ' : 'New RSVP: ') + who;
      const text = changes.join('\n') + (email && !before ? '\nEmail: ' + email : '') + (message && !before ? '\n\nMessage: "' + message + '"' : '') + '\n\nSheet: ' + SpreadsheetApp.getActive().getUrl();
      MailApp.sendEmail(notifyTo_(), subject, text);
    }
    refreshSummary();
    return json_({ ok: true, rsvp: readRsvp_(token, invite), locked: false });
  } finally {
    lock.releaseLock();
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
  const wrote = new Set(notes.filter(x => String(x[3] || '').trim()).map(x => String(x[1])));
  const shared = new Set(notes.filter(x => Number(x[4]) > 0).map(x => String(x[1])));
  // one entry per guest on the Guests tab, with their Responses row once they reply.
  // An invite counts as sent once Sent? is marked, or once they reply or send a note.
  const invites = [], people = [];
  grows.slice(1).forEach(r => {
    const guests = guestsIn_(r, gc);
    if (!guests.length) return;
    const token = String(r[gc.token] || '').trim();
    const solem = gc.solem >= 0 && yes_(r[gc.solem]);
    const replies = repliesFor_(resp, token, guests);
    const replied = replies.some(Boolean);
    const sent = gc.sent < 0 || marked_(r[gc.sent]) || replied || wrote.has(token) || shared.has(token);
    invites.push({ token: token, sent: sent, replied: replied });
    replies.forEach(x => people.push({ solem: solem, sent: sent, r: x }));
  });
  const invited = people.filter(p => p.sent), replied = people.filter(p => p.r), coming = replied.filter(p => p.r[2] === 'Yes');
  const solem = people.filter(p => p.solem), solemInvited = solem.filter(p => p.sent);
  const solemReplied = solem.filter(p => p.r), solemComing = solemReplied.filter(p => p.r[2] === 'Yes');
  const sentInvites = invites.filter(v => v.sent);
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
  add('Days left to reply (by ' + Utilities.formatDate(DEADLINE, 'Asia/Singapore', 'dd MMM yyyy') + ')', Math.max(0, Math.ceil((DEADLINE - now) / day)));

  head('Invites');
  add('Invites on the list', invites.length);
  add('Sent', sentInvites.length, invites.length, 'on the list');
  add('Not sent yet', invites.length - sentInvites.length, invites.length, 'on the list');
  add('Replied', sentInvites.filter(v => v.replied).length, sentInvites.length, 'sent');
  add('Waiting on', sentInvites.filter(v => !v.replied).length, sentInvites.length, 'sent');

  head('Solemnisation');
  add('Guests on the list', solem.length);
  add('Invited', solemInvited.length, solem.length, 'on the list');
  add('Coming', solemComing.length, solemInvited.length, 'invited');
  add("Can't make it", solemReplied.length - solemComing.length, solemInvited.length, 'invited');
  add('Waiting on', solemInvited.length - solemReplied.length, solemInvited.length, 'invited');

  head('Lunch');
  add('Guests coming', coming.length);
  const menu = { starter: ['Burrata', 'Foie Gras'], pasta: ['Stracciatella', 'Wagyu Beef Cheek'], main: ['Cod Fish', 'Beef Striploin'], dessert: ['Tiramisu', 'Cheesecake'] };
  COURSES.forEach((c, j) => {
    const course = c[0].toUpperCase() + c.slice(1);
    menu[c].forEach(dish => add(course + ': ' + dish, coming.filter(p => p.r[3 + j] === dish).length, coming.length, 'coming'));
    add(course + ': none picked', coming.filter(p => !p.r[3 + j]).length, coming.length, 'coming');
  });
  add('Food notes', coming.filter(p => String(p.r[12] || '').trim()).length, coming.length, 'coming');

  // the note box sits below the reply, so notes and photos are out of the invites that replied
  head('Notes and photos');
  const answered = invites.filter(v => v.replied);
  add('Invites that sent a note', answered.filter(v => wrote.has(v.token)).length, answered.length, 'invites replied');
  add('Notes sent', notes.filter(x => String(x[3] || '').trim()).length);
  add('Invites that sent photos', answered.filter(v => shared.has(v.token)).length, answered.length, 'invites replied');
  add('Photos sent', notes.reduce((n, x) => n + Number(x[4] || 0), 0));
  add("Sent a note or photos but haven't replied", invites.filter(v => !v.replied && (wrote.has(v.token) || shared.has(v.token))).length);

  const sh = ss.getSheetByName(SUMMARY);
  sh.getRange(1, 1, Math.max(sh.getLastRow(), out.length + 1), Math.max(sh.getLastColumn(), 4)).clear();
  sh.getRange(1, 1, 1, 4).setValues([['Item', 'Count', '%', 'Out of']]).setFontWeight('bold');
  sh.getRange(2, 1, out.length, 4).setValues(out);
  heads.forEach(i => sh.getRange(i + 2, 1).setFontWeight('bold'));
  sh.autoResizeColumns(1, 4);
  refreshGuests_();
}

/** The Responses rows for one invite, in guest order. A guest renamed after replying still matches by position. */
function repliesFor_(resp, token, guests) {
  const mine = token ? resp.filter(x => String(x[0]) === token) : [];
  return guests.map((g, i) => mine.find(x => x[1] === g.name) || (mine.length === guests.length ? mine[i] : null));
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
  const out = rows.slice(1).map(r => {
    const token = String(r[c.token] || '').trim();
    const guests = guestsIn_(r, c);
    if (!token || !guests.length) return ['', '', ''];
    const replies = repliesFor_(resp, token, guests).filter(Boolean);
    const coming = replies.filter(x => x[2] === 'Yes').length;
    const reply = !replies.length ? '' : coming === guests.length ? 'Coming' : !coming ? 'Not coming' : coming + ' of ' + guests.length + ' coming';
    const sent = notes.filter(x => String(x[1]) === token);
    return [reply, sent.filter(x => String(x[3]).trim()).length, sent.reduce((n, x) => n + Number(x[4] || 0), 0)];
  });
  at.forEach((col, j) => sh.getRange(2, col + 1, out.length, 1).setValues(out.map(o => [o[j]])));
}
