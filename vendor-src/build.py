# Builds site/vendor.html, the vendor invite page: python3 vendor-src/build.py
# It reuses the guest invite's styles, envelope, photo carousel and page scrolling from
# site/index.html, and adds the vendor parts kept next to this script. Run it again after
# changing either. The page holds no vendor details: it reads them from the Vendors tab.
# If private/vendors/vendors.json is there, it also writes site/_vendors.html, a preview with
# those details, and private/vendors/vendors-sheet.tsv, rows to paste into the Vendors tab.
# Both stay out of git (site/_* and private/ are ignored).
import pathlib

here = pathlib.Path(__file__).resolve().parent
root = here.parent
src = (root / "site/index.html").read_text(encoding="utf-8")


def cut(start, end, keep_end=False):
    i = src.index(start)
    j = src.index(end, i)
    return src[i:j + (len(end) if keep_end else 0)]


part = lambda name: (here / name).read_text(encoding="utf-8")

guest_css = cut("<style>", "</style>")[len("<style>"):]
envelope = cut('<div id="envelope" hidden>', '<div id="bloom" aria-hidden="true"></div>', keep_end=True)
music_and_flyers = cut("/* ---------- music:", "/* ---------- photo page:")
gallery = cut("/* ---------- photo page:", "/* ---------- calendar")
pages_and_envelope = cut("/* ---------- pages: scroll down", "function showDemoBar")

import json, re
api = re.search(r'API_URL: "(https://script\.google\.com/macros/s/[^"]*/exec)"', src).group(1)
site = re.search(r"const SITE_URL = '([^']+)'", (root / "apps-script/Code.gs").read_text()).group(1)
data = root / "private/vendors/vendors.json"
vendors = json.loads(data.read_text(encoding="utf-8")) if data.exists() else None
# the same split as vendorNames_ in Code.gs
names_of = lambda s: [n.strip() for n in re.split(r"\s*&\s*|\s+and\s+", s, flags=re.I) if n.strip()][:2]


def page(draft):
    # the local preview carries the vendors' details; the public page reads them from the Sheet
    data = ""
    if draft:
        rows = {v["key"]: {**{k: v[k] for k in ("company", "look", "tone", "tag", "arrive", "until", "ask", "place", "address", "map", "plan", "callNote", "message", "bye")},
                           "people": names_of(v["names"]), "askLunch": not v.get("askLunch", "Y").upper().startswith("N")} for v in vendors}
        data = "window.DRAFT = " + json.dumps(rows, ensure_ascii=False) + ";\n"
    return f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<title>jed &amp; kah ming</title>
<meta property="og:title" content="jed &amp; kah ming">
<meta property="og:description" content="Saturday, 06 March 2027. Your invitation is inside.">
<meta property="og:image" content="{site}/assets/og.jpg?v=2">
<meta name="theme-color" content="#f7f3ec">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&family=Jost:wght@300;400;500&family=Pinyon+Script&family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Caveat:wght@500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>{guest_css}
{part("style.css")}</style>
</head>
<body data-theme="mixed" class="solem">
{envelope}
{part("pages.html")}
<script>
{data}{part("app.js").replace("__API_URL__", api)}
{part("art.js")}
{music_and_flyers}
{gallery}
{pages_and_envelope}
{part("init.js")}
</script>
</body>
</html>
"""


(root / "site/vendor.html").write_text(page(False), encoding="utf-8")
if vendors is None:
    print("wrote site/vendor.html")
    raise SystemExit
(root / "site/_vendors.html").write_text(page(True), encoding="utf-8")

# rows to paste into the Vendors tab, headers first, in the order Code.gs lists them
headers = ['Token', 'Company', 'Names', 'Look', 'Tone', 'Tag', 'Arrive', 'Until', 'Ask for time', 'Place',
           'Address', 'Map search', 'Plan', 'Call note', 'Message', 'Goodbye', 'Ask about lunch (Y/N)', 'Link',
           'Lunch 1', 'Food note 1', 'Lunch 2', 'Food note 2', 'Replied']
keys = ['token', 'company', 'names', 'look', 'tone', 'tag', 'arrive', 'until', 'ask', 'place', 'address', 'map', 'plan', 'callNote', 'message', 'bye', 'askLunch']
lines = ["\t".join(headers)]
for v in vendors:
    lines.append("\t".join([v[k] for k in keys] + [site + "/vendor.html#" + v["token"]] + [""] * 5))
(data.parent / "vendors-sheet.tsv").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("wrote site/_vendors.html (preview), site/vendor.html (public) and private/vendors/vendors-sheet.tsv")
