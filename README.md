# ilhandieji.github.io

Personal site of **Ilhan Dieji** (ایلحان دیه جی): full-stack TypeScript developer.
A green-phosphor CRT interface in plain HTML, CSS and JavaScript. No framework and no build step.

- English (default): https://ilhandieji.github.io/
- فارسی: https://ilhandieji.github.io/fa/

## Run locally
```bash
python3 -m http.server 4317
```
Then open http://localhost:4317. Use absolute paths (`/assets/...`), so serve from the repo root.

## Where to edit
| What | Where |
|---|---|
| Bio, SPECIAL, PERKS, tech stack, quests | `index.html` and `fa/index.html` (look for `EDIT:` comments) |
| Colors, fonts, sizes | `assets/css/tokens.css` |
| Radio stations | `assets/js/radio.js` + `CREDITS.md` |
| Terminal commands | `assets/js/terminal-setup.js` |
| Social links (`sameAs`) | JSON-LD in the `<head>` of both pages |

Repo lists (AID, WORKSHOPS) are refreshed daily by `.github/workflows/refresh-data.yml`
(`node scripts/refresh-data.mjs`), which also writes them into the HTML for search engines.
In the browser they are reloaded live from the GitHub API (cached 1 hour).

## Keyboard
`Q`/`E` tabs · `A`/`D` or ←/→ sections · `W`/`S` or ↑/↓ list · `T` or `` ` `` terminal · `R` radio · `Esc` close.
On phones: swipe left/right to change tabs.

## SEO checklist (things code can't do)
1. Repo **Settings → Pages**: deploy from branch `main`, folder `/`.
2. Add the site to **Google Search Console** (URL-prefix property `https://ilhandieji.github.io/`), verify with the HTML-tag method (add the meta tag to both pages), then submit `sitemap.xml`.
3. Do the same in **Bing Webmaster Tools** (it also feeds other AI assistants).
4. Put `https://ilhandieji.github.io` in your GitHub profile **Website** field.
5. Create the profile README repo `ilhandieji/ilhandieji` that links to the site.
6. Use the same name, photo and site link on LinkedIn, X, etc., and add every profile URL to `sameAs` in the JSON-LD of both pages. Consistent identity across sites is what lets Google and Gemini connect "Ilhan Dieji" to you.
