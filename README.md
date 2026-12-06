# Kah Ming & Jed's wedding invite

This is the invite for our lunch on 06 March 2027 at Altro Zafferano. Every invite has its own link. Replies go to a private Google Sheet, and you get an email for each one.

The site is at https://jedlwk.github.io/kahming-jed/. Every push to `main` publishes the `site/` folder again.

## What's where

`site/index.html` is the whole invite, and `site/assets/` holds its pictures. `apps-script/Code.gs` runs inside the Google Sheet and saves the replies. `archive/designs/` has the early drafts.

The real guest list is in `private/` and our own photos are in `photos/`. Git ignores both folders, so they never go online.

## Setting it up

1. Make a Google Sheet. Go to Extensions > Apps Script and paste in `Code.gs`.
2. Reload the Sheet and run Invites > Set up sheets.
3. Fill in the Guests tab, one row per link with up to three guests. Gender is F or M, and Solemnisation is Y or N. `apps-script/guests-template.csv` shows the columns.
4. Put the site address in `SITE_URL` in `Code.gs`. Then run Invites > Make links for new guests.
5. In Apps Script, go to Deploy > New deployment > Web app. Set Execute as: Me and Who has access: Anyone.
6. Paste the web app URL into `API_URL` in `index.html` and push.

Google asks for Drive access when you deploy. That lets guests' photos go to a Drive folder called "kah ming & jed: photos from guests". Only you can see it.

To add guests later, add rows and run Make links again. Old links keep working.

## Emails

Replies land in the Responses tab and notes in the Notes tab. Each one also sends you an email. To send them to someone else too, run Invites > Set who gets emails. The address is saved in the script's settings, not in this public repo.

## Chinese

Family invites can switch between English and 中文. Set "Chinese option" to Y to show the switch, and "Start in Chinese" to Y if the invite should open in Chinese.

Write a name as "Mum / 老妈" to show "Mum" in English and "老妈" in Chinese. On a one-person invite, a third part shows above the name on the envelope. "Auntie / 阿姨 / 陪我妈妈和我从小长大的" reads "给陪我妈妈和我从小长大的" over "阿姨".

Put "Jed" or "Kah Ming" in the Family column on family rows. Their solemnisation page then says you want your family there. Dish names stay in English in the Responses tab, so the restaurant counts stay simple.

## Photos and music

The "A little of us" page has nine photos. The files are `site/assets/us-p14.jpg` and so on, and the captions are in `index.html`. Use a new file name when you swap a photo, or phones may keep showing the old one. Keep the full-size originals in `photos/`, since everything in `site/` is public.

The music is Jesu, Joy of Man's Desiring on harp, played by the browser. Most phones only allow sound after a tap, so it often starts on the guest's first tap. To use a recording, put it in `site/assets/` and set `MUSIC` in `index.html` to its path.

## Phones

Each page fits on one phone screen, down to an iPhone SE with Safari's bars showing. On the smallest phones, the map makes way for an Open in Google Maps button.

## Good to know

Replies can change until 06 January 2027, 11.59pm Singapore time. After that the form closes and asks guests to message you.

Links use random tokens, so nobody can guess one. The page asks search engines not to list it.

Still to do: add the day's timings to `ITINERARY` in `index.html`.
