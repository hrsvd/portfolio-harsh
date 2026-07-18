# Harshvardhan Singh — Engineering Portfolio

A dependency-free static portfolio for an AI infrastructure and backend engineer. It uses semantic HTML, modern CSS, and vanilla JavaScript, with resilient public-data integrations and curated local fallbacks.

## Preview locally

Local JSON fallbacks are fetched by JavaScript, so use a static server rather than opening `index.html` through `file://`:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. No build step or package installation is required.

## Structure

```text
index.html                 Core semantic page and verified copy
styles.css                 Responsive editorial design
script.js                  Navigation, caching, DEV and GitHub loading
config.js                  Public editable configuration (no secrets)
data/blogs.json            Writing fallback
data/github.json           Repository fallback
assets/images/             Public profile image
assets/documents/          Public resume copy
assets/icons/              Favicon
404.html                   Static-host error page
manifest.webmanifest       Install metadata
robots.txt / sitemap.xml   Search metadata
```

The original `pfp.jpeg` and `Resume_Harshvardhan.pdf` remain unchanged at the project root. Public copies use descriptive filenames under `assets/`.

## Edit content

- Update public handles, featured repository names, cache duration, contact links, and the resume path in `config.js`.
- Edit core resume-derived narrative in `index.html`.
- Update safe offline content in `data/blogs.json` and `data/github.json`.
- Replace the portrait at `assets/images/harshvardhan-singh.jpeg` with a square or portrait JPEG; retain width/height attributes or update them to prevent layout shift.
- Replace the resume at `assets/documents/harshvardhan-singh-resume.pdf` without changing its path, or update `config.js` and the HTML links.
- Add research metadata only after verifying title, authors, type, date, DOI, and review status. The current Zenodo entry deliberately avoids unverified metadata.

## GitHub repository selection

At runtime the site calls GitHub's unauthenticated public REST API, removes forks, prioritizes names in `config.github.featured`, then ranks remaining repositories by stars and recent activity. It caches successful responses for the configured period and falls back to `data/github.json` on rate limits, CORS errors, offline use, or schema failure.

GitHub REST does **not** expose pinned repositories. True pinned items require authenticated GraphQL at build time. If you later add a refresh workflow, store the token as a GitHub Actions secret such as `PORTFOLIO_GITHUB_TOKEN`, query GraphQL only in the workflow, sanitize the result into `data/github.json`, and never place the token in frontend code or `config.js`.

Stars and forks appear only when returned by the live API. The fallback deliberately omits unverifiable numbers. The portfolio does not claim a total commit count: repository metadata does not provide a truthful all-time aggregate. A future workflow may add a clearly scoped metric such as “commits on the default branch” or “recent commits in the last 90 days.”

## Writing aggregation

The browser requests the official DEV public API and maps text through safe DOM APIs (`textContent`), never remote HTML. Results are sorted newest first, cached in `localStorage`, and replaced by `data/blogs.json` if refresh fails. Medium RSS is not fetched directly because browser CORS support is inconsistent. Hashnode needs a verified publication host or ID before its API can be configured. Both profiles remain directly linked.

Cache keys are versioned and expire after `config.blogs.cacheHours`. Clear site storage to force an immediate refresh.

## Deployment

- **GitHub Pages:** push the folder to a repository, open Settings → Pages, and deploy from the root of the default branch (or a Pages action). Update the canonical URL, `robots.txt`, and `sitemap.xml` if the repository/domain differs.
- **Netlify:** drag the folder into Netlify Drop or connect the repository. Publish directory is `.` and no build command is needed.
- **Vercel:** import the repository, choose “Other” framework, leave the build command empty, and use `.` as the output directory.
- **Cloudflare Pages:** no build command; output directory is `.`.

## Accessibility and performance

The site includes a skip link, landmarks, one `h1`, logical headings, visible focus, keyboard-operable/escape-dismissible mobile navigation, 44px controls, reduced-motion handling, accessible dynamic status text, and a keyboard-scrollable timeline. JavaScript is deferred and the main portrait has explicit dimensions to limit layout shift. There are no third-party scripts, web fonts, frameworks, or analytics.

## Troubleshooting

- If local fallbacks do not load, use the static-server command above instead of `file://`.
- GitHub may return `403` when the unauthenticated rate limit is exhausted; cached/local repository data remains visible.
- DEV, corporate networks, or privacy extensions may block API calls; local article data remains visible.
- If the live API reflects unexpected repositories, edit `config.github.featured` and `maxRepos`.
- If deployed under a new URL, update canonical/Open Graph metadata, `robots.txt`, and `sitemap.xml`.

## Security

No secrets are required. Do not add personal access tokens, API keys, private URLs, client information, or credentials to any frontend file. All external links opened in new tabs use `noopener noreferrer` where appropriate, and remote text is rendered as text rather than injected HTML.
