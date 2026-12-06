# Kah Ming & Jed's wedding invite

A wedding invite and RSVP site to copy for your own wedding. Each guest gets a personal link. They open an envelope, choose their lunch and can leave a note with photos. Replies land in a private Google Sheet, so there is no server to look after.

## Make it yours

1. Fork this repo. In Settings > Pages, set the source to GitHub Actions. Every push to `main` then publishes `site/`.
2. Search `site/index.html` and `apps-script/Code.gs` for "kah ming" and "kahming". Put in your names and site address.
3. Set your date, venue and menu in `CONFIG` and `COURSES` in `index.html`.
4. Swap in your own photos in `site/assets/`.

To preview with sample guests, empty `API_URL` and open `index.html#demo-pair`.

## The Sheet

1. Make a Google Sheet. Open Extensions > Apps Script and paste in `Code.gs`.
2. Set `SITE_URL` and `DEADLINE` at the top.
3. Reload the Sheet and run Invites > Set up sheets.
4. Add guests to the Guests tab, one row per invite with up to three people.
5. Run Invites > Make links for new guests.
6. Deploy the script as a web app. Execute as: Me. Who has access: Anyone.
7. Paste the web app URL into `API_URL` in `index.html` and push.

You get an email for every reply. To add someone, run Invites > Set who gets emails.

## Chinese

- Set "Chinese option" to Y to show the EN | 中文 switch.
- Set "Start in Chinese" to Y to open in Chinese.
- Write a name as "Mum / 老妈" to show each language's version.

## Privacy

Your repo is public, so keep the guest list in the Sheet or in `private/`, which git ignores. Links use random tokens that nobody can guess.
