// TV лаунчер для Hisense VIDAA. Навмисно простий ES5, щоб працювати у старих браузерах ТВ.
(function () {
  "use strict";

  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13 };
  // Back на різних пультах/прошивках: 8 (Backspace), 27 (Esc), 461 (webOS-стиль), 10009 (Tizen-стиль)
  var BACK_CODES = [8, 27, 461, 10009];

  var grid = document.getElementById("grid");
  var frameView = document.getElementById("frameView");
  var frame = document.getElementById("frame");
  var frameTitle = document.getElementById("frameTitle");
  var btnClose = document.getElementById("btnClose");
  var btnDirect = document.getElementById("btnDirect");
  var debugBox = document.getElementById("debug");

  var tiles = [];
  var currentSite = null;
  var debug = /[?&]debug=1/.test(location.search);

  function isBack(code) { return BACK_CODES.indexOf(code) !== -1; }

  // ---------- плитки ----------
  function buildTiles() {
    for (var i = 0; i < SITES.length; i++) {
      var s = SITES[i];
      var btn = document.createElement("button");
      btn.className = "tile";
      btn.type = "button";
      btn.setAttribute("data-index", i);

      var face = document.createElement("span");
      face.className = "tile-face";
      face.style.background = s.color || "#495057";
      face.appendChild(document.createTextNode(s.letter || s.name.charAt(0).toUpperCase()));

      var name = document.createElement("span");
      name.className = "tile-name";
      name.appendChild(document.createTextNode(s.name));

      btn.appendChild(face);
      btn.appendChild(name);
      btn.addEventListener("click", onTileClick);
      btn.addEventListener("focus", onTileFocus);
      // У браузері VIDAA стрілки рухають курсор — підсвічуємо плитку, на яку наведено курсор.
      btn.addEventListener("mouseenter", onTileHover);
      grid.appendChild(btn);
      tiles.push(btn);
    }
  }

  function onTileClick(e) {
    var idx = +e.currentTarget.getAttribute("data-index");
    openSite(SITES[idx]);
  }

  function onTileHover(e) { if (frameView.hidden) e.currentTarget.focus(); }

  function onTileFocus(e) {
    try { localStorage.setItem("lastTile", e.currentTarget.getAttribute("data-index")); } catch (err) {}
  }

  function focusTile(i) {
    if (!tiles.length) return;
    if (i < 0) i = 0;
    if (i >= tiles.length) i = tiles.length - 1;
    tiles[i].focus();
  }

  function currentIndex() {
    var i = tiles.indexOf(document.activeElement);
    return i === -1 ? 0 : i;
  }

  // Рух у сітці з урахуванням переносу рядків: шукаємо найближчу плитку в потрібному напрямку.
  function moveFocus(dir) {
    var from = tiles[currentIndex()];
    if (document.activeElement !== from) { from.focus(); return; }
    var a = from.getBoundingClientRect();
    var ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    var best = -1, bestScore = Infinity;
    for (var i = 0; i < tiles.length; i++) {
      if (tiles[i] === from) continue;
      var b = tiles[i].getBoundingClientRect();
      var dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
      var ok = (dir === KEY.LEFT && dx < -1) || (dir === KEY.RIGHT && dx > 1) ||
               (dir === KEY.UP && dy < -1) || (dir === KEY.DOWN && dy > 1);
      if (!ok) continue;
      var horizontal = dir === KEY.LEFT || dir === KEY.RIGHT;
      var score = horizontal ? Math.abs(dx) + Math.abs(dy) * 3 : Math.abs(dy) + Math.abs(dx) * 3;
      if (score < bestScore) { bestScore = score; best = i; }
    }
    if (best !== -1) tiles[best].focus();
  }

  // ---------- відкриття сайтів ----------
  function openSite(site) {
    if (site.mode === "frame") openFrame(site);
    else location.href = site.url;
  }

  function openFrame(site) {
    currentSite = site;
    frameTitle.textContent = site.name;
    frame.src = site.url;
    frameView.hidden = false;
    // Запис в історії: кнопка Back браузера спершу йде назад всередині сайту,
    // а коли сайт закінчиться — закриває перегляд (подія popstate).
    try { history.pushState({ frame: true }, "", "#" + encodeURIComponent(site.name)); } catch (err) {}
    btnClose.focus();
  }

  function closeFrame(fromPopstate) {
    if (frameView.hidden) return;
    frameView.hidden = true;
    frame.src = "about:blank";
    currentSite = null;
    // history.back() тут ненадійний: якщо всередині сайту були переходи, він повернув би сайт, а не закрив перегляд.
    if (!fromPopstate) { try { history.replaceState(null, "", location.pathname + location.search); } catch (err) {} }
    restoreFocus();
  }

  function restoreFocus() {
    var last = 0;
    try { last = +(localStorage.getItem("lastTile") || 0); } catch (err) {}
    focusTile(last);
  }

  btnClose.addEventListener("click", function () { closeFrame(false); });
  btnDirect.addEventListener("click", function () {
    if (currentSite) location.href = currentSite.url;
  });
  window.addEventListener("popstate", function () { closeFrame(true); });

  // ---------- пульт ----------
  function onKey(e) {
    var code = e.keyCode || e.which;
    if (debug) showDebug(e, code);

    if (!frameView.hidden) {
      // Фокус на панелі над сайтом
      if (isBack(code)) { e.preventDefault(); closeFrame(false); return; }
      if (code === KEY.LEFT || code === KEY.RIGHT) {
        e.preventDefault();
        (document.activeElement === btnClose ? btnDirect : btnClose).focus();
      } else if (code === KEY.DOWN) {
        e.preventDefault();
        frame.focus();
      }
      return;
    }

    if (code === KEY.LEFT || code === KEY.RIGHT || code === KEY.UP || code === KEY.DOWN) {
      e.preventDefault();
      moveFocus(code);
    } else if (code === KEY.OK) {
      if (tiles.indexOf(document.activeElement) === -1) {
        e.preventDefault();
        focusTile(currentIndex());
      }
      // інакше браузер сам «клікне» сфокусовану плитку
    } else if (isBack(code)) {
      e.preventDefault(); // на головному екрані Back нічого не робить
    }
  }
  document.addEventListener("keydown", onKey);

  // ---------- годинник ----------
  function tick() {
    var d = new Date();
    var h = d.getHours(), m = d.getMinutes();
    document.getElementById("clock").textContent = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  // ---------- режим налагодження (?debug=1) ----------
  var debugLines = [];
  function debugLog(line) {
    debugLines.unshift(line);
    debugLines = debugLines.slice(0, 6);
    debugBox.hidden = false;
    debugBox.textContent = "v4 | " + navigator.userAgent.slice(0, 90) + "\n" + debugLines.join("\n");
  }
  function showDebug(e, code) {
    debugLog(e.type + "  keyCode=" + code + "  key=" + (e.key || "—"));
  }
  if (debug) {
    // Ловимо всі типи подій клавіш і кліки — щоб зрозуміти, що саме браузер ТВ передає сторінці.
    window.addEventListener("keyup", function (e) { showDebug(e, e.keyCode || e.which); }, true);
    window.addEventListener("keypress", function (e) { showDebug(e, e.keyCode || e.which); }, true);
    document.addEventListener("click", function (e) { debugLog("click на " + (e.target.className || e.target.tagName)); }, true);
  }

  buildTiles();
  tick();
  setInterval(tick, 10000);
  if (location.hash) { try { history.replaceState(null, "", location.pathname + location.search); } catch (err) {} }
  restoreFocus();
  if (debug) debugLog("Режим налагодження: натисніть кнопку на пульті");
})();
