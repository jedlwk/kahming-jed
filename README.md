# Kah Ming & Jed's wedding invite

The invite for our lunch on 06 March 2027. Each invite has its own link. Replies go to a private Google Sheet, and you get an email for each one.

It's live at https://jedlwk.github.io/kahming-jed/. Pushing to `main` publishes it.

`site/index.html` is the invite and `apps-script/Code.gs` runs in the Sheet. The guest list (`private/`) and our photos (`photos/`) stay out of git.

## Set up

1. In a new Google Sheet, open Extensions > Apps Script and paste in `Code.gs`.
2. Reload, then run Invites > Set up sheets.
3. Fill in the Guests tab, one row per link with up to three guests.
4. Put the site address in `SITE_URL`. Run Invites > Make links for new guests.
5. Deploy it as a web app. Execute as: Me. Who has access: Anyone.
6. Paste the web app URL into `API_URL` in `index.html` and push.

To add guests, add rows and run Make links again.

## Replies

Replies go to the Responses tab and notes to the Notes tab. Guests' photos go to a Drive folder only you can see. To email someone else too, run Invites > Set who gets emails.

Guests can change their reply until 06 January 2027, 11.59pm Singapore time.

## Chinese

Family invites get an EN | 中文 switch.

- Set "Chinese option" to Y to show it.
- Set "Start in Chinese" to Y to open in Chinese.
- Write "Mum / 老妈" to show each name in its own language.
- Put "Jed" or "Kah Ming" in the Family column on family rows.

## Photos

Photos are `site/assets/us-p*.jpg`, with captions in `index.html`. Give a new photo a new file name. Keep originals in `photos/`, because `site/` is public.
