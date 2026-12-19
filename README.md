# Ilhan Dieji · ایلحان دیه جی

Bilingual portfolio of a full-stack TypeScript developer. Built with HTML, CSS, ES modules and a small WebGL renderer. No client framework, bundler, server or third-party runtime.

| English | فارسی |
| --- | --- |
| [Home](https://ilhandieji.github.io/) | [خانه](https://ilhandieji.github.io/fa/) |
| [Projects](https://ilhandieji.github.io/projects/) | [پروژه‌ها](https://ilhandieji.github.io/fa/projects/) |
| [Pip-Boy](https://ilhandieji.github.io/pipboy/) | [پیپ‌بوی](https://ilhandieji.github.io/fa/pipboy/) |

Press Ctrl/⌘ K to search projects, switch languages or copy contact details. Type `fallout` and press Enter to enter the alternate interface. In Pip-Boy use Q/E to change tabs, A/D for sections, T for the terminal, R for the radio and Esc to close overlays.

## Local development

Use Node 24, npm and Python 3. Run from the repository root.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run preview
```

Open [localhost](http://127.0.0.1:8247/). The build uses the checked-in snapshot. Run `npm run refresh` before building to update it from the public GitHub API. Never put a token in the frontend.

With preview running, use `npm run test:browser` in a second terminal. The test uses an installed Chrome binary at `/usr/bin/google-chrome` or `CHROME_PATH` and mocks external network requests.

Edit `content/`, `templates/` and `assets/`. The build regenerates the HTML snapshots at the repository root and the versioned static publication artifact in `dist/`. The GitHub Actions workflow publishes only the artifact.

[Maintenance guide](docs/MAINTENANCE.md) · [Future Lab](docs/LAB-PLAN.md) · [Credits](CREDITS.md)
