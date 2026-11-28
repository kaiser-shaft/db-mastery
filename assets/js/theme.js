/* =========================================================================
   Единое переключение тем (light / dark) для всего курса БД:
   index.html, docker_guide.html, sql_functions.html, lessons/*, practice/*
   Подключается синхронно в <head> без defer — исключает мигание темы (FOUC).
   Синхронизирует тему между страницами и вкладками как по http://, так и по file://
   (включая браузеры с изоляцией localStorage для каждого локального файла).
   ========================================================================= */
(function () {
  'use strict';

  var STORAGE_KEY = 'db_course_theme_v1';
  var STORAGE_TS_KEY = 'db_course_theme_ts_v1';
  var WINDOW_NAME_PREFIX = '__db_course_theme_v1:';
  var URL_PARAM = 'theme';
  var VALID = { light: true, dark: true };
  var root = document.documentElement;
  var isFileProtocol = Boolean(window.location && window.location.protocol === 'file:');
  var hasExplicitTheme = false;
  var linkListenersBound = false;

  var SUN_ICON =
    '<svg class="theme-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 2v2"></path><path d="M12 20v2"></path>' +
    '<path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path>' +
    '<path d="M2 12h2"></path><path d="M20 12h2"></path>' +
    '<path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>' +
    '</svg>';

  var MOON_ICON =
    '<svg class="theme-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>' +
    '</svg>';

  function readUrlTheme() {
    try {
      var params = new URLSearchParams(window.location.search);
      var val = params.get(URL_PARAM);
      return VALID[val] ? val : null;
    } catch (_) {
      return null;
    }
  }

  function cleanUrlThemeParam() {
    try {
      if (!window.history || typeof window.history.replaceState !== 'function') return;
      var url = new URL(window.location.href);
      if (!url.searchParams.has(URL_PARAM)) return;
      url.searchParams.delete(URL_PARAM);
      window.history.replaceState(window.history.state, '', url.href);
    } catch (_) {}
  }

  function readStoredEntry() {
    try {
      var val = window.localStorage.getItem(STORAGE_KEY);
      if (!VALID[val]) return null;
      var rawTs = window.localStorage.getItem(STORAGE_TS_KEY);
      var ts = rawTs ? parseInt(rawTs, 10) : 0;
      return { theme: val, ts: isFinite(ts) ? ts : 0 };
    } catch (_) {
      return null;
    }
  }

  function writeStoredEntry(theme, ts) {
    try {
      // Сначала пишем timestamp, затем ключ темы — чтобы событие storage видело актуальный ts
      window.localStorage.setItem(STORAGE_TS_KEY, String(ts));
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch (_) {}
  }

  function readWindowNameEntry() {
    try {
      var raw = window.name;
      if (typeof raw !== 'string' || raw.indexOf(WINDOW_NAME_PREFIX) !== 0) return null;
      var payload = raw.slice(WINDOW_NAME_PREFIX.length);
      var parts = payload.split(':');
      var val = parts[0];
      if (!VALID[val]) return null;
      var ts = parts.length > 1 ? parseInt(parts[1], 10) : 0;
      return { theme: val, ts: isFinite(ts) ? ts : 0 };
    } catch (_) {
      return null;
    }
  }

  function writeWindowNameEntry(theme, ts) {
    try {
      var raw = window.name;
      if (!raw || raw.indexOf(WINDOW_NAME_PREFIX) === 0) {
        window.name = WINDOW_NAME_PREFIX + theme + ':' + String(ts);
      }
    } catch (_) {}
  }

  function resolveStoredEntry() {
    var lsEntry = readStoredEntry();
    if (!isFileProtocol) return lsEntry;

    var wnEntry = readWindowNameEntry();
    if (lsEntry && wnEntry) {
      if (wnEntry.theme !== lsEntry.theme && wnEntry.ts > lsEntry.ts) {
        return wnEntry;
      }
      return lsEntry.ts >= wnEntry.ts ? lsEntry : wnEntry;
    }
    return lsEntry || wnEntry || null;
  }

  function nextTimestamp() {
    var now = Date.now();
    var lsEntry = readStoredEntry();
    var wnEntry = isFileProtocol ? readWindowNameEntry() : null;
    var maxPrev = 0;
    if (lsEntry && lsEntry.ts > maxPrev) maxPrev = lsEntry.ts;
    if (wnEntry && wnEntry.ts > maxPrev) maxPrev = wnEntry.ts;
    return now > maxPrev ? now : maxPrev + 1;
  }

  function getSystemTheme() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (_) {}
    return 'light';
  }

  function resolveInitialTheme() {
    var entry = resolveStoredEntry();
    return entry ? entry.theme : getSystemTheme();
  }

  function decorateLink(anchor, theme) {
    if (!isFileProtocol || !anchor || !VALID[theme]) return;
    if (anchor.hasAttribute('download')) return;

    var rawHref = anchor.getAttribute('href');
    if (!rawHref) return;

    var trimmed = rawHref.trim();
    if (
      !trimmed ||
      trimmed.charAt(0) === '#' ||
      /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(trimmed)
    ) {
      return;
    }

    var hashIdx = trimmed.indexOf('#');
    var beforeHash = hashIdx === -1 ? trimmed : trimmed.slice(0, hashIdx);
    var hash = hashIdx === -1 ? '' : trimmed.slice(hashIdx);

    var queryIdx = beforeHash.indexOf('?');
    var path = queryIdx === -1 ? beforeHash : beforeHash.slice(0, queryIdx);
    var query = queryIdx === -1 ? '' : beforeHash.slice(queryIdx + 1);

    if (!/\.html?$/i.test(path)) return;
    if (/(?:^|\/)(?:handout\.html|slides\/)/i.test(path)) return;

    var params = new URLSearchParams(query);
    params.set(URL_PARAM, theme);
    var nextQuery = params.toString();
    var nextHref = path + (nextQuery ? '?' + nextQuery : '') + hash;

    if (nextHref !== rawHref) {
      anchor.setAttribute('href', nextHref);
    }
  }

  function decorateAllLinks(theme) {
    if (!isFileProtocol || !hasExplicitTheme || !document.body) return;
    var links = document.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      decorateLink(links[i], theme);
    }
  }

  function bindLinkPropagation() {
    if (!isFileProtocol || linkListenersBound) return;
    linkListenersBound = true;

    var prepareLink = function (e) {
      var target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      var anchor = target.closest('a[href]');
      if (!anchor) return;
      syncFromExternalSources();
      if (hasExplicitTheme) {
        decorateLink(anchor, getTheme());
      }
    };

    document.addEventListener('mousedown', prepareLink, true);
    document.addEventListener('auxclick', prepareLink, true);
    document.addEventListener('contextmenu', prepareLink, true);
    document.addEventListener('click', prepareLink, true);
    document.addEventListener('focusin', prepareLink, true);
  }

  var channel = null;
  try {
    if (typeof window.BroadcastChannel === 'function' && !isFileProtocol) {
      channel = new window.BroadcastChannel(STORAGE_KEY);
      channel.addEventListener('message', function (e) {
        var data = e && e.data;
        if (data && VALID[data.theme]) {
          hasExplicitTheme = true;
          applyTheme(data.theme, { persist: false, broadcast: false });
        }
      });
    }
  } catch (_) {
    channel = null;
  }

  function updateButtons(theme) {
    var isDark = theme === 'dark';
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    buttons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute(
        'aria-label',
        isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'
      );
      btn.title = isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему';
      btn.innerHTML =
        (isDark ? SUN_ICON : MOON_ICON) +
        '<span class="theme-toggle-label">' +
        (isDark ? 'Светлая' : 'Тёмная') +
        '</span>';
    });
  }

  function applyTheme(theme, options) {
    var next = VALID[theme] ? theme : 'light';
    var persist = !options || options.persist !== false;
    var silent = Boolean(options && options.silent);
    var shouldBroadcast = !options || options.broadcast !== false;
    var prev = root.getAttribute('data-theme');

    root.setAttribute('data-theme', next);
    root.style.colorScheme = next;

    if (persist) {
      hasExplicitTheme = true;
      var ts = options && typeof options.ts === 'number' && isFinite(options.ts)
        ? options.ts
        : nextTimestamp();
      writeStoredEntry(next, ts);
      if (isFileProtocol) {
        writeWindowNameEntry(next, ts);
      }
      if (shouldBroadcast && channel) {
        try {
          channel.postMessage({ theme: next, ts: ts });
        } catch (_) {}
      }
    }

    if (document.body) {
      updateButtons(next);
      if (isFileProtocol && hasExplicitTheme) {
        decorateAllLinks(next);
      }
    }

    if (!silent && prev !== next) {
      try {
        window.dispatchEvent(new CustomEvent('course-theme-change', { detail: { theme: next } }));
      } catch (_) {}
    }
  }

  function syncFromExternalSources() {
    var entry = resolveStoredEntry();
    if (!entry) return;

    hasExplicitTheme = true;
    if (isFileProtocol) {
      var lsEntry = readStoredEntry();
      var wnEntry = readWindowNameEntry();
      if (!lsEntry || lsEntry.theme !== entry.theme || lsEntry.ts < entry.ts) {
        writeStoredEntry(entry.theme, entry.ts);
      }
      if (!wnEntry || wnEntry.theme !== entry.theme || wnEntry.ts < entry.ts) {
        writeWindowNameEntry(entry.theme, entry.ts);
      }
    }

    if (root.getAttribute('data-theme') !== entry.theme) {
      applyTheme(entry.theme, { persist: false, broadcast: false });
    } else if (isFileProtocol && document.body) {
      decorateAllLinks(entry.theme);
    }
  }

  function createToggleButton() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-toggle-btn';
    btn.setAttribute('data-theme-toggle', '');
    btn.addEventListener('click', function () {
      toggleTheme();
    });
    return btn;
  }

  function mountToggle() {
    bindLinkPropagation();

    var existing = document.querySelectorAll('[data-theme-toggle]');
    if (existing.length > 0) {
      existing.forEach(function (btn) {
        if (!btn.dataset.themeBound) {
          btn.dataset.themeBound = '1';
          btn.addEventListener('click', function () {
            toggleTheme();
          });
        }
      });
      updateButtons(getTheme());
      if (isFileProtocol && hasExplicitTheme) {
        decorateAllLinks(getTheme());
      }
      return;
    }

    var btn = createToggleButton();
    var slot = document.querySelector('[data-theme-toggle-slot]');
    if (slot) {
      slot.appendChild(btn);
    } else {
      var navLinks = document.querySelector('.course-nav-links');
      if (navLinks) {
        navLinks.appendChild(btn);
      } else {
        var courseNav = document.querySelector('.course-nav');
        if (courseNav) {
          courseNav.appendChild(btn);
        } else {
          var heroTop = document.querySelector('.hero-top');
          if (heroTop) {
            heroTop.appendChild(btn);
          } else {
            btn.classList.add('theme-toggle-floating');
            document.body.appendChild(btn);
          }
        }
      }
    }

    updateButtons(getTheme());
    if (isFileProtocol && hasExplicitTheme) {
      decorateAllLinks(getTheme());
    }
  }

  function getTheme() {
    var attr = root.getAttribute('data-theme');
    return VALID[attr] ? attr : resolveInitialTheme();
  }

  function toggleTheme() {
    cleanUrlThemeParam();
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark', { persist: true });
  }

  // Применяем тему сразу до отрисовки страницы (приоритет: ?theme= -> хранилище -> система)
  var initialUrlTheme = readUrlTheme();
  if (initialUrlTheme) {
    hasExplicitTheme = true;
    applyTheme(initialUrlTheme, { persist: true, silent: true, broadcast: false });
    if (window.location && window.location.hash) {
      window.addEventListener('load', cleanUrlThemeParam, { once: true });
    } else {
      cleanUrlThemeParam();
    }
  } else {
    var initialEntry = resolveStoredEntry();
    if (initialEntry) {
      hasExplicitTheme = true;
      if (isFileProtocol) {
        writeStoredEntry(initialEntry.theme, initialEntry.ts);
        writeWindowNameEntry(initialEntry.theme, initialEntry.ts);
      }
      applyTheme(initialEntry.theme, { persist: false, silent: true, broadcast: false });
    } else {
      applyTheme(getSystemTheme(), { persist: false, silent: true, broadcast: false });
    }
  }

  // Синхронизация между открытыми вкладками (storage + возврат на вкладку + bfcache Back/Forward)
  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY && VALID[e.newValue]) {
      hasExplicitTheme = true;
      var lsEntry = readStoredEntry();
      var ts = lsEntry ? lsEntry.ts : Date.now();
      if (isFileProtocol) {
        writeWindowNameEntry(e.newValue, ts);
      }
      applyTheme(e.newValue, { persist: false, broadcast: false });
    }
  });

  window.addEventListener('pageshow', function () {
    syncFromExternalSources();
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      syncFromExternalSources();
    }
  });

  window.addEventListener('focus', function () {
    syncFromExternalSources();
  });

  // Реакция на смену системной темы, если пользователь не выбрал тему вручную
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onMediaChange = function (e) {
      if (!hasExplicitTheme && !resolveStoredEntry()) {
        applyTheme(e.matches ? 'dark' : 'light', { persist: false, broadcast: false });
      }
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMediaChange);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(onMediaChange);
    }
  } catch (_) {}

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggle);
  } else {
    mountToggle();
  }

  window.CourseTheme = {
    get: getTheme,
    set: function (theme) {
      cleanUrlThemeParam();
      applyTheme(theme, { persist: true });
    },
    toggle: toggleTheme,
    storageKey: STORAGE_KEY
  };
})();
