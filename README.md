# PUMO Technovation · KCT Branch (IT Department)

A 3D, motion-rich website for the PUMO Technovation KCT branch BDE team. Candidates can explore IT courses, roadmaps and salary growth, and browse real placement records. Then they book a free demo class on WhatsApp.

It is a plain static site: HTML, CSS and JavaScript modules. There is no build step. Three.js, GSAP and Lenis load from public CDNs.

## Run it locally

```powershell
python -m http.server 5500
```

Then open http://localhost:5500. A local server is needed because the browser blocks JavaScript modules opened straight from a file.

## Where things live

| What | File |
|---|---|
| Courses, salaries, roadmaps, quiz, branch phone | `js/data.js` |
| IT placements, all-placements popup, salary bands, tech sphere | `js/it.js` |
| Page sections, course panel, salary columns, enquiry form | `js/main.js` |
| 3D hero core, page background, globe | `js/hero3d.js`, `js/bg3d.js`, `js/globe.js` |
| Custom icons | `js/icons.js` |
| Styles | `css/style.css`, `css/it.css` |
| Placement posters | `assets/it/`, `assets/official/`, `assets/posters/` |

### Common edits

- **Change the KCT phone or WhatsApp number:** edit `BRANCH` in `js/data.js`.
- **Add a placement:** copy a poster into `assets/it/` (IT) or `assets/official/` (other departments). Then add a row to `IT_PLACEMENTS` or `OFFICIAL` in `js/data.js`. Rows tagged with an IT course appear in the IT sections automatically.
- **Change a course:** edit its entry in `COURSES` in `js/data.js`.

### After editing

Browsers cache JavaScript and CSS. Raise the `?v=` number everywhere it appears so visitors get the new files. It appears in `index.html`, at the top of `js/main.js` and `js/it.js`, and in the `import('./…?v=')` lines near the end of `js/main.js`.

## Deploy on GitHub Pages

1. Push this folder to the repository's `main` branch. `index.html` must be at the repository root.
2. On GitHub, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
3. The site goes live at `https://<user>.github.io/<repo>/` within a minute or two.

The empty `.nojekyll` file tells GitHub Pages to serve every file as-is.
