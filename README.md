# Kah Ming & Jed's wedding invitation

One page with a unique link per invite. Replies go to a private Google Sheet, and you get an email for every new or changed reply.

## Files

- `site/` is what gets published. `site/index.html` is the invitation page, and `site/assets/` holds its images.
- `apps-script/Code.gs` is the backend. It runs inside the Google Sheet. `apps-script/guests-template.csv` shows the guest list columns.
- `archive/designs/` has the three early design drafts. They aren't published.
- `private/` holds the real guest lists. Git ignores it, so it never goes online.
- `photos/` holds our own photos and `photos/captions.md`. Git ignores it too. The original iPhone files are in `photos/originals/` and the live photo clips are in `photos/live/`.

The local preview pages `site/phone.html` and `site/music-options.html` are also ignored.

## Set it up

1. Make a new Google Sheet. Go to Extensions > Apps Script and paste in `Code.gs`.
2. Reload the sheet. Run Invites > Set up sheets.
3. Fill in the Guests tab. Use one row per link with one to three guests. Gender is F or M. Solemnisation is Y or N. The real list is in `private/guests-final.csv`.
4. Publish `site/` to a static host such as Netlify or GitHub Pages. Put its address in `SITE_URL` in `Code.gs`.
5. Run Invites > Make links for new guests. Each row gets a token and a link.
6. In Apps Script, go to Deploy > New deployment > Web app. Set Execute as: Me and Who has access: Anyone. Copy the web app URL.
7. Paste that URL into `API_URL` at the top of the script in `index.html` and publish again.

Run Make links again whenever you add guests. Old links keep working.

You get an email for every new or changed reply and every note. To send them to someone else too, run Invites > Set who gets emails and type their address. It is saved in the script's own settings, not in `Code.gs`, so it stays out of this public repo.

When you deploy, Google asks you to allow Drive access. That lets the script save guest photos to a folder called "kah ming & jed: photos from guests" in your Drive. Only you can see it.

## Notes and photos

Guests can write you a note and add photos of you both on the "Leave us a note" page.

- Notes go to the Notes tab in the Sheet, and you get an email for each one.
- Photos are shrunk to a sensible size in the guest's browser, then saved to the Drive folder above.

## Your photos

The "A little of us" page shows a carousel of nine photos, each with its caption under it. The files are `site/assets/us-p14.jpg` and so on, where the number matches the photo's number in `photos/captions.md`. The order and captions are in the `slides` part of `index.html`. Landscape photos have the `whole` class, so phones show them uncropped. The last page flips between `us-p23a.jpg` and `us-p23b.jpg` every 3 seconds. Photos with a known date show it under the caption, set by `data-date` on each slide.

To swap a photo, use a new file name, so browsers don't show the old one from their cache.

Pick new photos from `photos/`. Keep the full-size originals there, not in `site/`, since everything in `site/` is public.

## Music

The invite plays Jesu, Joy of Man's Desiring on a harp, made in the browser. It tries to start as soon as the invite opens. Most phones block sound until the guest taps something, so it then starts on their first tap. A small music button lets them pause it. To use a recording, put it in `site/assets/` and set `MUSIC` in `index.html` to its path.

## Chinese version

Family invites can switch between English and Chinese with the EN | 中文 button at the top left. Friends don't see it.

- Set "Chinese option" to Y on a row to show the button.
- Set "Start in Chinese" to Y as well if that invite should open in Chinese.
- Write a name as "Mum / 老妈" to show "Mum" in English and "老妈" in Chinese. Without the slash, the name stays the same in both.
- On a one-person invite, a third part shows above the name on the envelope in Chinese. "Auntie / 阿姨 / 陪我妈妈和我从小长大的" reads "给陪我妈妈和我从小长大的" over "阿姨".

Dish names stay in English in the Responses tab, so the restaurant counts don't change.

Write "Jed" or "Kah Ming" in the Family column on family rows, so both families stay separate in one list. Their solemnisation page says you want your family there with you, in place of the line for friends. Leave it blank for friends. Rows with the Chinese option count as family anyway.

## What guests see

- Their names on the envelope and the cover
- Ladies' or gents' dress code, or both for a mixed invite
- The solemnisation section and a 10.30am countdown, only for solemnisation guests
- One RSVP block per person with a menu choice for each course

Replies can change until 06 January 2027, 11.59pm Singapore time. After that the form closes and asks guests to message you.

## Privacy

- Guest names live only in the sheet. The page asks for one invite at a time using its token.
- Tokens are random, so links can't be guessed.
- The page and `robots.txt` ask search engines not to index the site.

## Still to do

- Add the itinerary to `ITINERARY` in `index.html`.
