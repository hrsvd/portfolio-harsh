(() => {
  "use strict";
  const config = window.PORTFOLIO_CONFIG;
  const $ = (selector, root = document) => root.querySelector(selector);
  const menu = $(".menu"), nav = $("#navlinks");
  const closeMenu = () => { menu.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); document.body.classList.remove("menu-open"); };
  menu.addEventListener("click", () => { const open = menu.getAttribute("aria-expanded") === "true"; open ? closeMenu() : (menu.setAttribute("aria-expanded", "true"), nav.classList.add("open"), document.body.classList.add("menu-open")); });
  nav.addEventListener("click", e => { if (e.target.closest("a")) closeMenu(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeMenu(); menu.focus(); } });
  document.addEventListener("click", e => { if (nav.classList.contains("open") && !nav.contains(e.target) && !menu.contains(e.target)) closeMenu(); });
  $("#year").textContent = new Date().getFullYear();

  const sectionLinks = [...document.querySelectorAll('.navlinks a[href^="#"]')];
  const sections = sectionLinks.map(a => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) sectionLinks.forEach(a => a.classList.toggle("active", a.hash === `#${entry.target.id}`));
    }), { rootMargin: "-25% 0px -65%" });
    sections.forEach(section => observer.observe(section));
  }

  const cache = {
    get(key) { try { const value = JSON.parse(localStorage.getItem(key)); return value && value.expires > Date.now() ? value.data : null; } catch { return null; } },
    set(key, data) { try { localStorage.setItem(key, JSON.stringify({ data, expires: Date.now() + config.blogs.cacheHours * 36e5 })); } catch {} }
  };
  const timedFetch = async (url, ms = 5500) => { const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), ms); try { const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } }); if (!response.ok) throw new Error(String(response.status)); return await response.json(); } finally { clearTimeout(timer); } };
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
  const safeUrl = value => { try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : "#"; } catch { return "#"; } };
  const date = value => { const d = new Date(value); return Number.isNaN(d.valueOf()) ? "" : new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(d); };

  function renderBlogs(articles, source) {
    const list = $("#blog-list"); list.replaceChildren();
    if (!articles.length) { list.append(el("p", "muted", "No recent articles were available. Visit the linked writing profiles directly.")); return; }
    articles.sort((a,b) => new Date(b.published_at || b.published_timestamp) - new Date(a.published_at || a.published_timestamp)).slice(0, 8).forEach(item => {
      const link = el("a", "article"); link.href = safeUrl(item.url); link.target = "_blank"; link.rel = "noopener noreferrer";
      link.append(el("time", "", date(item.published_at || item.published_timestamp)));
      const body = el("div"); body.append(el("h3", "", item.title || "Untitled article")); if (item.description) body.append(el("p", "", item.description)); link.append(body);
      const read = item.reading_time_minutes ? `${item.reading_time_minutes} min read · ` : ""; link.append(el("span", "article-meta", `${read}${item.platform || "DEV"} ↗`)); list.append(link);
    });
    $("#blog-status").textContent = `Recent writing loaded from ${source}.`;
    $("#blog-updated").textContent = `Last updated ${date(new Date())}`;
  }
  async function loadBlogs() {
    const cached = cache.get("portfolio-blogs-v2"); if (cached) renderBlogs(cached, "cache");
    try {
      const live = await timedFetch(`https://dev.to/api/articles?username=${encodeURIComponent(config.blogs.devUsername)}&per_page=10`);
      const mapped = Array.isArray(live) ? live.map(a => ({ title:a.title, description:a.description, published_at:a.published_timestamp, reading_time_minutes:a.reading_time_minutes, platform:"DEV", url:a.url, tags:a.tag_list })) : [];
      if (mapped.length) { cache.set("portfolio-blogs-v2", mapped); renderBlogs(mapped, "DEV"); return; }
    } catch {}
    if (!cached) try { const fallback = await timedFetch("data/blogs.json", 2500); renderBlogs(fallback.articles || [], "curated fallback"); } catch { renderBlogs([], "fallback"); }
  }

  function renderRepos(repos, source) {
    const list = $("#repo-list"); list.replaceChildren();
    repos.slice(0, config.github.maxRepos).forEach(repo => {
      const card = el("article", "repo"), link = el("a"); link.href = safeUrl(repo.html_url); link.target = "_blank"; link.rel = "noopener noreferrer";
      link.append(el("h3", "", repo.name)); link.append(el("p", "", repo.description || "Public repository"));
      const metrics = [repo.language, Number.isFinite(repo.stargazers_count) ? `★ ${repo.stargazers_count}` : "", Number.isFinite(repo.forks_count) ? `⑂ ${repo.forks_count}` : "", repo.updated_at ? `Updated ${date(repo.updated_at)}` : ""].filter(Boolean).join(" · ");
      link.append(el("span", "repo-meta", `${metrics} ↗`)); card.append(link); list.append(card);
    });
    $("#github-status").textContent = `Repositories loaded from ${source}.`;
  }
  async function loadGithub() {
    const key = "portfolio-github-v2", cached = cache.get(key); if (cached) renderRepos(cached, "cache");
    try {
      const live = await timedFetch(`https://api.github.com/users/${encodeURIComponent(config.github.username)}/repos?sort=updated&per_page=100`);
      if (Array.isArray(live)) {
        const ranked = live.filter(r => !r.fork).sort((a,b) => {
          const ai = config.github.featured.indexOf(a.name), bi = config.github.featured.indexOf(b.name);
          if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
          return (b.stargazers_count - a.stargazers_count) || new Date(b.pushed_at) - new Date(a.pushed_at);
        });
        if (ranked.length) { cache.set(key, ranked); renderRepos(ranked, "GitHub public API"); return; }
      }
    } catch {}
    if (!cached) try { const fallback = await timedFetch("data/github.json", 2500); renderRepos(fallback.repositories || [], "curated fallback"); } catch { renderRepos([], "fallback"); }
  }
  loadBlogs(); loadGithub();
})();
