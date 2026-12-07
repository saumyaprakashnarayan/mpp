/* ==========================================================================
   Management Principles & Practices Mastery — Shared Interactive Engine
   100% Offline (file://) Compatible — Global namespace: window.MPP_STORAGE / window.MPP_UI
   ========================================================================== */
(function () {
  "use strict";

  const TOTAL_PHASES = 12;

  const STORAGE_KEYS = {
    theme: "mpp_study_theme",
    fontSize: "mpp_study_font_size",
    focus: "mpp_study_focus_mode",
    completed: "mpp_study_completed_phases",
    mcqAnswers: "mpp_study_mcq_answers",
    iqMastered: "mpp_study_iq_mastered",
    bookmarks: "mpp_study_bookmarks"
  };

  const PHASE_SLUGS = {
    1: "01-management-fundamentals",
    2: "02-managerial-roles-and-skills",
    3: "03-evolution-of-management-thought",
    4: "04-management-planning",
    5: "05-decision-making",
    6: "06-organizing-and-structure",
    7: "07-departmentation-and-delegation",
    8: "08-directing",
    9: "09-motivation",
    10: "10-leadership",
    11: "11-communication-and-coordination",
    12: "12-controlling"
  };

  const THEMES = [
    { id: "light", label: "Cool Slate (Light)", group: "Light Modes", swatch: "#f8fafc", accent: "#1d4ed8" },
    { id: "warm-paper", label: "Warm Paper", group: "Light Modes", swatch: "#f4efe4", accent: "#9a3412" },
    { id: "mint-sage", label: "Mint Sage", group: "Light Modes", swatch: "#ecf3ed", accent: "#115e59" },
    { id: "sepia", label: "Sepia Parchment", group: "Light Modes", swatch: "#f6efe2", accent: "#854d0e" },
    { id: "daylight-tn", label: "Daylight Crisp (TN)", group: "Light Modes", swatch: "#ffffff", accent: "#1e40af" },
    { id: "dark-sepia", label: "Dark Sepia", group: "Dark Modes", swatch: "#18120d", accent: "#e58e49" },
    { id: "soft-charcoal", label: "Soft Charcoal", group: "Dark Modes", swatch: "#1c1d1f", accent: "#60a5fa" },
    { id: "nordic-slate", label: "Nordic Slate", group: "Dark Modes", swatch: "#182026", accent: "#58b8a8" },
    { id: "dark", label: "Midnight Navy", group: "Dark Modes", swatch: "#0b1120", accent: "#60a5fa" },
    { id: "oled-night", label: "OLED Night", group: "Dark Modes", swatch: "#060608", accent: "#eab308" }
  ];

  /* ---------- Safe localStorage Wrapper ---------- */
  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {
      /* ignore quota / file:// restrictions if any */
    }
  }

  function readStr(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStr(key, val) {
    try {
      window.localStorage.setItem(key, String(val));
    } catch (_) {
      /* ignore */
    }
  }

  const STORAGE = {
    KEYS: STORAGE_KEYS,
    getTheme: function () { return readStr(STORAGE_KEYS.theme, "light"); },
    setTheme: function (t) { writeStr(STORAGE_KEYS.theme, t); },
    getFontSize: function () { return parseInt(readStr(STORAGE_KEYS.fontSize, "16"), 10) || 16; },
    setFontSize: function (px) { writeStr(STORAGE_KEYS.fontSize, px); },
    getFocus: function () { return readStr(STORAGE_KEYS.focus, "false") === "true"; },
    setFocus: function (on) { writeStr(STORAGE_KEYS.focus, on ? "true" : "false"); },
    getCompletedPhases: function () { return readJson(STORAGE_KEYS.completed, []); },
    setCompletedPhases: function (arr) { writeJson(STORAGE_KEYS.completed, arr); },
    getMcqAnswers: function () { return readJson(STORAGE_KEYS.mcqAnswers, {}); },
    setMcqAnswers: function (map) { writeJson(STORAGE_KEYS.mcqAnswers, map); },
    getIqMastered: function () { return readJson(STORAGE_KEYS.iqMastered, []); },
    setIqMastered: function (arr) { writeJson(STORAGE_KEYS.iqMastered, arr); },
    getBookmarks: function () { return readJson(STORAGE_KEYS.bookmarks, []); },
    setBookmarks: function (arr) { writeJson(STORAGE_KEYS.bookmarks, arr); }
  };

  /* ---------- Safe Rich Text Formatter ---------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatRichText(raw) {
    if (!raw) return "";
    const blocks = [];
    const textWithTokens = String(raw).replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const idx = blocks.length;
      const langLabel = lang ? escapeHtml(lang.toUpperCase()) : "TEXT";
      blocks.push(
        '<div class="code-wrap"><div class="code-toolbar"><span>' +
        langLabel +
        '</span></div><pre><code>' +
        escapeHtml(code.trimEnd()) +
        '</code></pre></div>'
      );
      return "@@CODEBLOCK_" + idx + "@@";
    });

    let safe = escapeHtml(textWithTokens);
    safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    safe = safe.replace(/\n/g, "<br>");
    safe = safe.replace(/@@CODEBLOCK_(\d+)@@/g, function (_, idx) {
      return blocks[Number(idx)] || "";
    });
    return safe;
  }

  /* ---------- Theme Picker & Application ---------- */
  function applyTheme(themeId) {
    const valid = THEMES.some(function (t) { return t.id === themeId; }) ? themeId : "light";
    document.documentElement.setAttribute("data-theme", valid);
    STORAGE.setTheme(valid);
    const activeObj = THEMES.find(function (t) { return t.id === valid; });
    const toggleBtn = document.getElementById("theme-toggle");
    if (toggleBtn && activeObj) {
      toggleBtn.setAttribute("aria-label", "Color mode: " + activeObj.label);
      const labelSpan = toggleBtn.querySelector(".theme-btn-label");
      if (labelSpan) labelSpan.textContent = activeObj.label.split(" (")[0];
    }
    const opts = document.querySelectorAll(".theme-option");
    opts.forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.themeId === valid);
    });
  }

  function initThemePicker() {
    const saved = STORAGE.getTheme();
    applyTheme(saved);

    const toggleBtn = document.getElementById("theme-toggle");
    const menu = document.getElementById("theme-picker-menu");
    if (!toggleBtn || !menu) return;

    // Populate menu cleanly
    const groups = ["Light Modes", "Dark Modes"];
    let html = "";
    groups.forEach(function (grp) {
      html += '<div class="theme-picker-group-label">' + grp + "</div>";
      THEMES.filter(function (t) { return t.group === grp; }).forEach(function (t) {
        html +=
          '<button type="button" class="theme-option" data-theme-id="' + t.id + '">' +
          '<span class="theme-swatch-row">' +
          '<span class="theme-swatch" style="background:' + t.swatch + '; box-shadow: inset 0 0 0 3px ' + t.accent + ';"></span>' +
          "<span>" + escapeHtml(t.label) + "</span>" +
          "</span>" +
          "</button>";
      });
    });
    menu.innerHTML = html;

    menu.querySelectorAll(".theme-option").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.dataset.themeId);
        menu.classList.remove("open");
      });
    });

    applyTheme(saved);

    toggleBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      menu.classList.toggle("open");
    });

    document.addEventListener("click", function (e) {
      if (!menu.contains(e.target) && e.target !== toggleBtn) {
        menu.classList.remove("open");
      }
    });
  }

  /* ---------- Font Size Controls ---------- */
  function applyFontSize(px) {
    const clamped = Math.max(13, Math.min(22, px));
    document.documentElement.style.setProperty("--base-font-size", clamped + "px");
    STORAGE.setFontSize(clamped);
  }

  function initFontControls() {
    applyFontSize(STORAGE.getFontSize());
    const dec = document.getElementById("font-dec");
    const inc = document.getElementById("font-inc");
    if (dec) {
      dec.addEventListener("click", function () {
        applyFontSize(STORAGE.getFontSize() - 1);
      });
    }
    if (inc) {
      inc.addEventListener("click", function () {
        applyFontSize(STORAGE.getFontSize() + 1);
      });
    }
  }

  /* ---------- Focus Mode ---------- */
  function applyFocusMode(enabled) {
    document.body.classList.toggle("focus-mode", !!enabled);
    STORAGE.setFocus(!!enabled);
    const btn = document.getElementById("focus-toggle");
    if (btn) {
      btn.classList.toggle("active-mode", !!enabled);
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    }
  }

  function initFocusToggle() {
    applyFocusMode(STORAGE.getFocus());
    const btn = document.getElementById("focus-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        applyFocusMode(!document.body.classList.contains("focus-mode"));
      });
    }
  }

  /* ---------- Mobile Navigation Drawer & Sidebar ---------- */
  function initMobileSidebar() {
    const btn = document.getElementById("mobile-menu-btn");
    if (!btn) return;
    const sidebar = document.getElementById("sidebar");
    const navLinks = Array.from(document.querySelectorAll(".topbar .nav-links a"));
    const isRoot = document.body && document.body.dataset.isRoot === "true";
    const sitePrefix = isRoot ? "./site/" : "./";

    function buildPrimaryLinksHtml() {
      return navLinks
        .map(function (a) {
          const href = escapeHtml(a.getAttribute("href") || "#");
          const cls = a.classList.contains("active") ? "nav-pill active" : "nav-pill";
          return '<a class="' + cls + '" href="' + href + '">' + escapeHtml(a.textContent.trim()) + "</a>";
        })
        .join("");
    }

    if (sidebar) {
      if (navLinks.length && !sidebar.querySelector(".mobile-primary-nav")) {
        const navWrap = document.createElement("div");
        navWrap.className = "mobile-primary-nav";
        navWrap.innerHTML =
          '<div class="sidebar-title">Pages</div>' +
          '<div class="mobile-drawer-links">' + buildPrimaryLinksHtml() + "</div>";
        sidebar.insertBefore(navWrap, sidebar.firstChild);
      }

      btn.setAttribute("aria-expanded", "false");
      const closeSidebar = function () {
        sidebar.classList.remove("mobile-open");
        btn.setAttribute("aria-expanded", "false");
      };

      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        const open = sidebar.classList.toggle("mobile-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });

      sidebar.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", closeSidebar);
      });

      document.addEventListener("click", function (e) {
        if (sidebar.classList.contains("mobile-open") && !sidebar.contains(e.target) && e.target !== btn) {
          closeSidebar();
        }
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && sidebar.classList.contains("mobile-open")) {
          closeSidebar();
        }
      });
      return;
    }

    // Non-chapter pages (index, practice, diagrams, scientists): create universal mobile drawer
    btn.textContent = "☰ Menu";
    btn.setAttribute("aria-label", "Toggle navigation menu");
    btn.setAttribute("aria-expanded", "false");

    const topbar = document.querySelector(".topbar");
    if (!topbar) return;

    const drawer = document.createElement("nav");
    drawer.id = "mobile-nav-drawer";
    drawer.className = "mobile-nav-drawer";
    drawer.setAttribute("aria-label", "Mobile navigation");

    const phaseLinksHtml = Object.keys(PHASE_SLUGS)
      .map(function (num) {
        const slug = PHASE_SLUGS[num];
        const label = slug.replace(/^(\d+)-/, "$1. ").replace(/-/g, " ");
        const title = label.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
        return '<a class="sidebar-link" href="' + escapeHtml(sitePrefix + slug + ".html") + '"><span>' + escapeHtml(title) + "</span></a>";
      })
      .join("");

    drawer.innerHTML =
      '<div class="sidebar-title">Pages</div>' +
      '<div class="mobile-drawer-links">' + buildPrimaryLinksHtml() + "</div>" +
      '<div class="sidebar-title">Study Chapters (1–12)</div>' +
      '<div class="mobile-drawer-phases">' + phaseLinksHtml + "</div>";

    topbar.insertAdjacentElement("afterend", drawer);

    const closeDrawer = function () {
      drawer.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    };

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      const open = drawer.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeDrawer);
    });

    document.addEventListener("click", function (e) {
      if (drawer.classList.contains("open") && !drawer.contains(e.target) && e.target !== btn) {
        closeDrawer();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) {
        closeDrawer();
      }
    });
  }

  /* ---------- Tablet/Mobile Collapsible Page TOC ---------- */
  function initMobileToc() {
    const headerBar = document.querySelector(".doc-main .doc-header-bar");
    const desktopList = document.querySelector(".toc-rail .toc-list");
    if (!headerBar || !desktopList || document.querySelector(".mobile-toc-box")) return;

    const details = document.createElement("details");
    details.className = "mobile-toc-box";
    details.innerHTML = '<summary>On This Page</summary><div class="mobile-toc-body"></div>';
    const clonedList = desktopList.cloneNode(true);
    details.querySelector(".mobile-toc-body").appendChild(clonedList);

    clonedList.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        details.open = false;
      });
    });

    headerBar.insertAdjacentElement("afterend", details);
  }

  /* ---------- Reading Progress & TOC Scroll Spy ---------- */
  function initReadProgressAndToc() {
    const bar = document.getElementById("read-progress");
    const tocLinks = Array.from(document.querySelectorAll(".toc-list a"));
    const headings = tocLinks
      .map(function (a) {
        const href = a.getAttribute("href") || "";
        if (!href.startsWith("#")) return null;
        return document.getElementById(href.slice(1));
      })
      .filter(Boolean);

    function onScroll() {
      if (bar) {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        bar.style.width = pct.toFixed(1) + "%";
      }
      if (headings.length && tocLinks.length) {
        let activeId = headings[0].id;
        const offset = 110;
        for (let i = 0; i < headings.length; i++) {
          if (headings[i].getBoundingClientRect().top <= offset) {
            activeId = headings[i].id;
          }
        }
        tocLinks.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("href") === "#" + activeId);
        });
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Code Copy Buttons ---------- */
  function initCopyButtons() {
    document.addEventListener("click", function (e) {
      const btn = e.target.closest(".copy-btn");
      if (!btn) return;
      const wrap = btn.closest(".code-wrap");
      const codeEl = wrap ? wrap.querySelector("pre code") : null;
      if (!codeEl) return;
      const text = codeEl.innerText || codeEl.textContent || "";
      const finish = function () {
        const orig = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(function () { btn.textContent = orig; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(finish).catch(function () {
          fallbackCopy(text);
          finish();
        });
      } else {
        fallbackCopy(text);
        finish();
      }
    });
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(ta);
  }

  /* ---------- Phase Completion & Dashboard KPIs ---------- */
  function updatePhaseUI() {
    const done = new Set(STORAGE.getCompletedPhases().map(Number));

    document.querySelectorAll("[data-phase-dot]").forEach(function (dot) {
      const p = Number(dot.getAttribute("data-phase-dot"));
      dot.classList.toggle("done", done.has(p));
    });

    document.querySelectorAll("[data-toggle-phase]").forEach(function (btn) {
      const p = Number(btn.getAttribute("data-toggle-phase"));
      const isDone = done.has(p);
      btn.classList.toggle("completed", isDone);
      btn.textContent = isDone ? "Completed ✓" : "Mark Complete";
    });

    // Dashboard KPI elements
    const phasesEl = document.getElementById("stat-phases-done");
    if (phasesEl) {
      const count = done.size;
      phasesEl.textContent = count + " / " + TOTAL_PHASES;
      const bar = document.getElementById("bar-phases-done");
      if (bar) bar.style.width = ((count / TOTAL_PHASES) * 100).toFixed(1) + "%";
    }

    const mcqsEl = document.getElementById("stat-mcqs-done");
    if (mcqsEl) {
      const totalMcqs = Number(mcqsEl.getAttribute("data-total")) || (window.MPP_MCQS ? window.MPP_MCQS.length : 700);
      const answers = STORAGE.getMcqAnswers();
      const answeredCount = Object.keys(answers).length;
      mcqsEl.textContent = answeredCount + " / " + totalMcqs;
      const bar = document.getElementById("bar-mcqs-done");
      if (bar && totalMcqs > 0) bar.style.width = ((answeredCount / totalMcqs) * 100).toFixed(1) + "%";
    }

    const iqEl = document.getElementById("stat-iq-done");
    if (iqEl) {
      const totalIq = Number(iqEl.getAttribute("data-total")) || (window.MPP_IQS ? window.MPP_IQS.length : 60);
      const iqDone = STORAGE.getIqMastered().length;
      iqEl.textContent = iqDone + " / " + totalIq;
      const bar = document.getElementById("bar-iq-done");
      if (bar && totalIq > 0) bar.style.width = ((iqDone / totalIq) * 100).toFixed(1) + "%";
    }

    const accEl = document.getElementById("stat-accuracy");
    if (accEl) {
      const answers = STORAGE.getMcqAnswers();
      const mcqs = window.MPP_MCQS || [];
      const byId = {};
      mcqs.forEach(function (q) { byId[q.id] = q; });
      let attempted = 0;
      let correct = 0;
      Object.keys(answers).forEach(function (id) {
        if (byId[id]) {
          attempted++;
          if (Number(answers[id]) === Number(byId[id].answer)) correct++;
        }
      });
      const pct = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
      accEl.textContent = attempted > 0 ? pct + "% (" + correct + "/" + attempted + ")" : "0% (0/0)";
      const bar = document.getElementById("bar-accuracy");
      if (bar) bar.style.width = pct + "%";
    }
  }

  function initPhaseCompletion() {
    document.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-toggle-phase]");
      if (!btn) return;
      const phaseNum = Number(btn.getAttribute("data-toggle-phase"));
      if (!phaseNum) return;
      const current = new Set(STORAGE.getCompletedPhases().map(Number));
      if (current.has(phaseNum)) current.delete(phaseNum);
      else current.add(phaseNum);
      STORAGE.setCompletedPhases(Array.from(current).sort(function (a, b) { return a - b; }));
      updatePhaseUI();
    });
    updatePhaseUI();
  }

  /* ---------- Global Quick Search (Ctrl+K / "/") ---------- */
  function initQuickSearch() {
    const backdrop = document.getElementById("search-modal-backdrop");
    const openBtn = document.getElementById("search-open-btn");
    const input = document.getElementById("search-modal-input");
    const resultsBox = document.getElementById("search-modal-results");
    if (!backdrop || !input || !resultsBox) return;

    const isRoot = document.body.dataset.isRoot === "true";
    const indexData = Array.isArray(window.MPP_SEARCH_INDEX) ? window.MPP_SEARCH_INDEX : [];
    let selectedIdx = 0;

    function renderResults(query) {
      const q = (query || "").trim().toLowerCase();
      const matches = q
        ? indexData.filter(function (item) {
            return (
              item.title.toLowerCase().includes(q) ||
              item.phase.toLowerCase().includes(q) ||
              (item.keywords && item.keywords.toLowerCase().includes(q))
            );
          }).slice(0, 40)
        : indexData.slice(0, 24);

      if (!matches.length) {
        resultsBox.innerHTML = '<div class="search-result-item"><div class="search-result-title">No matching topics or MCQs found.</div></div>';
        return;
      }

      selectedIdx = Math.min(selectedIdx, matches.length - 1);
      if (selectedIdx < 0) selectedIdx = 0;

      resultsBox.innerHTML = matches
        .map(function (m, i) {
          const href = isRoot ? m.rootHref : m.siteHref;
          const cls = "search-result-item" + (i === selectedIdx ? " selected" : "");
          return (
            '<a class="' + cls + '" href="' + escapeHtml(href) + '">' +
            '<div class="search-result-title">' + escapeHtml(m.title) + "</div>" +
            '<div class="search-result-phase">' + escapeHtml(m.phase) + "</div>" +
            "</a>"
          );
        })
        .join("");

      resultsBox.querySelectorAll("a.search-result-item").forEach(function (a) {
        a.addEventListener("click", function () {
          closeModal();
        });
      });
    }

    function openModal() {
      backdrop.classList.add("open");
      selectedIdx = 0;
      renderResults(input.value);
      setTimeout(function () { input.focus(); input.select(); }, 20);
    }

    function closeModal() {
      backdrop.classList.remove("open");
    }

    if (openBtn) openBtn.addEventListener("click", openModal);

    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal();
    });

    input.addEventListener("input", function () {
      selectedIdx = 0;
      renderResults(input.value);
    });

    input.addEventListener("keydown", function (e) {
      const items = resultsBox.querySelectorAll("a.search-result-item");
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (items.length) {
          selectedIdx = (selectedIdx + 1) % items.length;
          renderResults(input.value);
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (items.length) {
          selectedIdx = (selectedIdx - 1 + items.length) % items.length;
          renderResults(input.value);
        }
      } else if (e.key === "Enter") {
        if (items[selectedIdx]) {
          e.preventDefault();
          items[selectedIdx].click();
        }
      } else if (e.key === "Escape") {
        closeModal();
      }
    });

    document.addEventListener("keydown", function (e) {
      const tag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "textarea" || tag === "select";

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (backdrop.classList.contains("open")) closeModal();
        else openModal();
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        openModal();
      } else if ((e.key === "f" || e.key === "F") && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const focusBtn = document.getElementById("focus-toggle");
        if (focusBtn) {
          e.preventDefault();
          applyFocusMode(!document.body.classList.contains("focus-mode"));
        }
      } else if (e.key === "Escape" && backdrop.classList.contains("open")) {
        closeModal();
      }
    });
  }

  /* ---------- MCQ Card Renderer (Shared by Chapters & Practice Bank) ---------- */
  const LETTERS = ["A", "B", "C", "D"];

  function renderMcqCard(q, opts) {
    opts = opts || {};
    const answers = STORAGE.getMcqAnswers();
    const bookmarks = new Set(STORAGE.getBookmarks());
    const savedPick = answers.hasOwnProperty(q.id) ? Number(answers[q.id]) : null;
    const isBookmarked = bookmarks.has(q.id);

    const card = document.createElement("div");
    card.className = "mcq-card";
    card.dataset.mcqId = q.id;

    let badgesHtml =
      '<span class="mcq-id-badge">' + escapeHtml(q.id) + "</span>" +
      '<span class="diff-badge diff-' + escapeHtml(q.difficulty) + '">' + escapeHtml(q.difficulty) + "</span>";
    if (opts.showTopicBadge && q.topicTitle) {
      badgesHtml += '<span class="topic-badge">' + escapeHtml(q.topicTitle) + "</span>";
    }

    const optionsHtml = q.options
      .map(function (optText, idx) {
        let cls = "mcq-opt-btn";
        if (savedPick !== null && savedPick === idx) {
          cls += idx === q.answer ? " opt-correct" : " opt-wrong";
        }
        return (
          '<button type="button" class="' + cls + '" data-opt-index="' + idx + '">' +
          '<span class="mcq-opt-letter">' + LETTERS[idx] + ".</span>" +
          "<span>" + formatRichText(optText) + "</span>" +
          "</button>"
        );
      })
      .join("");

    let feedbackText = "";
    let feedbackCls = "mcq-feedback";
    if (savedPick !== null) {
      if (savedPick === q.answer) {
        feedbackText = "Correct! Click Reveal to view explanation.";
        feedbackCls += " ok";
      } else {
        feedbackText = "Incorrect — try another option or reveal answer.";
        feedbackCls += " bad";
      }
    }

    card.innerHTML =
      '<div class="mcq-card-top">' +
      '<div class="mcq-badges">' + badgesHtml + "</div>" +
      '<button type="button" class="bookmark-btn' + (isBookmarked ? " bookmarked" : "") + '">' +
      (isBookmarked ? "★ Saved" : "☆ Bookmark") +
      "</button>" +
      "</div>" +
      '<div class="mcq-stem">' + formatRichText(q.question) + "</div>" +
      '<div class="mcq-options">' + optionsHtml + "</div>" +
      '<div class="mcq-actions">' +
      '<button type="button" class="reveal-btn">Reveal Answer &amp; Explanation</button>' +
      '<button type="button" class="reset-btn">Reset</button>' +
      '<span class="' + feedbackCls + '">' + escapeHtml(feedbackText) + "</span>" +
      "</div>" +
      '<div class="solution-box" style="display: none;">' +
      "<strong>Correct Answer (" + LETTERS[q.answer] + "):</strong> " + formatRichText(q.options[q.answer]) +
      "<br><br><strong>Explanation:</strong> " + formatRichText(q.explanation) +
      "</div>";

    const optButtons = Array.from(card.querySelectorAll(".mcq-opt-btn"));
    const revealBtn = card.querySelector(".reveal-btn");
    const resetBtn = card.querySelector(".reset-btn");
    const bookmarkBtn = card.querySelector(".bookmark-btn");
    const feedbackEl = card.querySelector(".mcq-feedback");
    const solBox = card.querySelector(".solution-box");

    // Clicking an option: wrong pick NEVER spoils correct answer!
    optButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const picked = Number(btn.dataset.optIndex);
        const map = STORAGE.getMcqAnswers();
        map[q.id] = picked;
        STORAGE.setMcqAnswers(map);

        optButtons.forEach(function (b) {
          b.classList.remove("opt-wrong", "opt-correct");
        });

        if (picked === q.answer) {
          btn.classList.add("opt-correct");
          feedbackEl.textContent = "Correct! Click Reveal to view explanation.";
          feedbackEl.className = "mcq-feedback ok";
        } else {
          btn.classList.add("opt-wrong");
          feedbackEl.textContent = "Incorrect — try another option or reveal answer.";
          feedbackEl.className = "mcq-feedback bad";
        }
        updatePhaseUI();
        if (typeof opts.onAnswerChange === "function") opts.onAnswerChange();
      });
    });

    // Reveal / Hide Answer & Explanation
    revealBtn.addEventListener("click", function () {
      const showing = solBox.style.display === "block";
      if (showing) {
        solBox.style.display = "none";
        revealBtn.textContent = "Reveal Answer & Explanation";
      } else {
        solBox.style.display = "block";
        revealBtn.textContent = "Hide Explanation";
        optButtons.forEach(function (b) {
          if (Number(b.dataset.optIndex) === q.answer) {
            b.classList.add("opt-correct");
          }
        });
      }
    });

    // Reset question state
    resetBtn.addEventListener("click", function () {
      const map = STORAGE.getMcqAnswers();
      delete map[q.id];
      STORAGE.setMcqAnswers(map);
      optButtons.forEach(function (b) {
        b.classList.remove("opt-wrong", "opt-correct");
      });
      solBox.style.display = "none";
      revealBtn.textContent = "Reveal Answer & Explanation";
      feedbackEl.textContent = "";
      feedbackEl.className = "mcq-feedback";
      updatePhaseUI();
      if (typeof opts.onAnswerChange === "function") opts.onAnswerChange();
    });

    // Bookmark toggle
    bookmarkBtn.addEventListener("click", function () {
      const set = new Set(STORAGE.getBookmarks());
      if (set.has(q.id)) {
        set.delete(q.id);
        bookmarkBtn.classList.remove("bookmarked");
        bookmarkBtn.textContent = "☆ Bookmark";
      } else {
        set.add(q.id);
        bookmarkBtn.classList.add("bookmarked");
        bookmarkBtn.textContent = "★ Saved";
      }
      STORAGE.setBookmarks(Array.from(set));
      if (typeof opts.onAnswerChange === "function") opts.onAnswerChange();
    });

    return card;
  }

  /* ---------- Chapter Inline Topic MCQs (Collapsed by Default) ---------- */
  function initTopicMcqs() {
    const sections = Array.from(document.querySelectorAll(".topic-mcq-section[data-mcq-topic]"));
    if (!sections.length) return;
    const allMcqs = Array.isArray(window.MPP_MCQS) ? window.MPP_MCQS : [];
    const byTopic = {};
    allMcqs.forEach(function (q) {
      const tid = String(q.topicId);
      if (!byTopic[tid]) byTopic[tid] = [];
      byTopic[tid].push(q);
    });

    const controllers = {};

    sections.forEach(function (sec) {
      const topicId = String(sec.getAttribute("data-mcq-topic"));
      const topicTitle = sec.getAttribute("data-mcq-title") || ("Topic " + topicId);
      const questions = byTopic[topicId] || [];
      const count = questions.length;

      const wrap = document.createElement("div");
      wrap.className = "mcq-collapse-card";
      wrap.innerHTML =
        '<div class="mcq-collapse-header">' +
        '<div class="mcq-collapse-meta">' +
        '<div class="mcq-collapse-title">Practice Check: ' + escapeHtml(topicTitle) + "</div>" +
        '<div class="mcq-collapse-sub">' + count + " exam-ready MCQs · Answers &amp; explanations hidden until clicked</div>" +
        "</div>" +
        '<button type="button" class="mcq-toggle-btn" aria-expanded="false">Click to Reveal ' + count + " MCQs</button>" +
        "</div>" +
        '<div class="mcq-collapse-body"><div class="mcq-list"></div></div>';

      sec.innerHTML = "";
      sec.appendChild(wrap);

      const toggleBtn = wrap.querySelector(".mcq-toggle-btn");
      const listEl = wrap.querySelector(".mcq-list");
      let rendered = false;

      function setExpanded(expand) {
        if (expand && !rendered) {
          questions.forEach(function (q) {
            listEl.appendChild(renderMcqCard(q, { showTopicBadge: false }));
          });
          rendered = true;
        }
        wrap.classList.toggle("expanded", !!expand);
        toggleBtn.setAttribute("aria-expanded", expand ? "true" : "false");
        toggleBtn.textContent = expand ? "Collapse " + count + " MCQs" : "Click to Reveal " + count + " MCQs";
      }

      toggleBtn.addEventListener("click", function () {
        setExpanded(!wrap.classList.contains("expanded"));
      });

      controllers[sec.id] = { sec: sec, setExpanded: setExpanded };
    });

    function handleHashTarget() {
      const hash = window.location.hash ? window.location.hash.slice(1) : "";
      if (!hash) return;
      if (controllers[hash]) {
        controllers[hash].setExpanded(true);
        setTimeout(function () {
          controllers[hash].sec.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 40);
      }
      const targetEl = document.getElementById(hash);
      if (targetEl) {
        const detailsEl = targetEl.closest("details");
        if (detailsEl) detailsEl.open = true;
      }
    }

    window.addEventListener("hashchange", handleHashTarget);
    handleHashTarget();
  }

  /* ---------- Auto-Open Collapsible <details> for Hash Anchors ---------- */
  function initHashDetailsOpen() {
    function openDetailsForHash() {
      const hash = window.location.hash ? window.location.hash.slice(1) : "";
      if (!hash) return;
      const el = document.getElementById(hash);
      if (!el) return;
      const d = el.tagName.toLowerCase() === "details" ? el : el.closest("details");
      if (d) d.open = true;
    }
    window.addEventListener("hashchange", openDetailsForHash);
    openDetailsForHash();
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initThemePicker();
    initFontControls();
    initFocusToggle();
    initMobileSidebar();
    initMobileToc();
    initReadProgressAndToc();
    initCopyButtons();
    initPhaseCompletion();
    initQuickSearch();
    initTopicMcqs();
    initHashDetailsOpen();
  });

  window.MPP_STORAGE = STORAGE;
  window.MPP_UI = {
    TOTAL_PHASES: TOTAL_PHASES,
    PHASE_SLUGS: PHASE_SLUGS,
    THEMES: THEMES,
    escapeHtml: escapeHtml,
    formatRichText: formatRichText,
    renderMcqCard: renderMcqCard,
    updatePhaseUI: updatePhaseUI
  };
})();
