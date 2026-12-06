# Kah Ming & Jed's wedding invite

Our wedding invite. Every guest gets their own link, opens an envelope, picks their lunch and can leave us a note with photos. Replies go to a Google Sheet we keep private, and we get an email for each one. It all runs on GitHub Pages and Google Apps Script.

## Setting it up

The page is `site/index.html`. The date, venue and menu sit in `CONFIG` and `COURSES` near the top of its script, and the photos are in `site/assets/`. Searching for "kah ming" and "kahming" finds the rest. GitHub Pages publishes `site/` on every push to `main` (set Pages to use GitHub Actions).

With `API_URL` empty, the page runs on sample guests. Try `index.html#demo-pair`.

Then the Sheet:

1. Make a Google Sheet. Open Extensions > Apps Script and paste in `apps-script/Code.gs`.
2. Set `SITE_URL` and `DEADLINE` at the top.
3. Reload the Sheet and run Invites > Set up sheets.
4. Fill in the Guests tab, one row per invite with up to three people.
5. Run Invites > Make links for new guests.
6. Deploy the script as a web app. Execute as: Me. Who has access: Anyone.
7. Paste the web app URL into `API_URL` and push.

To send the reply emails to someone else too, run Invites > Set who gets emails.

## Chinese

Family invites can switch to 中文. Set "Chinese option" to Y on a row to show the switch, and "Start in Chinese" to Y to open in Chinese. A name like "Mum / 老妈" shows Mum in English and 老妈 in Chinese.

## Privacy

The repo is public, so the guest list lives in the Sheet and in `private/`, which git ignores. Each link has a random token that nobody can guess.
