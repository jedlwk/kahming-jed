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

## Lunch choices

Each dish on the lunch menu has a small drawing. The drawings sit in `DISH_ART` next to `COURSES`, and a dish without one still shows its name. If you change the menu, change `MENU` in `Code.gs` to match. The Sheet refuses any dish that isn't on it.

## Chinese

Family invites can switch to 中文. Set "Chinese option" to Y on a row to show the switch, and "Start in Chinese" to Y to open in Chinese. A name like "Mum / 老妈" shows Mum in English and 老妈 in Chinese. When Family says Jed, the invite shows our names as 李文杰 & 郑佳敏 and puts 囍 on the seal.

## Vendor invites

Vendors get their own page, `site/vendor.html`. It has their call time and where to go, the plan for the day, a note from us, three photos of us, and asks if they'd like lunch. Each vendor gets a look that suits their work: film, makeup, garden, paint or negative (35mm film).

1. Run Invites > Set up sheets to add the Vendors tab.
2. Fill it in, one row per invite. Two people share a row, like "Sam & Alex".
3. Run Invites > Make links for new vendors.
4. Send each vendor the link in their row.

Times go in Arrive and Until, like 6.15am. If a time isn't fixed yet, leave Arrive blank and put who to ask in "Ask for time". A Place of Altro Zafferano also shows where to park. Changes show on their page straight away.

Plan is their plan for the day, one line per time, like "6-8am: Bride makeup (you)". Put each line on its own line in the cell or between | marks, and mark their part with (you). A Plan with no times is just their own line, and the page shows it among the usual times of the day. Put N in "Ask about lunch" for a vendor who won't be at lunch.

Their answer fills in Lunch, Food note and Replied on their row, and we get an email.

`python3 vendor-src/build.py` builds `vendor.html` from `vendor-src/`, using the envelope, flowers and photos from `index.html`. Run it again after changing either. If `private/vendors/vendors.json` is there, it also makes `site/_vendors.html`, a preview with the vendors' details that git ignores.

## Privacy

The repo is public, so the guest list lives in the Sheet and in `private/`, which git ignores. So do the vendors' names, addresses and our notes to them. `vendor.html` has none of them. Each link has a random token that nobody can guess.
