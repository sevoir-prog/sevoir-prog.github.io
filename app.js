// Wanderlust & Ink | 拾光旅記 — Interactive Bilingual App (1995–2026)
(function () {
  "use strict";

  const STORAGE_KEYS = {
    lang: "wanderlust_lang",
    theme: "wanderlust_theme",
    saved: "wanderlust_saved_ids"
  };

  const CATEGORIES = ["all", "asia", "mideast", "europe", "americas"];
  const REGIONS = ["all", "asia", "mideast", "europe", "americas", "oceania_africa"];
  const DECADES = ["all", "2020s", "2010s", "2000s", "1990s"];

  const state = {
    lang: loadStoredLang(),
    theme: loadStoredTheme(),
    category: "all",
    search: "",
    savedOnly: false,
    savedIds: loadSavedIds(),
    activePostId: null,
    atlasView: "regions",
    atlasRegion: "all",
    atlasDecade: "all",
    atlasSearch: "",
    selectedCountryCode: null
  };

  // Precompute country visit map from TRAVEL_TIMELINE
  const countryStatsMap = buildCountryStatsMap();

  const els = {
    brandName: document.getElementById("brand-name"),
    brandSub: document.getElementById("brand-sub"),
    langToggle: document.getElementById("lang-toggle"),
    langLabel: document.getElementById("lang-label"),
    themeToggle: document.getElementById("theme-toggle"),
    mobileMenuBtn: document.getElementById("mobile-menu-btn"),
    mobileDrawer: document.getElementById("mobile-drawer"),
    navSavedBtn: document.getElementById("nav-saved-btn"),
    mobileSavedBtn: document.getElementById("mobile-saved-btn"),
    savedCountPill: document.getElementById("saved-count-pill"),
    mobileSavedCountPill: document.getElementById("mobile-saved-count-pill"),
    heroCard: document.getElementById("hero-card"),
    atlasTabRegions: document.getElementById("atlas-tab-regions"),
    atlasTabTimeline: document.getElementById("atlas-tab-timeline"),
    atlasFilterPills: document.getElementById("atlas-filter-pills"),
    atlasSearchInput: document.getElementById("atlas-search-input"),
    atlasSearchClear: document.getElementById("atlas-search-clear"),
    atlasStatusCount: document.getElementById("atlas-status-count"),
    countryDetailBanner: document.getElementById("country-detail-banner"),
    atlasRegionsGrid: document.getElementById("atlas-regions-grid"),
    atlasTimelineList: document.getElementById("atlas-timeline-list"),
    feedTitle: document.getElementById("feed-title"),
    feedSubtitle: document.getElementById("feed-subtitle"),
    categoryTabs: document.getElementById("category-tabs"),
    searchInput: document.getElementById("search-input"),
    searchClear: document.getElementById("search-clear"),
    resultsCount: document.getElementById("results-count"),
    toggleSavedView: document.getElementById("toggle-saved-view"),
    postsGrid: document.getElementById("posts-grid"),
    emptyState: document.getElementById("empty-state"),
    resetFiltersBtn: document.getElementById("reset-filters-btn"),
    statCountries: document.getElementById("stat-countries"),
    statSpan: document.getElementById("stat-span"),
    statContinents: document.getElementById("stat-continents"),
    statVisits: document.getElementById("stat-visits"),
    newsletterForm: document.getElementById("newsletter-form"),
    newsletterEmail: document.getElementById("newsletter-email"),
    newsletterFeedback: document.getElementById("newsletter-feedback"),
    readerModal: document.getElementById("reader-modal"),
    readerBackdrop: document.getElementById("reader-backdrop"),
    readerPanel: document.getElementById("reader-panel"),
    readingProgressBar: document.getElementById("reading-progress-bar"),
    readerCloseBtn: document.getElementById("reader-close-btn"),
    readerLangToggle: document.getElementById("reader-lang-toggle"),
    readerLangLabel: document.getElementById("reader-lang-label"),
    readerShareBtn: document.getElementById("reader-share-btn"),
    readerBookmarkBtn: document.getElementById("reader-bookmark-btn"),
    readerArticle: document.getElementById("reader-article")
  };

  function safeGetStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage restrictions
    }
  }

  function loadStoredLang() {
    const saved = safeGetStorage(STORAGE_KEYS.lang);
    if (saved === "zh" || saved === "en") return saved;
    return "zh";
  }

  function loadStoredTheme() {
    const saved = safeGetStorage(STORAGE_KEYS.theme);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function loadSavedIds() {
    try {
      const parsed = JSON.parse(safeGetStorage(STORAGE_KEYS.saved) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function persistSavedIds() {
    safeSetStorage(STORAGE_KEYS.saved, JSON.stringify(state.savedIds));
  }

  function buildCountryStatsMap() {
    const map = new Map();
    Object.entries(window.COUNTRIES_CATALOG).forEach(([code, meta]) => {
      map.set(code, {
        code,
        ...meta,
        visits: []
      });
    });

    window.TRAVEL_TIMELINE.forEach((yearObj) => {
      yearObj.entries.forEach((entry) => {
        const record = map.get(entry.code);
        if (record) {
          record.visits.push({
            year: yearObj.year,
            detail: entry.detail || null,
            transferOnly: Boolean(entry.transferOnly)
          });
        }
      });
    });

    return map;
  }

  function t(path) {
    const parts = path.split(".");
    let cur = window.I18N[state.lang];
    for (const part of parts) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, part)) {
        cur = cur[part];
      } else {
        return path;
      }
    }
    return cur;
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    safeSetStorage(STORAGE_KEYS.theme, state.theme);
    els.themeToggle.setAttribute("title", t("controls.toggleTheme"));
    els.themeToggle.setAttribute("aria-label", t("controls.toggleTheme"));
  }

  function applyStaticTranslations() {
    document.documentElement.lang = state.lang === "zh" ? "zh-Hant" : "en";
    document.title = t("siteTitle");
    els.brandName.textContent = t("brandName");
    els.brandSub.textContent = t("brandSub");

    const nextLangText = t("controls.langLabel");
    els.langLabel.textContent = nextLangText;
    els.readerLangLabel.textContent = nextLangText;
    els.langToggle.setAttribute("title", t("controls.toggleLang"));
    els.readerLangToggle.setAttribute("title", t("controls.toggleLang"));

    els.searchInput.placeholder = t("controls.searchPlaceholder");
    els.searchInput.setAttribute("aria-label", t("controls.searchAria"));
    els.searchClear.setAttribute("aria-label", t("controls.clearSearch"));
    els.atlasSearchInput.placeholder = t("atlas.searchAtlasPlaceholder");
    els.newsletterEmail.placeholder = t("newsletter.placeholder");

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      const val = t(key);
      if (typeof val === "string") {
        node.textContent = val;
      }
    });
  }

  function renderAboutStats() {
    const totalCountries = countryStatsMap.size;
    let totalVisits = 0;
    countryStatsMap.forEach((item) => {
      totalVisits += item.visits.length;
    });

    els.statCountries.textContent = String(totalCountries);
    els.statSpan.textContent = "31";
    els.statContinents.textContent = "6";
    els.statVisits.textContent = String(totalVisits);
  }

  function updateSavedCounters() {
    const count = state.savedIds.length;
    els.savedCountPill.textContent = String(count);
    els.mobileSavedCountPill.textContent = String(count);
    els.navSavedBtn.classList.toggle("is-active", state.savedOnly);
  }

  function isBookmarked(postId) {
    return state.savedIds.includes(postId);
  }

  function toggleBookmark(postId) {
    if (isBookmarked(postId)) {
      state.savedIds = state.savedIds.filter((id) => id !== postId);
    } else {
      state.savedIds = [...state.savedIds, postId];
    }
    persistSavedIds();
    updateSavedCounters();
    renderHero();
    renderPostsFeed();
    if (state.activePostId === postId) {
      updateReaderActionButtons(getPostById(postId));
    }
  }

  function getPostById(id) {
    return window.BLOG_POSTS.find((p) => p.id === id) || null;
  }

  function renderHero() {
    const featured = window.BLOG_POSTS.find((p) => p.featured) || window.BLOG_POSTS[0];
    if (!featured) return;

    const lang = state.lang;
    const saved = isBookmarked(featured.id);

    els.heroCard.innerHTML = `
      <div class="hero-media" data-open-id="${featured.id}">
        <img src="${featured.image}" alt="${escapeHtml(featured.imageAlt[lang])}" />
        <span class="hero-coords-badge">${escapeHtml(featured.coordinates)}</span>
      </div>
      <div class="hero-body">
        <div>
          <p class="eyebrow">${escapeHtml(t("hero.eyebrow"))}</p>
          <div class="hero-meta-row">
            <span class="location-pill">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              ${escapeHtml(featured.location[lang])}
            </span>
            <span>&middot;</span>
            <span>${escapeHtml(featured.dateLabel[lang])}</span>
            <span>&middot;</span>
            <span>${featured.readTime} ${escapeHtml(t("hero.minRead"))}</span>
          </div>
          <h1 class="hero-title" data-open-id="${featured.id}">${escapeHtml(featured.title[lang])}</h1>
          <p class="hero-excerpt">${escapeHtml(featured.excerpt[lang])}</p>
        </div>
        <div class="hero-actions">
          <button type="button" class="primary-btn" data-open-id="${featured.id}">
            ${escapeHtml(t("hero.readMore"))} &rarr;
          </button>
          <button type="button" class="ghost-btn ${saved ? "is-active" : ""}" data-bookmark-id="${featured.id}">
            ${bookmarkSvg(saved)}
            <span>${escapeHtml(saved ? t("hero.bookmarked") : t("hero.bookmark"))}</span>
          </button>
        </div>
      </div>
    `;
  }

  /* ---------- Travel Atlas & 1995-2026 Chronology ---------- */
  function renderAtlas() {
    const isRegions = state.atlasView === "regions";
    els.atlasTabRegions.classList.toggle("is-active", isRegions);
    els.atlasTabTimeline.classList.toggle("is-active", !isRegions);
    els.atlasRegionsGrid.hidden = !isRegions;
    els.atlasTimelineList.hidden = isRegions;
    els.atlasSearchClear.hidden = state.atlasSearch.length === 0;

    renderAtlasPills();
    renderCountryDetailBanner();

    if (isRegions) {
      renderAtlasRegionsGrid();
    } else {
      renderAtlasTimeline();
    }
  }

  function renderAtlasPills() {
    if (state.atlasView === "regions") {
      const counts = { all: countryStatsMap.size };
      REGIONS.slice(1).forEach((r) => {
        counts[r] = Array.from(countryStatsMap.values()).filter((c) => c.region === r).length;
      });

      els.atlasFilterPills.innerHTML = REGIONS.map((region) => {
        const active = state.atlasRegion === region;
        const label = region === "all" ? t("atlas.filterAllRegions") : t(`atlas.regions.${region}`);
        return `
          <button type="button" class="atlas-pill ${active ? "is-active" : ""}" data-atlas-region="${region}">
            <span>${escapeHtml(label)}</span>
            <span class="atlas-pill-count">${counts[region]}</span>
          </button>
        `;
      }).join("");
    } else {
      els.atlasFilterPills.innerHTML = DECADES.map((decade) => {
        const active = state.atlasDecade === decade;
        return `
          <button type="button" class="atlas-pill ${active ? "is-active" : ""}" data-atlas-decade="${decade}">
            <span>${escapeHtml(t(`atlas.decades.${decade}`))}</span>
          </button>
        `;
      }).join("");
    }
  }

  function renderCountryDetailBanner() {
    if (!state.selectedCountryCode) {
      els.countryDetailBanner.hidden = true;
      els.countryDetailBanner.innerHTML = "";
      return;
    }

    const country = countryStatsMap.get(state.selectedCountryCode);
    if (!country) {
      els.countryDetailBanner.hidden = true;
      return;
    }

    const lang = state.lang;
    const relatedPost = window.BLOG_POSTS.find((p) => p.countryCode === country.code);

    const yearsHtml = country.visits
      .map((v) => {
        const detailText = v.detail ? ` (${v.detail[lang]})` : "";
        return `<span class="year-chip ${v.transferOnly ? "is-transfer" : ""}">${escapeHtml(v.year + detailText)}</span>`;
      })
      .join("");

    els.countryDetailBanner.hidden = false;
    els.countryDetailBanner.innerHTML = `
      <div class="country-detail-info">
        <div class="country-detail-title">
          <span class="stamp-code">${escapeHtml(country.code)}</span>
          <strong>${escapeHtml(country[lang])}</strong>
          <span class="country-visit-badge">&middot; ${country.visits.length} ${escapeHtml(t("atlas.visitsUnit"))}</span>
        </div>
        <div class="country-detail-years">
          ${yearsHtml}
        </div>
      </div>
      <div class="country-detail-actions">
        ${
          relatedPost
            ? `<button type="button" class="primary-btn" data-open-id="${relatedPost.id}">
                ${escapeHtml(t("feed.readStory"))} &rarr;
              </button>`
            : ""
        }
        <button type="button" class="ghost-btn" id="clear-country-selection">
          ${escapeHtml(t("atlas.clearSelection"))}
        </button>
      </div>
    `;
  }

  function renderAtlasRegionsGrid() {
    const lang = state.lang;
    const q = state.atlasSearch.trim().toLowerCase();

    const countries = Array.from(countryStatsMap.values())
      .filter((item) => {
        if (state.atlasRegion !== "all" && item.region !== state.atlasRegion) return false;
        if (q) {
          const yearsStr = item.visits.map((v) => `${v.year} ${v.detail ? v.detail.zh + " " + v.detail.en : ""}`).join(" ");
          const hay = `${item.code} ${item.zh} ${item.en} ${yearsStr}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.visits.length - a.visits.length || a.en.localeCompare(b.en));

    els.atlasStatusCount.textContent = t("atlas.countriesMatched").replace("{count}", String(countries.length));

    els.atlasRegionsGrid.innerHTML = countries
      .map((item) => {
        const selected = state.selectedCountryCode === item.code;
        const previewYears = item.visits.slice(0, 4);
        const remaining = item.visits.length - previewYears.length;
        return `
          <button type="button" class="country-card ${selected ? "is-selected" : ""}" data-select-country="${item.code}">
            <div class="country-card-top">
              <span class="stamp-code">${escapeHtml(item.code)}</span>
              <span class="country-visit-badge">${item.visits.length} ${escapeHtml(t("atlas.visitsUnit"))}</span>
            </div>
            <strong class="country-name">${escapeHtml(item[lang])}</strong>
            <div class="country-years-preview">
              ${previewYears
                .map(
                  (v) =>
                    `<span class="year-chip ${v.transferOnly ? "is-transfer" : ""}">${escapeHtml(v.year)}${
                      v.transferOnly ? ` · ${escapeHtml(t("atlas.transferTag"))}` : ""
                    }</span>`
                )
                .join("")}
              ${remaining > 0 ? `<span class="year-chip">+${remaining}</span>` : ""}
            </div>
          </button>
        `;
      })
      .join("");
  }

  function renderAtlasTimeline() {
    const lang = state.lang;
    const q = state.atlasSearch.trim().toLowerCase();

    const filteredYears = window.TRAVEL_TIMELINE.filter((yearObj) => {
      if (state.atlasDecade !== "all" && yearObj.decade !== state.atlasDecade) return false;
      if (q) {
        const entriesText = yearObj.entries
          .map((e) => {
            const meta = countryStatsMap.get(e.code);
            return `${e.code} ${meta ? meta.zh + " " + meta.en : ""} ${e.detail ? e.detail.zh + " " + e.detail.en : ""}`;
          })
          .join(" ");
        const hay = `${yearObj.year} ${entriesText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    els.atlasStatusCount.textContent = t("atlas.yearsMatched").replace("{count}", String(filteredYears.length));

    els.atlasTimelineList.innerHTML = filteredYears
      .map((yearObj) => {
        const chipsHtml = yearObj.entries
          .map((entry) => {
            const meta = countryStatsMap.get(entry.code);
            const name = meta ? meta[lang] : entry.code;
            const selected = state.selectedCountryCode === entry.code;
            const detailStr = entry.detail ? `(${entry.detail[lang]})` : "";
            return `
              <button
                type="button"
                class="timeline-entry-btn ${selected ? "is-selected" : ""} ${entry.transferOnly ? "is-transfer" : ""}"
                data-select-country="${entry.code}"
              >
                <span>${escapeHtml(name)}</span>
                ${detailStr ? `<span class="timeline-entry-detail">${escapeHtml(detailStr)}</span>` : ""}
              </button>
            `;
          })
          .join("");

        return `
          <div class="timeline-row">
            <div class="timeline-year-col">
              <strong class="timeline-year-badge">${escapeHtml(yearObj.year)}</strong>
              <span class="timeline-year-count">${yearObj.entries.length} ${escapeHtml(lang === "zh" ? "筆足跡" : "stops")}</span>
            </div>
            <div class="timeline-entries">
              ${chipsHtml}
            </div>
          </div>
        `;
      })
      .join("");
  }

  /* ---------- Stories Feed ---------- */
  function getFilteredPosts() {
    const q = state.search.trim().toLowerCase();
    return window.BLOG_POSTS.filter((post) => {
      if (state.savedOnly && !isBookmarked(post.id)) return false;

      if (state.category !== "all") {
        const matchesCat = post.category === state.category || (post.tags && post.tags.includes(state.category));
        if (!matchesCat) return false;
      }

      if (q) {
        const haystack = [
          post.title.zh,
          post.title.en,
          post.excerpt.zh,
          post.excerpt.en,
          post.location.zh,
          post.location.en,
          post.yearsVisited.zh,
          post.yearsVisited.en
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }

  function renderCategoryTabs() {
    els.categoryTabs.innerHTML = CATEGORIES.map((cat) => {
      const active = state.category === cat;
      return `
        <button
          type="button"
          class="cat-tab ${active ? "is-active" : ""}"
          role="tab"
          aria-selected="${active}"
          data-category="${cat}"
        >
          ${escapeHtml(t(`categories.${cat}`))}
        </button>
      `;
    }).join("");
  }

  function renderPostsFeed() {
    const lang = state.lang;
    const posts = getFilteredPosts();

    if (state.savedOnly) {
      els.feedTitle.textContent = t("feed.savedTitle");
      els.feedSubtitle.textContent = t("feed.savedSubtitle");
      els.feedSubtitle.hidden = false;
      els.toggleSavedView.textContent = t("feed.showingAll");
      els.toggleSavedView.hidden = false;
    } else {
      els.feedTitle.textContent = t("feed.title");
      els.feedSubtitle.hidden = true;
      els.toggleSavedView.hidden = state.savedIds.length === 0;
      els.toggleSavedView.textContent = t("feed.showingSaved");
    }

    els.resultsCount.textContent = t("feed.filterResult").replace("{count}", String(posts.length));
    els.searchClear.hidden = state.search.length === 0;

    if (posts.length === 0) {
      els.postsGrid.innerHTML = "";
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    els.postsGrid.innerHTML = posts
      .map((post) => {
        const saved = isBookmarked(post.id);
        return `
          <article class="post-card">
            <div class="post-card-media" data-open-id="${post.id}">
              <img src="${post.image}" alt="${escapeHtml(post.imageAlt[lang])}" loading="lazy" />
              <button
                type="button"
                class="card-bookmark-btn ${saved ? "is-saved" : ""}"
                data-bookmark-id="${post.id}"
                aria-label="${escapeHtml(saved ? t("feed.savedTooltip") : t("feed.saveTooltip"))}"
                title="${escapeHtml(saved ? t("feed.savedTooltip") : t("feed.saveTooltip"))}"
              >
                ${bookmarkSvg(saved)}
              </button>
            </div>
            <div class="post-card-body">
              <div class="post-card-meta">
                <span class="location-pill">${escapeHtml(post.location[lang])}</span>
                <span>${escapeHtml(post.dateLabel[lang])}</span>
              </div>
              <h3 class="post-card-title" data-open-id="${post.id}">${escapeHtml(post.title[lang])}</h3>
              <p class="post-card-excerpt">${escapeHtml(post.excerpt[lang])}</p>
              <div class="post-card-footer">
                <span>${post.readTime} ${escapeHtml(t("feed.minRead"))}</span>
                <button type="button" class="read-more-link" data-open-id="${post.id}">
                  ${escapeHtml(t("feed.readStory"))} &rarr;
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ---------- Full Article Reader ---------- */
  function openArticle(postId, updateHash = true) {
    const post = getPostById(postId);
    if (!post) return;

    state.activePostId = postId;
    renderReaderArticle(post);
    els.readerModal.hidden = false;
    document.body.classList.add("modal-open");
    els.readerPanel.scrollTop = 0;
    els.readingProgressBar.style.width = "0%";

    if (updateHash) {
      history.replaceState(null, "", `#story=${encodeURIComponent(postId)}`);
    }
  }

  function closeArticle() {
    state.activePostId = null;
    els.readerModal.hidden = true;
    document.body.classList.remove("modal-open");
    if (window.location.hash.startsWith("#story=")) {
      history.replaceState(null, "", "#stories");
    }
  }

  function updateReaderActionButtons(post) {
    if (!post) return;
    const saved = isBookmarked(post.id);
    els.readerBookmarkBtn.classList.toggle("is-active", saved);
    els.readerBookmarkBtn.innerHTML = `
      ${bookmarkSvg(saved)}
      <span>${escapeHtml(saved ? t("article.bookmarkedBtn") : t("article.bookmarkBtn"))}</span>
    `;
    els.readerShareBtn.textContent = t("article.shareBtn");
  }

  function renderReaderArticle(post) {
    const lang = state.lang;
    updateReaderActionButtons(post);

    const idx = window.BLOG_POSTS.findIndex((p) => p.id === post.id);
    const prevPost = idx > 0 ? window.BLOG_POSTS[idx - 1] : null;
    const nextPost = idx < window.BLOG_POSTS.length - 1 ? window.BLOG_POSTS[idx + 1] : null;

    const blocksHtml = post.content[lang]
      .map((block) => {
        if (block.type === "h3") return `<h3>${escapeHtml(block.text)}</h3>`;
        if (block.type === "quote") return `<blockquote>${escapeHtml(block.text)}</blockquote>`;
        return `<p>${escapeHtml(block.text)}</p>`;
      })
      .join("");

    const tipsHtml = post.tips[lang].map((tip) => `<li>${escapeHtml(tip)}</li>`).join("");
    const itineraryHtml = post.itinerary[lang].map((item) => `<li>${escapeHtml(item)}</li>`).join("");

    els.readerArticle.innerHTML = `
      <header class="reader-header">
        <div class="hero-meta-row">
          <span class="location-pill">${escapeHtml(post.location[lang])}</span>
          <span>&middot;</span>
          <span>${escapeHtml(post.dateLabel[lang])}</span>
          <span>&middot;</span>
          <span>${post.readTime} ${escapeHtml(t("article.minRead"))}</span>
        </div>
        <h1 class="reader-title" id="reader-title">${escapeHtml(post.title[lang])}</h1>
        <p class="reader-excerpt">${escapeHtml(post.excerpt[lang])}</p>
      </header>

      <figure class="reader-figure">
        <img src="${post.image}" alt="${escapeHtml(post.imageAlt[lang])}" />
        <figcaption>${escapeHtml(post.caption[lang])}</figcaption>
      </figure>

      <div class="reader-meta-grid">
        <div class="reader-meta-item">
          <small>${escapeHtml(t("article.destination"))}</small>
          <strong>${escapeHtml(post.location[lang])}</strong>
        </div>
        <div class="reader-meta-item">
          <small>${escapeHtml(t("article.yearsVisited"))}</small>
          <strong>${escapeHtml(post.yearsVisited[lang])}</strong>
        </div>
        <div class="reader-meta-item">
          <small>${escapeHtml(t("article.duration"))}</small>
          <strong>${escapeHtml(post.duration[lang])}</strong>
        </div>
        <div class="reader-meta-item">
          <small>${escapeHtml(t("article.camera"))}</small>
          <strong>${escapeHtml(post.camera)}</strong>
        </div>
      </div>

      <div class="reader-prose">
        ${blocksHtml}
      </div>

      <div class="reader-extras">
        <section class="reader-box">
          <h4>${escapeHtml(t("article.tipsTitle"))}</h4>
          <ul>${tipsHtml}</ul>
        </section>
        <section class="reader-box">
          <h4>${escapeHtml(t("article.itineraryTitle"))}</h4>
          <ul>${itineraryHtml}</ul>
        </section>
      </div>

      <nav class="reader-nav-footer" aria-label="Article navigation">
        ${
          prevPost
            ? `<button type="button" class="reader-nav-card prev" data-open-id="${prevPost.id}">
                <small>&larr; ${escapeHtml(t("article.prevStory"))}</small>
                <strong>${escapeHtml(prevPost.title[lang])}</strong>
              </button>`
            : `<div></div>`
        }
        ${
          nextPost
            ? `<button type="button" class="reader-nav-card next" data-open-id="${nextPost.id}">
                <small>${escapeHtml(t("article.nextStory"))} &rarr;</small>
                <strong>${escapeHtml(nextPost.title[lang])}</strong>
              </button>`
            : `<div></div>`
        }
      </nav>
    `;
  }

  function switchLanguage() {
    state.lang = state.lang === "zh" ? "en" : "zh";
    safeSetStorage(STORAGE_KEYS.lang, state.lang);
    renderAll();
  }

  function renderAll() {
    applyTheme();
    applyStaticTranslations();
    renderAboutStats();
    updateSavedCounters();
    renderHero();
    renderAtlas();
    renderCategoryTabs();
    renderPostsFeed();
    if (state.activePostId) {
      const post = getPostById(state.activePostId);
      if (post) renderReaderArticle(post);
    }
  }

  function resetAllFilters() {
    state.category = "all";
    state.search = "";
    state.savedOnly = false;
    els.searchInput.value = "";
    renderCategoryTabs();
    updateSavedCounters();
    renderPostsFeed();
  }

  function bookmarkSvg(filled) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
    </svg>`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Event Bindings
  function bindEvents() {
    els.langToggle.addEventListener("click", switchLanguage);
    els.readerLangToggle.addEventListener("click", switchLanguage);

    els.themeToggle.addEventListener("click", () => {
      state.theme = state.theme === "light" ? "dark" : "light";
      applyTheme();
    });

    els.mobileMenuBtn.addEventListener("click", () => {
      const isOpen = !els.mobileDrawer.hidden;
      els.mobileDrawer.hidden = isOpen;
      els.mobileMenuBtn.setAttribute("aria-expanded", String(!isOpen));
    });

    els.mobileDrawer.addEventListener("click", (e) => {
      if (e.target.closest("a") || e.target.closest("button")) {
        els.mobileDrawer.hidden = true;
        els.mobileMenuBtn.setAttribute("aria-expanded", "false");
      }
    });

    const toggleSavedMode = () => {
      state.savedOnly = !state.savedOnly;
      updateSavedCounters();
      renderPostsFeed();
      document.getElementById("stories").scrollIntoView({ behavior: "smooth" });
    };

    els.navSavedBtn.addEventListener("click", toggleSavedMode);
    els.mobileSavedBtn.addEventListener("click", toggleSavedMode);
    els.toggleSavedView.addEventListener("click", () => {
      state.savedOnly = !state.savedOnly;
      updateSavedCounters();
      renderPostsFeed();
    });

    // Atlas view switching & filtering
    els.atlasTabRegions.addEventListener("click", () => {
      state.atlasView = "regions";
      renderAtlas();
    });

    els.atlasTabTimeline.addEventListener("click", () => {
      state.atlasView = "timeline";
      renderAtlas();
    });

    els.atlasFilterPills.addEventListener("click", (e) => {
      const regionBtn = e.target.closest("[data-atlas-region]");
      if (regionBtn) {
        state.atlasRegion = regionBtn.getAttribute("data-atlas-region");
        renderAtlas();
        return;
      }

      const decadeBtn = e.target.closest("[data-atlas-decade]");
      if (decadeBtn) {
        state.atlasDecade = decadeBtn.getAttribute("data-atlas-decade");
        renderAtlas();
      }
    });

    els.atlasSearchInput.addEventListener("input", (e) => {
      state.atlasSearch = e.target.value;
      renderAtlas();
    });

    els.atlasSearchClear.addEventListener("click", () => {
      state.atlasSearch = "";
      els.atlasSearchInput.value = "";
      renderAtlas();
      els.atlasSearchInput.focus();
    });

    document.addEventListener("click", (e) => {
      const selectCountryBtn = e.target.closest("[data-select-country]");
      if (selectCountryBtn) {
        const code = selectCountryBtn.getAttribute("data-select-country");
        state.selectedCountryCode = state.selectedCountryCode === code ? null : code;
        renderAtlas();
        if (state.selectedCountryCode) {
          els.countryDetailBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        return;
      }

      if (e.target.closest("#clear-country-selection")) {
        state.selectedCountryCode = null;
        renderAtlas();
        return;
      }

      const bookmarkBtn = e.target.closest("[data-bookmark-id]");
      if (bookmarkBtn) {
        e.stopPropagation();
        toggleBookmark(bookmarkBtn.getAttribute("data-bookmark-id"));
        return;
      }

      const openTrigger = e.target.closest("[data-open-id]");
      if (openTrigger) {
        openArticle(openTrigger.getAttribute("data-open-id"));
      }
    });

    els.categoryTabs.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-category]");
      if (!tab) return;
      state.category = tab.getAttribute("data-category");
      state.savedOnly = false;
      updateSavedCounters();
      renderCategoryTabs();
      renderPostsFeed();
    });

    els.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderPostsFeed();
    });

    els.searchClear.addEventListener("click", () => {
      state.search = "";
      els.searchInput.value = "";
      renderPostsFeed();
      els.searchInput.focus();
    });

    els.resetFiltersBtn.addEventListener("click", resetAllFilters);

    els.readerCloseBtn.addEventListener("click", closeArticle);
    els.readerBackdrop.addEventListener("click", closeArticle);

    els.readerBookmarkBtn.addEventListener("click", () => {
      if (state.activePostId) toggleBookmark(state.activePostId);
    });

    els.readerShareBtn.addEventListener("click", async () => {
      if (!state.activePostId) return;
      const baseUrl = window.location.href.split("#")[0];
      const url = `${baseUrl}#story=${encodeURIComponent(state.activePostId)}`;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Fallback ignored for local file:// contexts without clipboard permission
      }
      els.readerShareBtn.textContent = t("article.copied");
      setTimeout(() => {
        if (state.activePostId) {
          els.readerShareBtn.textContent = t("article.shareBtn");
        }
      }, 2000);
    });

    els.readerPanel.addEventListener("scroll", () => {
      const maxScroll = els.readerPanel.scrollHeight - els.readerPanel.clientHeight;
      const pct = maxScroll > 0 ? Math.min(100, (els.readerPanel.scrollTop / maxScroll) * 100) : 0;
      els.readingProgressBar.style.width = `${pct}%`;
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.activePostId) {
        closeArticle();
      }
    });

    els.newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = els.newsletterEmail.value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
      els.newsletterFeedback.classList.remove("is-success", "is-error");
      if (!valid) {
        els.newsletterFeedback.classList.add("is-error");
        els.newsletterFeedback.textContent = t("newsletter.invalid");
        return;
      }
      els.newsletterFeedback.classList.add("is-success");
      els.newsletterFeedback.textContent = t("newsletter.success");
      els.newsletterEmail.value = "";
    });
  }

  function checkInitialHash() {
    const hash = window.location.hash || "";
    if (hash.startsWith("#story=")) {
      const id = decodeURIComponent(hash.slice(7));
      if (getPostById(id)) {
        openArticle(id, false);
      }
    }
  }

  renderAll();
  bindEvents();
  checkInitialHash();
})();
