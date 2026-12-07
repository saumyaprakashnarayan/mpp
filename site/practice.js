/* ==========================================================================
   Management Principles & Practices Mastery — Standalone Practice Bank Engine
   Consumes window.MPP_MCQS, window.MPP_IQS, window.MPP_STORAGE, window.MPP_UI
   ========================================================================== */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const mount = document.getElementById("practice-results");
    if (!mount) return;

    const STORAGE = window.MPP_STORAGE;
    const UI = window.MPP_UI;
    const MCQS = Array.isArray(window.MPP_MCQS) ? window.MPP_MCQS : [];
    const IQS = Array.isArray(window.MPP_IQS) ? window.MPP_IQS : [];

    const tabMcqBtn = document.getElementById("tab-mcq");
    const tabIqBtn = document.getElementById("tab-iq");
    const filterPhase = document.getElementById("filter-phase");
    const filterTopic = document.getElementById("filter-topic");
    const filterDiff = document.getElementById("filter-difficulty");
    const filterStatus = document.getElementById("filter-status");
    const filterSearch = document.getElementById("filter-search");
    const shuffleBtn = document.getElementById("shuffle-btn");
    const resetAllBtn = document.getElementById("reset-progress-btn");
    const statsStrip = document.getElementById("practice-stats-strip");

    let activeTab = "mcq";
    let shuffledOrder = null;

    // Populate #filter-topic dynamically sorted by numeric/natural topicId
    function populateTopics(selectedPhase) {
      const seen = new Map();
      MCQS.forEach(function (q) {
        if (selectedPhase !== "all" && String(q.phaseNum) !== String(selectedPhase)) return;
        const tid = String(q.topicId);
        if (!seen.has(tid)) seen.set(tid, q.topicTitle);
      });
      const sorted = Array.from(seen.entries()).sort(function (a, b) {
        const na = parseInt(a[0], 10);
        const nb = parseInt(b[0], 10);
        if (!isNaN(na) && !isNaN(nb)) return na - nb;
        return a[0].localeCompare(b[0]);
      });
      const prev = filterTopic.value;
      filterTopic.innerHTML = '<option value="all">All Topics (' + sorted.length + ")</option>";
      sorted.forEach(function (pair) {
        const opt = document.createElement("option");
        opt.setAttribute("value", pair[0]);
        opt.value = pair[0];
        opt.textContent = pair[1];
        filterTopic.appendChild(opt);
      });
      if (Array.from(filterTopic.options).some(function (o) { return o.value === prev; })) {
        filterTopic.value = prev;
      }
    }

    // Apply URL query parameters (?phase=X&topic=Y&tab=iq)
    const params = new URLSearchParams(window.location.search);
    if (params.get("phase") && Array.from(filterPhase.options).some(function (o) { return o.value === params.get("phase"); })) {
      filterPhase.value = params.get("phase");
    }
    populateTopics(filterPhase.value);
    if (params.get("topic") && Array.from(filterTopic.options).some(function (o) { return o.value === params.get("topic"); })) {
      filterTopic.value = params.get("topic");
    }
    if (params.get("tab") === "iq") {
      activeTab = "iq";
    }

    function updateTabsUI() {
      tabMcqBtn.classList.toggle("active", activeTab === "mcq");
      tabIqBtn.classList.toggle("active", activeTab === "iq");
      filterTopic.disabled = activeTab === "iq";
      shuffleBtn.style.display = activeTab === "mcq" ? "" : "none";
    }

    function renderStats(filteredList) {
      const answers = STORAGE.getMcqAnswers();
      const iqDone = new Set(STORAGE.getIqMastered());
      const bookmarks = new Set(STORAGE.getBookmarks());

      if (activeTab === "mcq") {
        let answered = 0;
        let correct = 0;
        filteredList.forEach(function (q) {
          if (answers.hasOwnProperty(q.id)) {
            answered++;
            if (Number(answers[q.id]) === Number(q.answer)) correct++;
          }
        });
        statsStrip.innerHTML =
          '<span class="stat-chip">Showing: ' + filteredList.length + " / " + MCQS.length + " MCQs</span>" +
          '<span class="stat-chip">Answered: ' + answered + "</span>" +
          '<span class="stat-chip">Correct: ' + correct + "</span>" +
          '<span class="stat-chip">Bookmarked: ' + bookmarks.size + "</span>";
      } else {
        const masteredCount = filteredList.filter(function (q) { return iqDone.has(q.id); }).length;
        statsStrip.innerHTML =
          '<span class="stat-chip">Showing: ' + filteredList.length + " / " + IQS.length + " Exam &amp; Viva Qs</span>" +
          '<span class="stat-chip">Mastered: ' + masteredCount + "</span>" +
          '<span class="stat-chip">Bookmarked: ' + bookmarks.size + "</span>";
      }
    }

    function render() {
      updateTabsUI();
      const phaseVal = filterPhase.value;
      const topicVal = filterTopic.value;
      const diffVal = filterDiff.value;
      const statusVal = filterStatus.value;
      const searchVal = (filterSearch.value || "").trim().toLowerCase();

      const answers = STORAGE.getMcqAnswers();
      const iqDone = new Set(STORAGE.getIqMastered());
      const bookmarks = new Set(STORAGE.getBookmarks());

      mount.innerHTML = "";

      if (activeTab === "mcq") {
        let items = shuffledOrder ? shuffledOrder.slice() : MCQS.slice();
        items = items.filter(function (q) {
          if (phaseVal !== "all" && String(q.phaseNum) !== String(phaseVal)) return false;
          if (topicVal !== "all" && String(q.topicId) !== String(topicVal)) return false;
          if (diffVal !== "all" && q.difficulty !== diffVal) return false;
          const isAns = answers.hasOwnProperty(q.id);
          const isRight = isAns && Number(answers[q.id]) === Number(q.answer);
          if (statusVal === "unanswered" && isAns) return false;
          if (statusVal === "answered" && !isAns) return false;
          if (statusVal === "wrong" && (!isAns || isRight)) return false;
          if (statusVal === "bookmarked" && !bookmarks.has(q.id)) return false;
          if (searchVal) {
            const hay = (q.id + " " + q.question + " " + q.topicTitle + " " + q.options.join(" ")).toLowerCase();
            if (!hay.includes(searchVal)) return false;
          }
          return true;
        });

        renderStats(items);

        if (!items.length) {
          mount.innerHTML = '<div class="worked-card"><p>No MCQs match the active filters. Try clearing one of the filters.</p></div>';
          return;
        }

        const frag = document.createDocumentFragment();
        items.forEach(function (q) {
          frag.appendChild(
            UI.renderMcqCard(q, {
              showTopicBadge: true,
              onAnswerChange: function () { renderStats(items); }
            })
          );
        });
        mount.appendChild(frag);
      } else {
        const items = IQS.filter(function (q) {
          if (phaseVal !== "all" && String(q.phaseNum) !== String(phaseVal)) return false;
          if (diffVal !== "all" && q.difficulty !== diffVal) return false;
          const mastered = iqDone.has(q.id);
          if (statusVal === "unanswered" && mastered) return false;
          if (statusVal === "answered" && !mastered) return false;
          if (statusVal === "bookmarked" && !bookmarks.has(q.id)) return false;
          if (searchVal) {
            const hay = (q.id + " " + q.question + " " + q.answer + " " + q.phase).toLowerCase();
            if (!hay.includes(searchVal)) return false;
          }
          return true;
        });

        renderStats(items);

        if (!items.length) {
          mount.innerHTML = '<div class="worked-card"><p>No Interview / Exam Questions match the active filters.</p></div>';
          return;
        }

        const frag = document.createDocumentFragment();
        items.forEach(function (iq) {
          const card = document.createElement("div");
          const isMastered = iqDone.has(iq.id);
          const isBookmarked = bookmarks.has(iq.id);
          card.className = "iq-card";
          card.innerHTML =
            '<div class="mcq-card-top">' +
            '<div class="mcq-badges">' +
            '<span class="mcq-id-badge">' + UI.escapeHtml(iq.id) + "</span>" +
            '<span class="diff-badge diff-' + UI.escapeHtml(iq.difficulty) + '">' + UI.escapeHtml(iq.difficulty) + "</span>" +
            '<span class="topic-badge">' + UI.escapeHtml(iq.phase) + "</span>" +
            "</div>" +
            '<div style="display:flex;gap:0.4rem;">' +
            '<button type="button" class="bookmark-btn' + (isBookmarked ? " bookmarked" : "") + '">' + (isBookmarked ? "★ Saved" : "☆ Bookmark") + "</button>" +
            '<button type="button" class="phase-toggle-btn' + (isMastered ? " completed" : "") + '">' + (isMastered ? "Mastered ✓" : "Mark Mastered") + "</button>" +
            "</div>" +
            "</div>" +
            '<div class="mcq-stem">' + UI.formatRichText(iq.question) + "</div>" +
            '<div class="mcq-actions">' +
            '<button type="button" class="reveal-btn">Reveal Model Answer</button>' +
            "</div>" +
            '<div class="iq-answer">' + UI.formatRichText(iq.answer) + "</div>";

          const revBtn = card.querySelector(".reveal-btn");
          const masterBtn = card.querySelector(".phase-toggle-btn");
          const bkmBtn = card.querySelector(".bookmark-btn");

          revBtn.addEventListener("click", function () {
            const open = card.classList.toggle("open");
            revBtn.textContent = open ? "Hide Model Answer" : "Reveal Model Answer";
          });

          masterBtn.addEventListener("click", function () {
            const set = new Set(STORAGE.getIqMastered());
            if (set.has(iq.id)) {
              set.delete(iq.id);
              masterBtn.classList.remove("completed");
              masterBtn.textContent = "Mark Mastered";
            } else {
              set.add(iq.id);
              masterBtn.classList.add("completed");
              masterBtn.textContent = "Mastered ✓";
            }
            STORAGE.setIqMastered(Array.from(set));
            UI.updatePhaseUI();
            renderStats(items);
          });

          bkmBtn.addEventListener("click", function () {
            const set = new Set(STORAGE.getBookmarks());
            if (set.has(iq.id)) {
              set.delete(iq.id);
              bkmBtn.classList.remove("bookmarked");
              bkmBtn.textContent = "☆ Bookmark";
            } else {
              set.add(iq.id);
              bkmBtn.classList.add("bookmarked");
              bkmBtn.textContent = "★ Saved";
            }
            STORAGE.setBookmarks(Array.from(set));
            renderStats(items);
          });

          frag.appendChild(card);
        });
        mount.appendChild(frag);
      }
    }

    tabMcqBtn.addEventListener("click", function () { activeTab = "mcq"; render(); });
    tabIqBtn.addEventListener("click", function () { activeTab = "iq"; render(); });

    filterPhase.addEventListener("change", function () {
      populateTopics(filterPhase.value);
      filterTopic.value = "all";
      render();
    });
    filterTopic.addEventListener("change", render);
    filterDiff.addEventListener("change", render);
    filterStatus.addEventListener("change", render);
    filterSearch.addEventListener("input", render);

    shuffleBtn.addEventListener("click", function () {
      shuffledOrder = MCQS.slice();
      for (let i = shuffledOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = shuffledOrder[i];
        shuffledOrder[i] = shuffledOrder[j];
        shuffledOrder[j] = tmp;
      }
      render();
    });

    resetAllBtn.addEventListener("click", function () {
      if (!window.confirm("Reset all saved MCQ answers, mastered Q&As, and bookmarks?")) return;
      STORAGE.setMcqAnswers({});
      STORAGE.setIqMastered([]);
      STORAGE.setBookmarks([]);
      shuffledOrder = null;
      UI.updatePhaseUI();
      render();
    });

    render();
  });
})();
