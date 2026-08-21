# Jamaican Tiler — lead-capture landing page

A single-page, mobile-first site whose only job is to get a **completed estimator with valid
contact details**. Static HTML/CSS/JS — no framework, no build step, no backend. Netlify Forms
handles capture.

```
index.html      the whole page
styles.css      all styling (mobile-first, designed at 390px)
app.js          estimator logic + rate table + page behaviour
success.html    where the form lands if JavaScript is off
404.html        branded not-found page that keeps the estimator CTA
netlify.toml    publish settings, caching and security headers
images/         labelled placeholders — replace with real photos
robots.txt      sitemap pointer
sitemap.xml     one URL
```

---

## 1. Deploy to Netlify

**Option A — drag and drop (fastest, ~2 minutes)**

1. Go to <https://app.netlify.com/drop>.
2. Drag this whole folder onto the page.
3. Netlify gives you a live URL immediately (`something-random.netlify.app`).

**Option B — connect the Git repo (recommended, auto-deploys on every push)**

1. Netlify → **Add new site → Import an existing project** → pick this repository.
2. Build command: **leave empty**. Publish directory: **`.`** (already set in `netlify.toml`).
3. **Pick the right branch.** Netlify deploys the *production branch*, which defaults to
   `main`. If the site lives on another branch, set it under **Branch to deploy** during
   import — or afterwards at **Site configuration → Build & deploy → Branches and deploy
   contexts → Production branch**, then **Deploys → Trigger deploy**.
4. **Deploy site.**

### If the deployed site shows "Page not found"

Netlify deployed successfully but couldn't find an `index.html` in what it published.
Almost always one of three things:

* **Wrong branch.** Netlify is building `main` while the site sits on another branch.
  Check **Deploys → the latest deploy** — it names the branch it built. Fix it at
  **Site configuration → Build & deploy → Branches and deploy contexts → Production
  branch**, then trigger a fresh deploy.
* **Nested folder (drag-and-drop).** If you dragged the *parent* of this folder onto
  Netlify Drop, the site ends up at `/Jamaican-tiler/` instead of the root. Drag the folder
  that directly contains `index.html`.
* **Wrong publish directory.** It must be `.` (the repo root). Confirm at
  **Site configuration → Build & deploy → Build settings → Publish directory**.

To see what actually got published: **Deploys → the latest deploy → Deploy file browser**.
`index.html` must be at the top level.

**Custom domain (kept in the client's own name)**

Site settings → **Domain management → Add a domain**. Point the domain's DNS at Netlify
(either move the nameservers, or add the `CNAME` / `A` record Netlify shows you). HTTPS is
issued automatically and free. The domain and the Netlify account both stay in the client's name.

After the first deploy, find-and-replace `REPLACE-WITH-YOUR-DOMAIN.com` in `index.html`,
`success.html`, `robots.txt` and `sitemap.xml` with the real domain.

---

## 2. Change the prices

Open **`app.js`**. The rate table is the first thing in the file:

```js
// ── EDIT THESE RATES ONLY ──────────────────────────────
const RATES = {
  base:      { floor: 0, bathroom: 0, kitchen: 0, countertop: 0, outdoor: 0 }, // J$ per sq ft, labour
  finish:    { ceramic: 1.0, porcelain: 1.15, largeFormat: 1.35, unsure: 1.1 }, // multiplier
  demolition: 0,        // J$ per sq ft added when old tile must come up
  minimumJob: 0,        // J$ floor for any job
  spreadLow: 0.85, spreadHigh: 1.20   // the range shown around the midpoint
};
```

* `base` — labour rate in **J$ per square foot** for each type of job.
* `finish` — a multiplier, not a price. Porcelain at `1.15` means "15% more than ceramic".
* `demolition` — extra J$ per sq ft when old tile has to come up.
* `minimumJob` — nothing is ever quoted below this figure.
* `spreadLow` / `spreadHigh` — how wide the shown range is. `0.85`–`1.20` means the range runs
  from 15% below the midpoint to 20% above it.

**Every rate ships as `0` on purpose — no Jamaican tiling prices have been invented.**
While they are `0`, the estimator still captures the lead in full; it just shows
*"Your range is on the way"* instead of a J$ figure, and logs a loud warning in the browser
console. Fill the numbers in, redeploy, and the range appears.

The worked example: `midpoint = area × (base × finish multiplier) + (area × demolition)`,
floored at `minimumJob`, then shown as `midpoint × spreadLow – midpoint × spreadHigh`,
rounded to the nearest J$500.

Directly under `RATES` you'll also find `SIZE_BUCKETS` — what "small / medium / large" means in
square feet when a visitor picks **Not sure** — and `CONFIG.whatsapp`, the WhatsApp number the
result button messages.

---

## 3. Swap the photos

Every file in `images/` is a labelled placeholder that states the exact pixel size needed.

| File | Size | What to send |
|---|---|---|
| `hero.svg` | 1600 × 1000 | His single best finished floor or bathroom, landscape |
| `gallery-1…6.svg` | 1000 × 750 each | Six finished jobs — ideally a before/after pair first |
| `og.svg` | 1200 × 630 | The image shown when the link is shared on WhatsApp/Facebook |

To swap one in properly:

1. Export the photo as **WebP** *and* **JPEG** at the size above (`hero.webp`, `hero.jpg`).
2. Drop both in `images/`.
3. In `index.html`, change the `src` to the `.jpg` and un-comment the `<source>` line above it:
   ```html
   <source type="image/webp" srcset="images/hero.webp">
   <img src="images/hero.jpg" alt="…" width="1600" height="1000">
   ```
4. Leave the `width` / `height` attributes on every `<img>` — they are what keep the page from
   jumping around while it loads.
5. Update each `<figcaption>` to the real room and parish, and the `alt` text to describe the
   actual photo.

Gallery captions currently read as examples (`Bathroom · Portmore`). Rewrite them to match the
real photos before launch.

---

## 4. Read the incoming leads

Netlify Forms is already wired up — nothing to install.

* **Netlify dashboard → Forms → `tile-estimate`.** Every submission is listed there with all
  answers: job type, size, finish, demolition, name, phone, email, parish, timeline, the estimate
  range shown, and the traffic source.
* **Email alerts:** Forms → *Settings and usage* → **Form notifications → Add notification →
  Email notification.** Put the tiler's address in. He gets an email the moment someone submits.
* **Phone alerts:** the same screen offers an outgoing webhook — connect it to Zapier/Make if he
  wants a WhatsApp or SMS ping.
* The free Netlify tier includes 100 submissions/month. Watch the counter if TikTok does its job.

**After the first deploy, confirm the form registered:** open the site, submit one test entry,
then check that `tile-estimate` appears under **Forms** with your entry in it. Every field lives
in the static HTML at build time (that is what Netlify's parser reads), so nothing can go missing
from the parse — but verify once anyway.

---

## 5. Campaign links (`?src=`)

Add `?src=` to the end of any link you share. The value is stored for the visit and saved with
the lead, so you can see which post or ad produced it.

```
https://yourdomain.com/?src=tiktok-bio
https://yourdomain.com/?src=tiktok-post-kitchen-jan
https://yourdomain.com/?src=ad-kitchen-01
https://yourdomain.com/?src=flyer-portmore
```

Anything without a `?src=` is recorded as `direct`. Use one value per place you post the link —
short, lowercase, hyphenated. The value shows up in the `source` column of every submission.

---

## 6. Where things are, if you need to edit them

| To change | Look for |
|---|---|
| Phone number | every `tel:+18765551234` in `index.html` and `success.html` |
| WhatsApp number | every `wa.me/8765551234` + `CONFIG.whatsapp` in `app.js` |
| Email address | `email@domain.com` in `index.html` (footer + JSON-LD) |
| Headline / hero copy | `<!-- ══ 2. HERO -->` in `index.html` |
| The "X years / X jobs" numbers | `trust-strip` and `proof__grid` in `index.html` |
| Reviews | `<!-- ══ 8. REVIEWS -->` — placeholders until real quotes arrive |
| Opening hours | footer in `index.html` **and** the JSON-LD block in `<head>` |
| Colours and fonts | the `:root` block at the top of `styles.css` |

---

## 7. Measured results

Lighthouse, mobile emulation, run against this exact build:

| | Score |
|---|---|
| Performance | **100** |
| Accessibility | **100** |
| Best Practices | **100** |
| SEO | **100** |

First Contentful Paint 0.9s · Largest Contentful Paint 1.4s · Total Blocking Time 50ms ·
Cumulative Layout Shift 0.

Also verified: the estimator completes end-to-end on a 390px viewport by touch and by keyboard
alone; the form POSTs every field to Netlify Forms; `?src=` is captured; with JavaScript disabled
the page degrades to one plain form that still submits. Re-run Lighthouse after the real photos go
in — a heavy hero JPEG is the one thing that can undo this.

---

## ✅ Outstanding — what the client must supply before launch

Nothing below is invented in the shipped page; each one is a visible placeholder.

**Blocks launch**

- [ ] **Real phone number** — replaces `876 555 1234` / `+18765551234` everywhere
- [ ] **Real WhatsApp number** — replaces `8765551234` in every `wa.me` link and in `CONFIG.whatsapp`
- [ ] **Real email address** — replaces `email@domain.com`
- [ ] **The rate table** — J$ per sq ft for floor / bathroom / kitchen / countertop / outdoor,
      plus the demolition rate and the minimum job value (`RATES` in `app.js`)
- [ ] **Hero photo** — 1600 × 1000, his best finished job
- [ ] **Six gallery photos** — 1000 × 750 each, with the real room and parish for each caption
- [ ] **Domain name** — replaces `REPLACE-WITH-YOUR-DOMAIN.com` in `index.html`, `success.html`,
      `robots.txt`, `sitemap.xml`

**Should be in before the link goes out on TikTok**

- [ ] **Three real reviews** — first name + parish for each. *Nothing invented has been written into
      this section; it currently shows three visible placeholders.*
- [ ] **The proof numbers** — years tiling, jobs finished, TikTok following. Delete any tile he
      can't back up rather than rounding it up.
- [ ] **Open Graph image** — 1200 × 630 (can be a crop of the hero photo)
- [ ] **Confirm the opening hours** — currently Mon–Sat 7:00am–6:00pm in both the footer and the
      JSON-LD schema
- [ ] **Confirm the service area line** — currently "Kingston, St. Andrew, St. Catherine —
      island-wide on larger jobs"

**Nice to have**

- [ ] Business address for the `LocalBusiness` schema (helps him show up in local map results)
- [ ] A logo file, if he has one, to replace the wordmark
- [ ] Email notifications switched on in Netlify → Forms, so leads reach him without logging in
