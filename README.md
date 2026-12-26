# confusedkernel.github.io

Personal GitHub Pages site: an index of all projects with a GitHub page.

Live at https://confusedkernel.github.io

## Structure

A single static page.
Styling and behaviour follow my other sites, [index](https://heyrelyt.com) and [void](https://void.heyrelyt.com).

- `index.html` – markup only
- `css/tokens.css` – colours and shadows, each written once with `light-dark()`
- `css/base.css` – reset, page column, small utilities
- `css/chrome.css` – header, search, mobile menu, footer, theme switcher
- `css/flow.css` – the card carousel and slider
- `js/utils.js` – shared helpers on `window.site`; scripts load with `defer`, in order
- `js/theme.js` – system / light / dark switcher
- `js/chrome.js` – brand scramble, sticky header, breakpoint fold, mobile menu
- `js/data.js` – fetches every repo with GitHub Pages (cached 10 min in sessionStorage)
- `js/flow.js` – the carousel; exposes `site.flow` and fires `sites:ready`
- `js/search.js` – header / menu search over the sites
- `.nojekyll` – tells GitHub Pages to skip Jekyll processing

## Local development

No build step. Open `index.html` in a browser, or serve it locally:

```sh
python3 -m http.server 8000
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which publishes the site via GitHub Actions. It can also be run manually from the Actions tab.

One-time setup: in the repo's **Settings → Pages**, set **Source** to **GitHub Actions**.
