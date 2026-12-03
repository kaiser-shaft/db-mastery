/* ==================== ОБЩИЙ ДВИЖОК ПРЕЗЕНТАЦИЙ (МОДУЛИ 1–6) ==================== */
(function () {
  "use strict";

  /* ==================== 1. УНИВЕРСАЛЬНЫЙ ПОДСВЕТЧИК (МОДУЛИ 1–6, ZERO CDN) ==================== */
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  const SQL_REGEX = /(--[^\n]*)|('(?:''|[^'])*')|(\\(?:dt|l\+|l|dn|timing|pset|d|c|q))(?=\s|$)|\b(SELECT|FROM|WHERE|ORDER|BY|ASC|DESC|NULLS|FIRST|LAST|LIMIT|OFFSET|DISTINCT|AS|CREATE|ALTER|DROP|TRUNCATE|TABLE|INDEX|VIEW|MATERIALIZED|REFRESH|PARTITION|USING|INSERT|INTO|VALUES|UPDATE|SET|DELETE|RETURNING|ON|CONFLICT|DO|NOTHING|PRIMARY|FOREIGN|KEY|REFERENCES|UNIQUE|CHECK|NOT|NULL|TRUE|FALSE|DEFAULT|GENERATED|ALWAYS|IDENTITY|CASCADE|RESTRICT|JOIN|INNER|LEFT|RIGHT|FULL|CROSS|UNION|ALL|GROUP|HAVING|CASE|WHEN|THEN|ELSE|END|WITH|RECURSIVE|OVER|WINDOW|EXPLAIN|ANALYZE|BUFFERS|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|ISOLATION|LEVEL|FOR|SHARE|VACUUM|PUBLICATION|SUBSCRIPTION|SHOW|IF|EXISTS|AND|OR|IN|BETWEEN|LIKE|ILIKE|IS|ENGINE|SETTINGS|ADD|COLUMN|CONSTRAINT|FILTER|SYSTEM|EXTENSION|EXCLUDED|START|TRANSACTION|RELEASE|TO|READ|UNCOMMITTED|COMMITTED|REPEATABLE|SERIALIZABLE|NO|NOWAIT|SKIP|LOCKED|LOCK|FREEZE|VERBOSE|INNODB|AUTOCOMMIT|TEMP|SCHEMA|REPLACE|INTERVAL|YEAR|QUARTER|MONTH|ISODOW|FINAL|FORMAT|RANGE|LIST|HASH|OF|DETACH|ATTACH|CONCURRENTLY|DATA|COSTS|OFF|ARRAY|CODEC|INDEXES|DAY|PROCEDURE|LANGUAGE|PLPGSQL|CALL)\b|\b(INTEGER|INT|BIGINT|SMALLINT|NUMERIC|DECIMAL|DOUBLE|PRECISION|FLOAT|TEXT|VARCHAR|CHAR|BOOLEAN|TIMESTAMPTZ|TIMESTAMP|DATE|JSONB|JSON|UUID|SERIAL|UInt64|String|Float64|DateTime|MergeTree|INTERVAL|REGNAMESPACE|BIGSERIAL|UInt32|Int32|Int64|LowCardinality|ReplacingMergeTree|SummingMergeTree|AggregatingMergeTree|REGCLASS|UInt16|Merge|Distributed|Delta|DoubleDelta|ZSTD|LZ4)\b|\b(COUNT|SUM|AVG|MIN|MAX|ROUND|COALESCE|NULLIF|ROW_NUMBER|RANK|DENSE_RANK|LAG|LEAD|NOW|CURRENT_DATE|CURRENT_USER|CURRENT_DATABASE|CURRENT_SCHEMA|UPPER|LOWER|LENGTH|DATE_TRUNC|EXTRACT|LPAD|TRIM|UNNEST|STRING_TO_ARRAY|STRING_AGG|GENERATE_SERIES|PG_RELATION_FILEPATH|PG_RELATION_SIZE|PG_SIZE_PRETTY|PG_RELATION_FILENODE|PG_CURRENT_XACT_ID|TXID_CURRENT|PG_SLEEP|PG_TOTAL_RELATION_SIZE|CURRENT_SETTING|REPEAT|PG_IS_IN_RECOVERY|PG_CURRENT_WAL_LSN|PG_LAST_WAL_REPLAY_LSN|PG_WAL_LSN_DIFF|PG_CREATE_PHYSICAL_REPLICATION_SLOT|PG_DROP_REPLICATION_SLOT|PG_RELOAD_CONF|TO_CHAR|toYYYYMM|addDays|toDate|toDateTime|arrayElement|concat|toString|numbers|formatReadableSize|uniqExact|quantile|multiIf|cityHash64|tuple|currentDatabase|MD5|CONCAT_WS|postgresql)\b|\b(\d+(?:\.\d+)?)\b/gi;

  const BASH_REGEX = /(#[^\n]*)|("(?:\\.|[^"])*"|'(?:[^'])*')|(\s--?[a-zA-Z0-9_-]+)|\b(docker|compose|up|down|ps|exec|start|stop|restart|logs|psql|mysql|clickhouse-client|pg_basebackup|pg_dump|pg_restore|pgbench|ls|cat)\b/g;

  const YAML_REGEX = /(#[^\n]*)|("(?:\\.|[^"])*"|'[^']*')|(^[ \t]*[a-zA-Z0-9_.-]+)(?=:)|\b(true|false|yes|no|null)\b|\b(\d+(?:\.\d+)?s?)\b/gm;

  function highlightCode(raw, lang) {
    const code = escapeHtml(raw);
    if (lang === "sql") {
      return code.replace(SQL_REGEX, (m, cmt, str, meta, kw, type, fn, num) => {
        if (cmt) return `<span class="tok-cmt">${cmt}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (meta) return `<span class="tok-meta">${meta}</span>`;
        if (kw) return `<span class="tok-kw">${kw}</span>`;
        if (type) return `<span class="tok-type">${type}</span>`;
        if (fn) return `<span class="tok-fn">${fn}</span>`;
        if (num) return `<span class="tok-num">${num}</span>`;
        return m;
      });
    }
    if (lang === "bash") {
      return code.replace(BASH_REGEX, (m, cmt, str, flag, cmd) => {
        if (cmt) return `<span class="tok-cmt">${cmt}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (flag) return `<span class="tok-flag">${flag}</span>`;
        if (cmd) return `<span class="tok-cmd">${cmd}</span>`;
        return m;
      });
    }
    if (lang === "yaml") {
      return code.replace(YAML_REGEX, (m, cmt, str, key, bool, num) => {
        if (cmt) return `<span class="tok-cmt">${cmt}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (key) return `<span class="tok-key">${key}</span>`;
        if (bool) return `<span class="tok-kw">${bool}</span>`;
        if (num) return `<span class="tok-num">${num}</span>`;
        return m;
      });
    }
    return code;
  }

  document.querySelectorAll("pre.code-pre").forEach((pre) => {
    const raw = pre.textContent.replace(/^\n+|\n+$/g, "");
    pre.dataset.raw = raw;
    const lang = (pre.dataset.lang || "sql").toLowerCase();
    pre.innerHTML = highlightCode(raw, lang);
  });

  /* ==================== 2. НАДЁЖНОЕ КОПИРОВАНИЕ (FILE:// READY) ==================== */
  function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise((resolve, reject) => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        document.body.removeChild(ta);
        resolve();
      } catch (err) {
        document.body.removeChild(ta);
        reject(err);
      }
    });
  }

  function flashButton(btn, successText) {
    const prev = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = prev;
    btn.textContent = successText;
    btn.classList.add("copied");
    clearTimeout(btn._timer);
    btn._timer = setTimeout(() => {
      btn.textContent = btn.dataset.origLabel || prev;
      btn.classList.remove("copied");
    }, 1800);
  }

  /* ==================== 3. ИНТЕРАКТИВНЫЕ ЭЛЕМЕНТЫ (SCOPED ВНУТРИ .slide) ==================== */
  function activateTab(card, target) {
    if (!card || !target) return;
    const slide = card.closest(".slide");
    const groupName = card.dataset.tabGroup || null;
    let activeTabBtn = null;

    card.querySelectorAll(".code-tab").forEach((t) => {
      const isMatch = t.dataset.tab === target;
      t.classList.toggle("active", isMatch);
      if (isMatch) activeTabBtn = t;
    });

    card.querySelectorAll(":scope > .tab-pane").forEach((p) => {
      p.classList.toggle("active", p.dataset.pane === target);
    });

    const langBadge = card.querySelector("[data-lang-badge]");
    if (langBadge && activeTabBtn && activeTabBtn.dataset.lang) {
      const l = activeTabBtn.dataset.lang.toLowerCase();
      langBadge.textContent = l.toUpperCase();
      langBadge.className = `lang-pill ${l}`;
    }

    if (slide && groupName) {
      slide.querySelectorAll(`.tab-sync-output[data-tab-group="${groupName}"]`).forEach((syncOut) => {
        syncOut.querySelectorAll(":scope > .tab-pane").forEach((op) => {
          op.classList.toggle("active", op.dataset.pane === target);
        });
      });
    }
  }

  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".code-tab");
    if (tab) {
      const card = tab.closest(".code-card");
      if (card) {
        activateTab(card, tab.dataset.tab);
        updateUI();
      }
      tab.blur();
      return;
    }

    const copyBtn = e.target.closest(".copy-code-btn");
    if (copyBtn) {
      const card = copyBtn.closest(".code-card");
      if (!card) return;
      const activePane = card.querySelector(".tab-pane.active");
      const pre = activePane ? activePane.querySelector("pre.code-pre") : card.querySelector("pre.code-pre");
      if (!pre) return;
      const rawText = pre.dataset.raw !== undefined ? pre.dataset.raw : pre.textContent;
      copyTextToClipboard(rawText).then(() => flashButton(copyBtn, "Скопировано ✓"));
      copyBtn.blur();
      return;
    }

    const quizOpt = e.target.closest(".quiz-opt");
    if (quizOpt && !quizOpt.disabled) {
      const wrap = quizOpt.closest("[data-quiz]");
      const options = wrap.querySelectorAll(".quiz-opt");
      const feedback = wrap.querySelector(".quiz-feedback");
      const explain = feedback ? (feedback.dataset.explain || "") : "";
      const isCorrect = quizOpt.dataset.correct === "true";

      options.forEach((o) => {
        o.disabled = true;
        if (o.dataset.correct === "true") o.classList.add("correct");
      });
      if (!isCorrect) quizOpt.classList.add("wrong");

      if (feedback) {
        feedback.className = `quiz-feedback show ${isCorrect ? "ok" : "fail"}`;
        feedback.innerHTML = `
          <div><strong>${isCorrect ? "✓ Верно!" : "✗ Не совсем."}</strong> ${explain}</div>
          <button type="button" class="quiz-reset-btn">Сбросить</button>
        `;
      }
      quizOpt.blur();
      return;
    }

    const resetBtn = e.target.closest(".quiz-reset-btn");
    if (resetBtn) {
      const wrap = resetBtn.closest("[data-quiz]");
      wrap.querySelectorAll(".quiz-opt").forEach((opt) => {
        opt.disabled = false;
        opt.classList.remove("correct", "wrong");
      });
      const feedback = wrap.querySelector(".quiz-feedback");
      if (feedback) {
        feedback.className = "quiz-feedback";
        feedback.innerHTML = "";
      }
      resetBtn.blur();
      return;
    }

    const solBtn = e.target.closest("[data-solution-btn]");
    if (solBtn) {
      const slide = solBtn.closest(".slide");
      const panel = slide ? slide.querySelector("[data-solution-panel]") : null;
      if (!panel) return;
      const open = panel.classList.toggle("open");
      solBtn.classList.toggle("open", open);
      solBtn.textContent = open ? "Скрыть решение" : "Показать решение";
      solBtn.blur();
      return;
    }
  });

  /* ==================== 4. МОДУЛЬНЫЙ ДВИЖОК УРОКОВ И СЛАЙДОВ ==================== */
  const groups = Array.from(document.querySelectorAll(".lesson-group"));
  const moduleNum = document.body.dataset.moduleNum || (groups[0] ? (groups[0].dataset.lessonId || "1").split(".")[0] : "1");

  const lessonPillsEl = document.getElementById("lessonPills");
  const courseCrumbEl = document.getElementById("courseCrumb");
  const copyLessonSqlBtn = document.getElementById("copyLessonSqlBtn");
  const progressFill = document.getElementById("progressFill");
  const slideCounter = document.getElementById("slideCounter");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const notesDrawer = document.getElementById("notesDrawer");
  const notesToggleBtn = document.getElementById("notesToggleBtn");
  const notesCloseBtn = document.getElementById("notesCloseBtn");
  const notesTitle = document.getElementById("notesTitle");
  const notesBody = document.getElementById("notesBody");
  const fullscreenBtn = document.getElementById("fullscreenBtn");

  const lessonPositions = groups.map(() => 0);
  let activeLessonIdx = 0;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function getLessonSlides(lIdx) {
    return Array.from(groups[lIdx].querySelectorAll(":scope > section.slide"));
  }

  /* Авто-адаптация .tab-sync-output.fragment: переносим .fragment на каждую непустую вкладку */
  document.querySelectorAll(".tab-sync-output.fragment").forEach((syncOut) => {
    syncOut.classList.remove("fragment", "visible");
    syncOut.querySelectorAll(":scope > .tab-pane").forEach((pane) => {
      if (pane.children.length > 0 && !pane.querySelector(".fragment")) {
        pane.classList.add("fragment");
      }
    });
  });

  function getTabFragments(outPanes, visibleState) {
    const sel = visibleState ? ".fragment.visible" : ".fragment:not(.visible)";
    const res = [];
    outPanes.forEach((p) => {
      if (p.matches(sel)) res.push(p);
      p.querySelectorAll(sel).forEach((el) => res.push(el));
    });
    return res;
  }

  function getTabContext(slide) {
    const card = slide.querySelector(".code-card[data-tab-group]");
    if (!card) return null;
    const tabs = Array.from(card.querySelectorAll(".code-tab"));
    if (tabs.length === 0) return null;
    let activeIdx = tabs.findIndex((t) => t.classList.contains("active"));
    if (activeIdx < 0) activeIdx = 0;
    const groupName = card.dataset.tabGroup;
    const outPanes = groupName
      ? Array.from(slide.querySelectorAll(`.tab-sync-output[data-tab-group="${groupName}"] > .tab-pane.active`))
      : [];
    return { card, tabs, activeIdx, outPanes };
  }

  function getStandaloneFragments(slide, visibleState) {
    const sel = visibleState ? ".fragment.visible" : ".fragment:not(.visible)";
    return Array.from(slide.querySelectorAll(sel)).filter((f) => !f.closest(".tab-sync-output"));
  }

  function canStepForward(slide) {
    const ctx = getTabContext(slide);
    if (ctx) {
      const hiddenInTab = getTabFragments(ctx.outPanes, false);
      if (hiddenInTab.length > 0) return true;
      if (ctx.activeIdx < ctx.tabs.length - 1) return true;
    }
    return getStandaloneFragments(slide, false).length > 0;
  }

  function canStepBackward(slide) {
    if (getStandaloneFragments(slide, true).length > 0) return true;
    const ctx = getTabContext(slide);
    if (ctx) {
      const visibleInTab = getTabFragments(ctx.outPanes, true);
      if (visibleInTab.length > 0) return true;
      if (ctx.activeIdx > 0) return true;
    }
    return false;
  }

  function resetSlideState(slide) {
    slide.querySelectorAll(".code-card[data-tab-group]").forEach((card) => {
      const firstTab = card.querySelector(".code-tab");
      if (firstTab) activateTab(card, firstTab.dataset.tab);
    });
    slide.querySelectorAll(".fragment").forEach((f) => f.classList.remove("visible"));
  }

  function completeSlideState(slide) {
    slide.querySelectorAll(".code-card[data-tab-group]").forEach((card) => {
      const tabs = card.querySelectorAll(".code-tab");
      const lastTab = tabs[tabs.length - 1];
      if (lastTab) activateTab(card, lastTab.dataset.tab);
    });
    slide.querySelectorAll(".fragment").forEach((f) => f.classList.add("visible"));
  }

  function renderLessonPills() {
    lessonPillsEl.innerHTML = "";
    groups.forEach((grp, idx) => {
      const id = grp.dataset.lessonId || `${moduleNum}.${idx + 1}`;
      const title = grp.dataset.lessonTitle || `Урок ${id}`;
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "lesson-pill";
      pill.textContent = id;
      pill.title = `Урок ${id} — ${title}`;
      pill.addEventListener("click", () => {
        switchLesson(idx);
        pill.blur();
      });
      lessonPillsEl.appendChild(pill);
    });
  }

  function updateUI() {
    const grp = groups[activeLessonIdx];
    const slides = getLessonSlides(activeLessonIdx);
    const total = slides.length;
    const curIdx = Math.max(0, Math.min(lessonPositions[activeLessonIdx], total - 1));
    lessonPositions[activeLessonIdx] = curIdx;

    slides.forEach((s, i) => {
      s.classList.toggle("active", i === curIdx);
      const badge = s.querySelector(".slide-badge-num");
      if (badge) badge.textContent = `${pad2(i + 1)} / ${pad2(total)}`;
    });

    const currentSlide = slides[curIdx];
    const lessonId = grp.dataset.lessonId || `${moduleNum}.${activeLessonIdx + 1}`;

    slideCounter.textContent = `${pad2(curIdx + 1)} / ${pad2(total)}`;
    progressFill.style.width = `${((curIdx + 1) / total) * 100}%`;

    prevBtn.disabled = curIdx === 0 && !canStepBackward(currentSlide);
    nextBtn.disabled = curIdx === total - 1 && !canStepForward(currentSlide);

    notesTitle.textContent = `Заметки · Урок ${lessonId} · Слайд ${pad2(curIdx + 1)} / ${pad2(total)}`;
    const tpl = currentSlide.querySelector("template.slide-notes");
    notesBody.innerHTML = tpl ? tpl.innerHTML : "<p>Заметки для этого слайда отсутствуют.</p>";
  }

  function switchLesson(idx, fromHash) {
    if (idx < 0 || idx >= groups.length) return;
    activeLessonIdx = idx;

    groups.forEach((g, i) => g.classList.toggle("active", i === idx));
    Array.from(lessonPillsEl.children).forEach((p, i) => p.classList.toggle("active", i === idx));

    const grp = groups[idx];
    const id = grp.dataset.lessonId || `${moduleNum}.${idx + 1}`;
    const title = grp.dataset.lessonTitle || "";

    courseCrumbEl.innerHTML = `Модуль ${moduleNum} · Урок ${id}` + (title ? ` <span>— ${title}</span>` : "");
    const sqlLabel = `SQL урока ${id}`;
    copyLessonSqlBtn.dataset.origLabel = sqlLabel;
    if (!copyLessonSqlBtn.classList.contains("copied")) {
      copyLessonSqlBtn.textContent = sqlLabel;
    }

    if (!fromHash) {
      try {
        history.replaceState(null, "", `#${id}`);
      } catch (e) {}
    }

    updateUI();
  }

  function goNext() {
    const slides = getLessonSlides(activeLessonIdx);
    const curIdx = lessonPositions[activeLessonIdx];
    const slide = slides[curIdx];

    const ctx = getTabContext(slide);
    if (ctx) {
      const hiddenInTab = getTabFragments(ctx.outPanes, false);
      if (hiddenInTab.length > 0) {
        hiddenInTab[0].classList.add("visible");
        updateUI();
        return;
      }
      if (ctx.activeIdx < ctx.tabs.length - 1) {
        activateTab(ctx.card, ctx.tabs[ctx.activeIdx + 1].dataset.tab);
        updateUI();
        return;
      }
    }

    const standaloneHidden = getStandaloneFragments(slide, false);
    if (standaloneHidden.length > 0) {
      standaloneHidden[0].classList.add("visible");
      updateUI();
      return;
    }

    if (curIdx < slides.length - 1) {
      lessonPositions[activeLessonIdx] = curIdx + 1;
      resetSlideState(slides[curIdx + 1]);
      updateUI();
    }
  }

  function goPrev() {
    const slides = getLessonSlides(activeLessonIdx);
    const curIdx = lessonPositions[activeLessonIdx];
    const slide = slides[curIdx];

    const standaloneVisible = getStandaloneFragments(slide, true);
    if (standaloneVisible.length > 0) {
      standaloneVisible[standaloneVisible.length - 1].classList.remove("visible");
      updateUI();
      return;
    }

    const ctx = getTabContext(slide);
    if (ctx) {
      const visibleInTab = getTabFragments(ctx.outPanes, true);
      if (visibleInTab.length > 0) {
        visibleInTab[visibleInTab.length - 1].classList.remove("visible");
        updateUI();
        return;
      }
      if (ctx.activeIdx > 0) {
        activateTab(ctx.card, ctx.tabs[ctx.activeIdx - 1].dataset.tab);
        updateUI();
        return;
      }
    }

    if (curIdx > 0) {
      lessonPositions[activeLessonIdx] = curIdx - 1;
      completeSlideState(slides[curIdx - 1]);
      updateUI();
    }
  }

  nextBtn.addEventListener("click", () => { goNext(); nextBtn.blur(); });
  prevBtn.addEventListener("click", () => { goPrev(); prevBtn.blur(); });

  copyLessonSqlBtn.addEventListener("click", () => {
    const grp = groups[activeLessonIdx];
    const sqlEl = grp.querySelector("script.lesson-sql");
    const id = grp.dataset.lessonId || "";
    if (!sqlEl) return;
    const sqlText = sqlEl.textContent.replace(/^\n+/, "");
    copyTextToClipboard(sqlText).then(() => flashButton(copyLessonSqlBtn, `SQL ${id} скопирован ✓`));
    copyLessonSqlBtn.blur();
  });

  function toggleNotes() {
    const isOpen = notesDrawer.classList.toggle("open");
    notesToggleBtn.classList.toggle("active", isOpen);
    notesToggleBtn.blur();
  }

  notesToggleBtn.addEventListener("click", toggleNotes);
  notesCloseBtn.addEventListener("click", toggleNotes);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
    fullscreenBtn.blur();
  }

  fullscreenBtn.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", () => {
    const isFs = Boolean(document.fullscreenElement);
    fullscreenBtn.classList.toggle("active", isFs);
    document.body.classList.toggle("is-fullscreen", isFs);
    if (!isFs) document.body.classList.remove("bars-visible");
    requestAnimationFrame(scaleStage);
    setTimeout(scaleStage, 80);
  });

  document.addEventListener("mousemove", (e) => {
    if (!document.body.classList.contains("is-fullscreen")) return;
    const nearEdge = e.clientY <= 60 || e.clientY >= window.innerHeight - 60;
    const overBar = Boolean(e.target && e.target.closest(".topbar, .bottombar"));
    if (nearEdge || overBar) {
      document.body.classList.add("bars-visible");
    } else if (e.clientY > 84 && e.clientY < window.innerHeight - 84) {
      document.body.classList.remove("bars-visible");
    }
  });

  /* ==================== 5. ГОРЯЧИЕ КЛАВИШИ И СВАЙПЫ ==================== */
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;

    if (e.key === "ArrowRight" || e.key === "PageDown" || e.code === "Space") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      goPrev();
    } else if (e.code === "BracketLeft" || e.key === "[") {
      e.preventDefault();
      if (activeLessonIdx > 0) switchLesson(activeLessonIdx - 1);
    } else if (e.code === "BracketRight" || e.key === "]") {
      e.preventDefault();
      if (activeLessonIdx < groups.length - 1) switchLesson(activeLessonIdx + 1);
    } else if (e.key === "n" || e.key === "N" || e.key === "т" || e.key === "Т") {
      e.preventDefault();
      toggleNotes();
    } else if (e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") {
      e.preventDefault();
      toggleFullscreen();
    }
  });

  let touchStartX = 0;
  let touchStartY = 0;
  const stageViewport = document.getElementById("stageViewport");
  stageViewport.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].clientX;
    touchStartY = e.changedTouches[0].clientY;
  }, { passive: true });

  stageViewport.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }, { passive: true });

  /* ==================== 6. АДАПТИВНОЕ МАСШТАБИРОВАНИЕ 16:9 ==================== */
  const stageScaler = document.getElementById("stageScaler");

  function scaleStage() {
    const isFs = document.body.classList.contains("is-fullscreen");
    const rect = stageViewport.getBoundingClientRect();
    const padX = isFs ? 16 : 24;
    const padY = isFs ? 12 : 16;
    const availW = Math.max(320, rect.width - padX);
    const availH = Math.max(200, rect.height - padY);
    const scale = Math.min(availW / 1280, availH / 720);
    stageScaler.style.transform = `scale(${scale})`;
  }

  window.addEventListener("resize", scaleStage);
  renderLessonPills();

  const hashId = location.hash ? location.hash.slice(1) : "";
  const initIdx = groups.findIndex((g) => g.dataset.lessonId === hashId);
  switchLesson(initIdx >= 0 ? initIdx : 0, true);
  scaleStage();
})();
