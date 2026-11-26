# DCS Shield: CTFd theme for Data Cyber Shield

A CTFd theme in Data Cyber Shield branding. It combines a neon brand look with a SOC-console challenge board.

- **Neon look:** brand-blue gradient page headers with a grid, a glass navbar with a neon underline, and glowing cards, buttons and charts in dark mode. Light mode is clean on the brand `#F3F3F3`.
- **Challenge board, List view (default):** challenges are grouped by category (`// Linux 0/4`). Each row has an ID, name, level, points, solve count and status, and solved rows fade back.
- **Cards view:** players can switch with the list/grid button next to the search box, and their browser remembers the choice.
- **Levels:** Easy / Medium / Hard / Insane, shown as a coloured stripe and chip. Set from points by default, or by tagging a challenge `easy`, `medium`, `hard` or `insane`.
- **Search and "Hide solved"** on the board, plus solved/points totals.
- **Console intro after login:** a short "initializing secure console" animation plays once after each login or registration. Players can click or press any key to skip it, and you can switch it off in Theme Settings.
- **Fonts:** Space Grotesk (headings), IBM Plex Sans / Plex Mono (text and data), and **Noto Sans Lao Looped** for Lao. The Lao font only covers Lao characters, so it's used (and downloaded) only when Lao text appears; everything else stays in the theme fonts. All fonts are bundled, so the theme works on offline CTF networks.
- **Particle headers:** an animated node network (particles.js) behind every page header and the home hero, in brand colours. It reacts to the mouse, re-colours on dark/light toggle, and stays still for visitors with reduced motion. The admin panel has it too.
- **Hologram logo:** the DCS shield spins as a hologram above the home-page title (`index-page.html`). It stays in brand blue, with glow, scanlines, a light sweep and depth layers.
- **Dark and light modes**, using the sun/moon toggle. By default it follows the visitor's OS setting.
- **Standby screen:** before the event starts, players see a status panel with a live countdown to the start time (in their local time) instead of a bare "403 Forbidden". The page reloads by itself when the event opens.
- **Navbar underline** unfolds from the centre on hover and stays open on the current page. The admin panel has the same effect.
- **Admin Panel branding** (plugin): same fonts, navbar, blue page headers, buttons, tables and forms. The admin panel stays in light mode only, because CTFd's admin theme is built for light mode.

It's built on CTFd's official `core` theme (Bootstrap 5.3 + Alpine.js) and tested on **CTFd 3.8.x**.

---

## 1. Install

This package has two parts, laid out like the CTFd source tree:

```
themes/dcs-shield/          → the front-end theme (players' pages)
plugins/dcs_admin_theme/    → DCS branding for the Admin Panel (optional, recommended)
```

CTFd's Admin Panel always uses its own built-in theme and ignores the front-end theme, so its branding has to come from a small plugin. The plugin only adds a stylesheet, a script and fonts, and doesn't touch the database.

### A. You run the CTFd repo's own `docker-compose.yml` (repo mounted at `/opt/CTFd`)
```bash
cp -r themes/dcs-shield        /path/to/CTFd/CTFd/themes/
cp -r plugins/dcs_admin_theme  /path/to/CTFd/CTFd/plugins/
docker compose restart ctfd
```

### B. You run the `ctfd/ctfd` image without the repo mounted
Mount just these two folders (don't mount over the whole `themes/` or `plugins/` folder):
```yaml
services:
  ctfd:
    image: ctfd/ctfd:3.8.0
    volumes:
      - ./themes/dcs-shield:/opt/CTFd/CTFd/themes/dcs-shield:ro
      - ./plugins/dcs_admin_theme:/opt/CTFd/CTFd/plugins/dcs_admin_theme:ro
```
Then run `docker compose up -d`.

### Activate
**Admin Panel → Config → Theme → Theme: `dcs-shield` → Update.** The admin plugin is active as soon as CTFd restarts.

> **Don't use CTFd's "Theme Color" picker with this theme.** It writes a `<style id="theme-color">` snippet into **Theme Header** that forces one flat colour on the navbar and page headers. The theme ignores that snippet, so the picker has no effect. If you used it before, you can delete the snippet from Theme Header to keep things tidy.

> **Browser cache:** the theme's own scripts and the admin plugin's files carry a version tag (`?v=1.3.2`), so browsers pick up new files after an update. If a page still looks wrong straight after updating, press Ctrl+F5 once.

> **When you *update* the theme with a rebuilt version, flush CTFd's cache.** CTFd caches each theme's asset manifest. If you skip the flush, pages can load unstyled or return 404s for the new CSS/JS files. A first install doesn't need this.
> - Docker (Redis): `docker compose exec cache redis-cli FLUSHALL`, then `docker compose restart ctfd`
> - No Redis: delete `CTFd/.data/filesystem_cache/` and restart CTFd
>
> Don't use **Admin → Config → Reset**, which deletes CTF data.

---

## 2. Settings (no code needed)

**Admin Panel → Config → Theme → Theme Settings:**

| Setting | What it does | Default |
|---|---|---|
| Logo URL (light mode) | Blue DCS logo in the navbar | CTF logo from Config, else the CTF name |
| Logo URL (dark mode) | White DCS logo shown in dark mode | — |
| Page header tag | Small label above every page title | `DATA CYBER SHIELD // CTF` |
| Footer organisation | Company name in the footer | `Data Cyber Shield Co., Ltd.` |
| Footer slogan | Text after the company name | `Your Security, Our Priority` |
| "Powered by CTFd" in the footer | Show or hide the CTFd credit (the admin plugin hides it in the admin footer) | Hidden |
| Console intro after login | Turn the login animation on or off | On |
| Header particles | Turn the particle network on page headers on or off | On |
| Level bands | Highest points for Easy, Medium, Hard (anything above = Insane) | `100,250,400` |

To set a challenge's level by hand, add the tag `easy`, `medium`, `hard` or `insane` to it in the admin panel. The tag overrides the points-based level and is hidden from the card's tag list.

**Logos:** upload both files in **Admin → Pages → Files**. Copy each file URL (looks like `/files/abc123/dcs-logo.png`) into the two logo fields. Set **Config → Theme → Small Icon** to the DCS shield for the browser-tab icon.

---

## 3. Home page

`index-page.html` holds a home page with the spinning hologram shield, "Welcome To Our Training Platform", an intro in English and Lao, two buttons, and an *Event details* panel (start/end, format, flag format, support contact, rules).

The hologram uses the symbol bundled with the theme (`/themes/dcs-shield/static/img/dcs-symbol.png`). To show another image, change the `src` on its `<img>` tags and the `--dcs-holo-src` URL to the same file.

**Admin Panel → Pages → `index` → HTML editor → paste → replace the `[bracketed]` values → Save.**

---

## 4. Customising / rebuilding (developers)

```
assets/scss/includes/dcs/_brand.scss   ← all DCS styling; colour tokens at the top (light + dark)
assets/scss/main.scss                  ← Bootstrap variables
templates/challenges.html              ← the board (list + cards views)
assets/js/challenges.js                ← level / filter / view helpers (ChallengeBoard)
assets/dcs/dcs.js                      ← navbar highlight, post-login console intro, standby countdown
assets/dcs/dcs-particles.js            ← particle headers (shared with the admin plugin)
assets/dcs/vendor/particles.min.js     ← particles.js 2.0.0 (MIT, licence alongside)
```

To rebuild after editing (Node 18+):
```bash
cd dcs-shield
yarn install
yarn build      # outputs to static/
```
Then flush the cache (see above).

For small tweaks without a rebuild, paste CSS into **Admin → Config → Theme → Theme Header**:
```html
<style>
  [data-bs-theme="dark"] { --lvl-insane: #ff5a5a; --dcs-cyan: #00e5ff; }
</style>
```

---

Based on the CTFd core theme © CTFd LLC (Apache 2.0, see LICENSE). DCS branding © Data Cyber Shield Co., Ltd.
