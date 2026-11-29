# Son of a Savage — public waitlist

Static copy of the INFERNO waitlist page, with the copy fixes and a country field, ready to host somewhere that does not sit behind a Higgsfield login.

This folder is **not published**. There is no public URL yet. GitHub is not connected, and this copy must not be listed on the Higgsfield community feed.

## Open the site

1. From this folder, run:

   ```bash
   python3 serve.py
   ```

2. Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/) — the file to serve is `index.html`.

You can also open `index.html` directly in a browser to look at the page. The form will not save sign-ups that way (`file://` has no backend). Use `serve.py` to collect emails.

## Form status — not live on the public web

The form is complete on the front end:

| Field | Required | Notes |
| --- | --- | --- |
| Email | yes | valid email, stored lowercase |
| Country | yes | United States, United Arab Emirates, or Other |
| Country name | no | short text, only when Country is Other |
| source | hidden | defaults to `list`, or `?src=` / `?source=` |
| model | hidden | always `inferno` |
| company | honeypot | if filled, the page shows success and nothing is stored |

`POST /api/waitlist` accepts JSON:

```json
{
  "email": "you@domain.com",
  "country": "United States",
  "country_other": "",
  "source": "list",
  "model": "inferno",
  "created_at": "2026-11-29T10:00:00.000Z"
}
```

Until a public host is wired, `serve.py` appends each sign-up to:

- `data/submissions.csv`
- `data/submissions.jsonl`

That store only exists on the machine running the server. It is a stand-in, not a production list.

**This backend is not live for Instagram traffic.** Do not put a link in the Instagram bio until the page is on a public URL *and* `/api/waitlist` is saving rows there.

### To go public (no new paid account)

GitHub Pages can host the HTML, CSS, JS, and assets, but it cannot store form submissions. After GitHub is connected, the usual path is:

1. Upload this folder (or push it to a repo) and turn on GitHub Pages **or** Cloudflare Pages (free).
2. If you only use GitHub Pages, the form will tell visitors the list is not connected. Pair it with a function host.
3. For a free function + database, deploy the same folder to [Cloudflare Pages](https://pages.cloudflare.com/) and bind a free D1 database as `DB`. The handler is already at `functions/api/waitlist.js` (same code in `api/waitlist.js`). Create this table once:

   ```sql
   CREATE TABLE IF NOT EXISTS waitlist (
     email TEXT PRIMARY KEY,
     country TEXT NOT NULL,
     country_other TEXT,
     source TEXT,
     model TEXT,
     created_at TEXT
   );
   ```

Do not use the Scirocco Labs Shopify store. Do not post sign-ups back to the Higgsfield D1 database. Do not list the site on the Higgsfield feed.

## What was changed in the copy

All uniqueness, first-run size, and launch-pricing claims were removed. The page no longer alludes to other watch designs. See `index.html` for the live wording.

## Assets

Product photos, the film (desktop + 9:16), posters, claw mark, favicon, Open Graph image, and cover image are under `assets/`, copied from the original site.
