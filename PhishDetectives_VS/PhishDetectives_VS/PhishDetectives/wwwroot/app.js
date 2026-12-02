/* Phish Detectives: The Tuesday Morning Hack. Game logic. No libraries, works offline. */
(function () {
  "use strict";

  var C = CASE;
  var S = C.settings;
  var app = document.getElementById("app");
  var hud = document.getElementById("hud");
  var hudTimer = document.getElementById("hudTimer");
  var hudHints = document.getElementById("hudHints");
  var BOARD_KEY = "phishdetectives-board";
  var state = null;
  var timerId = null;
  var CERT_MIN = typeof S.certificateMin === "number" ? S.certificateMin : 80;
  var pendingAvatar = "av:0";   // picture chosen on the start screen ("av:N" = built-in, or a small photo as a data URL)
  var lastPhoto = null;         // last photo the player uploaded

  /* ---------- avatars (built-in pictures, drawn as SVG so the game still works offline) ---------- */
  var AVATARS = [
    { name: "Magnifier", bg: "#2f6fdb", g: '<circle cx="29" cy="29" r="12" fill="none" stroke="#fff" stroke-width="5"/><path d="M38 38l14 14" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' },
    { name: "Shield", bg: "#2e9e6b", g: '<path d="M32 11l17 6v14c0 11-7 18-17 22-10-4-17-11-17-22V17z" fill="#fff"/><path d="M24 31l6 6 11-12" fill="none" stroke="#2e9e6b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' },
    { name: "Fish hook", bg: "#d9534f", g: '<path d="M38 12v24a11 11 0 0 1-22 0v-4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M10 30l6 6 6-6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' },
    { name: "Key", bg: "#8e5bd0", g: '<circle cx="22" cy="32" r="8" fill="none" stroke="#fff" stroke-width="5"/><path d="M30 32h22M45 32v8M52 32v6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' },
    { name: "Lock", bg: "#e07b2d", g: '<rect x="17" y="29" width="30" height="22" rx="4" fill="#fff"/><path d="M23 29v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#fff" stroke-width="5"/><circle cx="32" cy="39" r="3.5" fill="{bg}"/><path d="M32 40v5" stroke="{bg}" stroke-width="3" stroke-linecap="round"/>' },
    { name: "Eye", bg: "#1f9db0", g: '<path d="M8 32c6-10 14-15 24-15s18 5 24 15c-6 10-14 15-24 15S14 42 8 32z" fill="#fff"/><circle cx="32" cy="32" r="8" fill="{bg}"/><circle cx="32" cy="32" r="3" fill="#fff"/>' },
    { name: "Detective hat", bg: "#4a5568", g: '<ellipse cx="32" cy="41" rx="22" ry="6" fill="#fff"/><path d="M20 39c0-14 5-21 12-21s12 7 12 21z" fill="#fff"/><path d="M20 35h24" stroke="{bg}" stroke-width="3"/>' },
    { name: "Fingerprint", bg: "#c2458a", g: '<g fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="M18 40c0-9 6-16 14-16s14 7 14 16"/><path d="M24 44c0-6 3-11 8-11s8 5 8 11"/><path d="M30 48c0-3 1-5 2-5s2 2 2 5"/><path d="M14 33c1-10 9-18 18-18s17 8 18 18"/></g>' }
  ];
  function hashName(str) {
    var h = 0, t = String(str);
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    return h % AVATARS.length;
  }
  function avatarHTML(av, cls) {
    var c = "avatar" + (cls ? " " + cls : "");
    if (typeof av === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(av)) {
      return '<img class="' + c + '" src="' + av + '" alt="">';
    }
    var i = parseInt(String(av || "").replace("av:", ""), 10);
    if (!(i >= 0 && i < AVATARS.length)) i = 0;
    var a = AVATARS[i];
    return '<svg class="' + c + '" viewBox="0 0 64 64" role="img" aria-label="' + esc(a.name) + ' picture"><circle cx="32" cy="32" r="32" fill="' + a.bg + '"/>' + a.g.replace(/\{bg\}/g, a.bg) + "</svg>";
  }
  function readPhoto(file, cb) {
    if (!file || !/^image\//.test(file.type)) return cb(null);
    var fr = new FileReader();
    fr.onerror = function () { cb(null); };
    fr.onload = function () {
      var img = new Image();
      img.onerror = function () { cb(null); };
      img.onload = function () {
        var side = Math.min(img.width, img.height), size = 112;
        var cv = document.createElement("canvas");
        cv.width = cv.height = size;
        cv.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        try { cb(cv.toDataURL("image/jpeg", 0.82)); } catch (e) { cb(null); }
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function partPoints(p) {
    if (p.type === "sort" || p.type === "order") return p.items.length * p.per;
    if (p.type === "match") return p.pairs.length * p.per;
    return p.type === "check" && p.mode !== "all" ? p.pick * p.per : p.points;
  }
  function chipsOf(p) { return p.pairs.map(function (x) { return x.a; }).concat(p.extras || []); }
  function questionPoints(q) { return q.parts.reduce(function (n, p) { return n + partPoints(p); }, 0); }
  function evidenceById(id) { return C.evidence.filter(function (e) { return e.id === id; })[0]; }
  function hintsUsed() { return Object.keys(state.hints).length; }
  function loadBoard() {
    try { return JSON.parse(localStorage.getItem(BOARD_KEY)) || []; } catch (e) { return []; }
  }
  function saveBoard(list) {
    try { localStorage.setItem(BOARD_KEY, JSON.stringify(list)); } catch (e) { /* storage may be blocked */ }
  }

  /* ---------- scoring ---------- */
  function scorePart(p) {
    var a = state.answers[p.id];
    if (p.type === "sort") {
      var sm = a || {};
      return p.items.reduce(function (n, it, i) { return n + (sm[i] === it.b ? p.per : 0); }, 0);
    }
    if (p.type === "match") {            // answers: chip index -> pair index; chip k is the right answer for pair k
      var mm = a || {}, got = 0;
      Object.keys(mm).forEach(function (c) { if (parseInt(c, 10) === mm[c]) got += p.per; });
      return got;
    }
    if (p.type === "order") {            // items are listed in the correct order, so item j belongs in position j
      if (!state.touched[p.id]) return 0;   // an untouched list is just the random starting layout
      var cur = a || state.order[p.id];
      return cur.reduce(function (n, ii, pos) { return n + (ii === pos ? p.per : 0); }, 0);
    }
    if (p.type === "radio") {
      return a != null && p.options[a].ok ? p.points : 0;
    }
    var sel = a || [];
    var good = sel.filter(function (i) { return p.options[i].ok; }).length;
    if (p.mode === "all") return sel.length === p.pick && good === p.pick ? p.points : 0;
    return good * p.per;
  }
  function isAnswered(p) {
    var a = state.answers[p.id];
    if (p.type === "sort") return Object.keys(a || {}).length === p.items.length;
    if (p.type === "match") return Object.keys(a || {}).length === p.pairs.length;
    if (p.type === "order") return !!state.touched[p.id];
    return p.type === "radio" ? a != null : !!a && a.length === p.pick;
  }

  /* ---------- game flow ---------- */
  function newGame(team, avatar) {
    var order = {};
    C.questions.forEach(function (q) {
      q.parts.forEach(function (p) {
        if (p.type === "sort") { order[p.id] = shuffle(p.items.map(function (_, i) { return i; })); return; }
        if (p.type === "match") { order[p.id] = shuffle(chipsOf(p).map(function (_, i) { return i; })); return; }
        if (p.type === "order") {
          var ord, ident = p.items.map(function (_, i) { return i; });
          do { ord = shuffle(ident); } while (ident.length > 1 && ord.every(function (v, i) { return v === i; }));
          order[p.id] = ord; return;
        }
        var idx = p.options.map(function (_, i) { return i; });
        order[p.id] = p.keepOrder ? idx : shuffle(idx);
      });
    });
    state = { team: team, avatar: avatar, start: Date.now(), qi: 0, answers: {}, touched: {}, sel: null, drag: null, order: order, hints: {}, ev: "e1", warned: false, screen: "play" };
    hud.hidden = false;
    clearInterval(timerId);
    timerId = setInterval(tick, 500);
    tick();
    renderPlay();
  }

  function tick() {
    if (!state || state.screen !== "play") return;
    var elapsed = Math.floor((Date.now() - state.start) / 1000);
    var left = S.bonusSeconds - elapsed;
    if (left >= 0) {
      hudTimer.textContent = fmt(left);
      hudTimer.className = "hud-val" + (left <= 120 ? " warn" : "");
    } else {
      hudTimer.textContent = "no bonus";
      hudTimer.className = "hud-val late";
    }
    hudHints.textContent = hintsUsed() + " / " + S.maxHints;
  }

  function finish() {
    clearInterval(timerId);
    state.screen = "results";
    state.elapsed = Math.floor((Date.now() - state.start) / 1000);
    var base = 0;
    C.questions.forEach(function (q) { q.parts.forEach(function (p) { base += scorePart(p); }); });
    var penalty = hintsUsed() * S.hintCost;
    var bonus = base > 0 && state.elapsed <= S.bonusSeconds ? S.bonusPoints : 0;
    state.result = { base: base, penalty: penalty, bonus: bonus, total: Math.max(0, base - penalty + bonus) };
    state.result.rank = C.ranks.filter(function (r) { return state.result.total >= r.min; })[0].name;

    var board = loadBoard();
    board.push({ team: state.team, avatar: state.avatar, score: state.result.total, rank: state.result.rank, time: state.elapsed });
    board.sort(function (a, b) { return b.score - a.score || a.time - b.time; });
    saveBoard(board.slice(0, 10));
    hud.hidden = true;
    renderResults();
    window.scrollTo(0, 0);
  }

  /* ---------- rendering: shared ---------- */
  function boardHTML() {
    var board = loadBoard();
    if (!board.length) return '<p class="muted">No teams have played yet on this computer.</p>';
    var rows = board.slice(0, 5).map(function (r, i) {
      var av = r.avatar || ("av:" + hashName(r.team));
      var star = r.score >= CERT_MIN ? ' <span class="lb-star" title="Certificate earned">&#9733;</span>' : "";
      return "<tr><td>" + (i + 1) + '</td><td><span class="lb-name">' + avatarHTML(av, "lb-avatar") + "<span>" + esc(r.team) + star + "</span></span></td><td>" + r.score + "</td><td>" + fmt(r.time) + "</td></tr>";
    }).join("");
    return "<table><thead><tr><th>#</th><th>Team</th><th>Score</th><th>Time</th></tr></thead><tbody>" + rows + "</tbody></table>";
  }

  function evidenceHTML(e) {
    var out = "<h3>" + esc(e.title) + '</h3><div class="sub">' + esc(e.subtitle || "") + "</div>";
    if (e.type === "email") {
      out += '<div class="mail"><div class="mail-meta"><div><b>From</b> ' + esc(e.from) + "</div><div><b>Subject</b> " + esc(e.subject) + '</div></div><div class="mail-body">';
      e.body.forEach(function (line) {
        out += line.charAt(0) === "[" ? '<p><span class="fakebtn">' + esc(line.replace(/^\[\s*|\s*\]$/g, "")) + "</span></p>" : "<p>" + esc(line) + "</p>";
      });
      out += "</div></div>";
    } else if (e.type === "links") {
      e.items.forEach(function (it) { out += '<div class="addr"><b>Address ' + esc(it[0]) + "</b><code>" + esc(it[1]) + "</code></div>"; });
    } else if (e.type === "log") {
      out += '<div class="logwrap"><table class="log"><thead><tr>' + e.head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>";
      e.rows.forEach(function (r) { out += "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; });
      out += "</tbody></table></div>";
    } else {
      out += '<div class="quote">' + esc(e.text) + "</div>";
    }
    return out;
  }

  /* ---------- intro ---------- */
  function pickerHTML() {
    var opts = AVATARS.map(function (a, i) {
      var id = "av:" + i, on = pendingAvatar === id;
      return '<button type="button" class="av-opt' + (on ? " sel" : "") + '" data-av="' + id + '" role="radio" aria-checked="' + on + '" aria-label="' + esc(a.name) + '">' + avatarHTML(id) + "</button>";
    }).join("");
    var photoOn = !!lastPhoto && pendingAvatar === lastPhoto;
    opts += '<button type="button" class="av-opt photo' + (photoOn ? " sel" : "") + '" id="avPhoto" role="radio" aria-checked="' + photoOn + '" aria-label="Upload a photo">' +
      (lastPhoto ? avatarHTML(lastPhoto) : '<span class="av-plus">+<small>Photo</small></span>') + "</button>";
    return opts;
  }

  function renderIntro() {
    state = null;
    hud.hidden = true;
    clearInterval(timerId);
    app.innerHTML =
      '<div class="intro">' +
        '<section class="folder">' +
          '<span class="stamp">CONFIDENTIAL</span>' +
          "<h1>" + esc(C.title) + "</h1>" +
          '<p class="scenario">' + esc(C.scenario) + "</p>" +
          "<p><b>Your mission:</b> study the five pieces of evidence, answer seven questions, and earn the rank of Chief Cyber Detective.</p>" +
        "</section>" +
        '<aside class="side">' +
          "<h2>How to play</h2>" +
          "<ul>" +
            "<li><b>No technical skills needed.</b> Everything you need is in the evidence.</li>" +
            "<li><b>7 questions, 100 points.</b> Pick answers, drag and drop, match and put things in order.</li>" +
            "<li><b>Speed bonus:</b> finish within 20 minutes for +" + S.bonusPoints + " points.</li>" +
            "<li><b>Hints:</b> up to " + S.maxHints + ", each costs " + S.hintCost + " points.</li>" +
            "<li><b>Certificate:</b> score " + CERT_MIN + " or more to earn a printable certificate.</li>" +
            "<li><b>Teams of 2 to 4</b> work best. Discuss before you answer.</li>" +
          "</ul>" +
          '<form id="startForm">' +
            '<div class="field"><label for="team">Team name</label><input id="team" maxlength="28" placeholder="e.g. The Phish Finders" autocomplete="off"></div>' +
            '<div class="field"><label id="avLabel">Team picture</label><div class="avatar-picker" id="avatarPicker" role="radiogroup" aria-labelledby="avLabel">' + pickerHTML() + '</div>' +
              '<input type="file" id="avFile" accept="image/*" hidden><div class="av-msg" id="avMsg">Pick a picture, or upload your own photo.</div></div>' +
            '<button class="btn" type="submit">Open the case file</button>' +
          "</form>" +
          '<div class="board"><h3>Top teams on this computer</h3>' + boardHTML() + "</div>" +
        "</aside>" +
      "</div>";
    var picker = document.getElementById("avatarPicker");
    var fileInput = document.getElementById("avFile");
    var avMsg = document.getElementById("avMsg");
    function setAvatar(v) { pendingAvatar = v; picker.innerHTML = pickerHTML(); }
    picker.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest(".av-opt") : null;
      if (!b) return;
      if (b.id === "avPhoto") {
        if (lastPhoto && pendingAvatar !== lastPhoto) setAvatar(lastPhoto); else fileInput.click();
        return;
      }
      setAvatar(b.getAttribute("data-av"));
    });
    fileInput.addEventListener("change", function () {
      readPhoto(fileInput.files[0], function (url) {
        fileInput.value = "";
        if (url) { lastPhoto = url; avMsg.textContent = "Pick a picture, or upload your own photo."; setAvatar(url); }
        else avMsg.textContent = "That file could not be used as a picture. Please try a different image.";
      });
    });
    document.getElementById("startForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = document.getElementById("team").value.trim() || "Team Detective";
      newGame(name, pendingAvatar);
    });
  }

  /* ---------- play ---------- */
  function renderPlay() {
    var q = C.questions[state.qi];
    var last = state.qi === C.questions.length - 1;

    var tabs = C.evidence.map(function (e) {
      return '<button class="tab" type="button" data-ev="' + e.id + '"' + (state.ev === e.id ? ' aria-current="true"' : "") + ">" + esc(e.tab) + "</button>";
    }).join("");

    var parts = q.parts.map(function (p) {
      if (p.type === "sort" || p.type === "match" || p.type === "order") return dndPartHTML(p);
      var inputType = p.type === "radio" ? "radio" : "checkbox";
      var sel = state.answers[p.id];
      var count = p.type === "check" && sel ? sel.length : 0;
      var info = p.type === "check" ? '<div class="pickinfo">Choose exactly ' + p.pick + " (selected: <span data-count=\"" + p.id + "\">" + count + "</span>)</div>" : "";
      var opts = state.order[p.id].map(function (oi) {
        var checked = p.type === "radio" ? sel === oi : !!sel && sel.indexOf(oi) > -1;
        var disabled = p.type === "check" && !checked && count >= p.pick;
        return '<label class="opt' + (checked ? " sel" : "") + (disabled ? " dis" : "") + '"><input type="' + inputType + '" name="' + p.id +
          '" data-part="' + p.id + '" data-oi="' + oi + '"' + (checked ? " checked" : "") + (disabled ? " disabled" : "") + "><span>" + esc(p.options[oi].t) + "</span></label>";
      }).join("");
      return '<fieldset class="part"><legend>' + esc(p.text) + "</legend>" + info + opts + "</fieldset>";
    }).join("");

    var dots = C.questions.map(function (qq, i) {
      var done = qq.parts.every(isAnswered);
      return '<span class="' + (done ? "done " : "") + (i === state.qi ? "cur" : "") + '"></span>';
    }).join("");

    var hintShown = state.hints[q.id]
      ? '<div class="hintbox"><b>Hint:</b> ' + esc(q.hint) + "</div>"
      : "";

    app.innerHTML =
      '<div class="play">' +
        '<section class="panel">' +
          '<div class="panel-head"><h2>The case file</h2><span class="muted" style="font-size:13px">One story. Scroll, or jump to a part.</span></div>' +
          '<nav class="tabs" aria-label="Story timeline">' + tabs + "</nav>" +
          '<div class="evidence scenario" id="scenario">' + scenarioHTML() + "</div>" +
        "</section>" +
        '<section class="panel qpanel">' +
          '<div class="panel-head"><h2>Questions</h2><div class="dots" aria-label="Progress">' + dots + "</div></div>" +
          '<div class="body">' +
            '<div class="qmeta"><span class="num">Question ' + (state.qi + 1) + " of " + C.questions.length + " &middot; " + esc(q.title) + '</span><span class="pts">' + questionPoints(q) + " points</span></div>" +
            '<div id="hintArea">' + hintShown + "</div>" +
            parts +
            '<div class="nav">' +
              '<div class="grp"><button class="btn ghost" id="prev"' + (state.qi === 0 ? " disabled" : "") + ">Back</button>" +
              '<button class="btn ghost" id="hint">Use a hint (-' + S.hintCost + ")</button></div>" +
              '<button class="btn" id="next">' + (last ? "Submit answers" : "Next question") + "</button>" +
            "</div>" +
            '<p class="warnmsg" id="warn"></p>' +
          "</div>" +
        "</section>" +
      "</div>";

    bindPlay(q, last);
    focusEvidence(state.ev, false);
    tick();
  }

  /* the whole case as one story: every piece of evidence in time order */
  function scenarioHTML() {
    return C.evidence.map(function (e) {
      return '<section class="ev-block' + (e.id === state.ev ? " focus" : "") + '" id="ev-' + e.id + '" data-ev="' + e.id + '">' +
        '<div class="ev-story"><span class="ev-time">' + esc(e.time || "") + "</span><p>" + esc(e.story || "") + "</p></div>" +
        evidenceHTML(e) + "</section>";
    }).join("");
  }

  function focusEvidence(id, smooth) {
    state.ev = id;
    var box = document.getElementById("scenario");
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll(".ev-block"), function (b) {
      b.classList.toggle("focus", b.getAttribute("data-ev") === id);
    });
    Array.prototype.forEach.call(app.querySelectorAll(".tab"), function (t) {
      if (t.getAttribute("data-ev") === id) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current");
    });
    var el = document.getElementById("ev-" + id);
    if (!el) return;
    var top = Math.max(0, el.offsetTop - 10);
    if (box.scrollTo) box.scrollTo({ top: top, behavior: smooth ? "smooth" : "auto" }); else box.scrollTop = top;
  }

  /* ---------- drag and drop questions: sort, match, order ---------- */
  function chipHTML(p, ci, label) {
    var on = state.sel && state.sel.part === p.id && state.sel.chip === ci;
    return '<div class="dchip' + (on ? " sel" : "") + '" draggable="true" tabindex="0" role="button" data-part="' + p.id + '" data-chip="' + ci + '">' + esc(label) + "</div>";
  }
  function dndPartHTML(p) {
    return '<fieldset class="part dnd" data-dnd="' + p.id + '"><legend>' + esc(p.text) + '</legend><div class="dnd-body">' + dndInnerHTML(p) + "</div></fieldset>";
  }
  function dndInnerHTML(p) {
    var help = '<div class="pickinfo">Drag the cards into place. On a phone or tablet, tap a card, then tap where it goes.</div>';
    if (p.type === "order") {
      var cur = state.answers[p.id] || state.order[p.id];
      return '<div class="pickinfo">Drag the steps up or down, or use the arrow buttons.</div><ol class="order-list">' + cur.map(function (ii, pos) {
        return '<li class="order-item" draggable="true" data-part="' + p.id + '" data-pos="' + pos + '"><span class="order-num">' + (pos + 1) + '</span><span class="order-text">' + esc(p.items[ii]) + "</span>" +
          '<span class="order-btns"><button type="button" class="mini" data-move="-1" data-pos="' + pos + '" aria-label="Move up"' + (pos === 0 ? " disabled" : "") + '>&#9650;</button>' +
          '<button type="button" class="mini" data-move="1" data-pos="' + pos + '" aria-label="Move down"' + (pos === cur.length - 1 ? " disabled" : "") + ">&#9660;</button></span></li>";
      }).join("") + "</ol>";
    }
    var a = state.answers[p.id] || {};
    var order = state.order[p.id];
    var label = p.type === "sort" ? function (i) { return p.items[i].t; } : function (i) { return chipsOf(p)[i]; };
    var inZone = function (z) { return order.filter(function (ci) { return a[ci] === z; }); };
    var pool = order.filter(function (ci) { return a[ci] == null; }).map(function (ci) { return chipHTML(p, ci, label(ci)); }).join("");
    var out = help + '<div class="dnd-pool" data-zone="pool" data-part="' + p.id + '">' + (pool || '<span class="dnd-empty">All cards are placed</span>') + "</div>";
    if (p.type === "sort") {
      out += '<div class="dnd-buckets">' + p.buckets.map(function (name, b) {
        var inside = inZone(b).map(function (ci) { return chipHTML(p, ci, label(ci)); }).join("");
        return '<div class="dnd-bucket"><h4>' + esc(name) + '</h4><div class="dnd-drop" tabindex="0" role="button" aria-label="Box: ' + esc(name) + '" data-zone="' + b + '" data-part="' + p.id + '">' +
          (inside || '<span class="dnd-empty">Drop here</span>') + "</div></div>";
      }).join("") + "</div>";
    } else {
      out += '<div class="dnd-rows">' + p.pairs.map(function (pr, k) {
        var occ = inZone(k)[0];
        return '<div class="dnd-row"><div class="dnd-prompt">' + esc(pr.p) + '</div><div class="dnd-drop slot" tabindex="0" role="button" aria-label="Drop zone for: ' + esc(pr.p) + '" data-zone="' + k + '" data-part="' + p.id + '">' +
          (occ != null ? chipHTML(p, occ, label(occ)) : '<span class="dnd-empty">Drop here</span>') + "</div></div>";
      }).join("") + "</div>";
    }
    return out;
  }
  function refreshDnd(p, focusSel) {
    var body = app.querySelector('[data-dnd="' + p.id + '"] .dnd-body');
    if (body) body.innerHTML = dndInnerHTML(p);
    refreshDots();
    var w = document.getElementById("warn");
    if (w) w.textContent = "";
    if (focusSel) { var f = app.querySelector(focusSel); if (f) f.focus(); }
  }
  function refreshDots() {
    var dots = app.querySelectorAll(".dots span");
    C.questions.forEach(function (qq, i) { if (dots[i]) dots[i].classList.toggle("done", qq.parts.every(isAnswered)); });
  }
  function placeChip(p, ci, zone) {        // zone: a number, or null to send the card back to the pool
    var a = state.answers[p.id] || (state.answers[p.id] = {});
    if (zone == null) delete a[ci];
    else {
      if (p.type === "match") Object.keys(a).forEach(function (k) { if (a[k] === zone) delete a[k]; });   // one card per slot
      a[ci] = zone;
    }
    state.sel = null; state.warned = false;
    refreshDnd(p);
  }
  function moveItem(p, from, to, focusSel) {
    var cur = (state.answers[p.id] || state.order[p.id]).slice();
    if (to < 0 || to >= cur.length || from === to) return;
    var it = cur.splice(from, 1)[0];
    cur.splice(to, 0, it);
    state.answers[p.id] = cur; state.touched[p.id] = true; state.warned = false;
    refreshDnd(p, focusSel);
  }
  function clearOver() {
    Array.prototype.forEach.call(app.querySelectorAll(".over, .dragging"), function (el) { el.classList.remove("over", "dragging"); });
  }
  function dndPartOf(el) {
    var f = el && el.closest ? el.closest("[data-dnd]") : null;
    return f ? findPart(f.getAttribute("data-dnd")) : null;
  }
  function bindDnd() {   // one set of listeners for the whole page (the page content is re-drawn, `app` is not)
    app.addEventListener("dragstart", function (ev) {
      if (!state || state.screen !== "play") return;
      var chip = ev.target.closest ? ev.target.closest(".dchip") : null;
      var item = ev.target.closest ? ev.target.closest(".order-item") : null;
      if (chip) state.drag = { kind: "chip", part: chip.getAttribute("data-part"), chip: parseInt(chip.getAttribute("data-chip"), 10) };
      else if (item) state.drag = { kind: "order", part: item.getAttribute("data-part"), pos: parseInt(item.getAttribute("data-pos"), 10) };
      else return;
      try { ev.dataTransfer.setData("text/plain", "phish"); ev.dataTransfer.effectAllowed = "move"; } catch (e) { /* ignore */ }
      (chip || item).classList.add("dragging");
    });
    app.addEventListener("dragover", function (ev) {
      if (!state || !state.drag) return;
      var t = ev.target.closest ? ev.target.closest(".dnd-drop, .dnd-pool, .order-item") : null;
      if (!t || t.getAttribute("data-part") !== state.drag.part) return;
      ev.preventDefault();
      Array.prototype.forEach.call(app.querySelectorAll(".over"), function (el) { if (el !== t) el.classList.remove("over"); });
      t.classList.add("over");
    });
    app.addEventListener("drop", function (ev) {
      if (!state || !state.drag) return;
      var d = state.drag, p = findPart(d.part);
      var t = ev.target.closest ? ev.target.closest(".dnd-drop, .dnd-pool, .order-item") : null;
      state.drag = null;
      clearOver();
      if (!p || !t || t.getAttribute("data-part") !== d.part) return;
      ev.preventDefault();
      if (d.kind === "order" && t.classList.contains("order-item")) { moveItem(p, d.pos, parseInt(t.getAttribute("data-pos"), 10)); return; }
      if (d.kind === "chip" && !t.classList.contains("order-item")) {
        var z = t.getAttribute("data-zone");
        placeChip(p, d.chip, z === "pool" ? null : parseInt(z, 10));
      }
    });
    app.addEventListener("dragend", function () { if (state) state.drag = null; clearOver(); });

    app.addEventListener("click", function (ev) {            // tap fallback for touch screens
      if (!state || state.screen !== "play") return;
      var t = ev.target;
      var mini = t.closest ? t.closest(".mini") : null;
      if (mini) {
        var po = dndPartOf(mini), pos = parseInt(mini.getAttribute("data-pos"), 10), dir = parseInt(mini.getAttribute("data-move"), 10);
        if (po) moveItem(po, pos, pos + dir, '.order-item[data-pos="' + (pos + dir) + '"] .mini[data-move="' + dir + '"]:not([disabled]), .order-item[data-pos="' + (pos + dir) + '"] .mini:not([disabled])');
        return;
      }
      var chipEl = t.closest ? t.closest(".dchip") : null;
      var zoneEl = t.closest ? t.closest(".dnd-drop, .dnd-pool") : null;
      var p = dndPartOf(chipEl || zoneEl);
      if (!p) return;
      if (chipEl) {
        var ci = parseInt(chipEl.getAttribute("data-chip"), 10);
        var z = zoneEl ? zoneEl.getAttribute("data-zone") : null;
        if (state.sel && state.sel.part === p.id && state.sel.chip !== ci && z != null && z !== "pool") { placeChip(p, state.sel.chip, parseInt(z, 10)); return; }
        state.sel = (state.sel && state.sel.part === p.id && state.sel.chip === ci) ? null : { part: p.id, chip: ci };
        refreshDnd(p, '.dchip.sel');
        return;
      }
      if (zoneEl && state.sel && state.sel.part === p.id) {
        var zz = zoneEl.getAttribute("data-zone");
        placeChip(p, state.sel.chip, zz === "pool" ? null : parseInt(zz, 10));
      }
    });
    app.addEventListener("keydown", function (ev) {           // Enter or Space does the same as a tap
      if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches(".dchip, .dnd-drop")) { ev.preventDefault(); ev.target.click(); }
    });
  }

  function bindPlay(q, last) {
    Array.prototype.forEach.call(app.querySelectorAll(".tab"), function (b) {
      b.addEventListener("click", function () { focusEvidence(b.getAttribute("data-ev"), true); });
    });

    Array.prototype.forEach.call(app.querySelectorAll("input[data-part]"), function (inp) {
      inp.addEventListener("change", onPick);
    });

    document.getElementById("prev").addEventListener("click", function () { go(state.qi - 1); });
    document.getElementById("next").addEventListener("click", function () {
      var missing = 0;
      if (last) {
        C.questions.forEach(function (qq) { qq.parts.forEach(function (p) { if (!isAnswered(p)) missing++; }); });
        if (missing && !state.warned) {
          state.warned = true;
          document.getElementById("warn").textContent = missing + " answer(s) are not complete yet. Go back to finish them, or press Submit again to finish anyway.";
          return;
        }
        finish();
      } else {
        go(state.qi + 1);
      }
    });

    document.getElementById("hint").addEventListener("click", function () {
      var warn = document.getElementById("warn");
      if (state.hints[q.id]) { warn.textContent = "You already used the hint for this question."; return; }
      if (hintsUsed() >= S.maxHints) { warn.textContent = "No hints left. You can use at most " + S.maxHints + "."; return; }
      state.hints[q.id] = true;
      document.getElementById("hintArea").innerHTML = '<div class="hintbox"><b>Hint:</b> ' + esc(q.hint) + "</div>";
      warn.textContent = "";
      tick();
    });
  }

  function go(i) {
    state.qi = i;
    state.sel = null;
    state.warned = false;
    var ev = C.questions[i].evidence;
    if (ev) state.ev = ev;
    renderPlay();
    window.scrollTo(0, 0);
  }

  function findPart(id) {
    for (var i = 0; i < C.questions.length; i++) {
      for (var j = 0; j < C.questions[i].parts.length; j++) {
        if (C.questions[i].parts[j].id === id) return C.questions[i].parts[j];
      }
    }
    return null;
  }

  function onPick(ev) {
    var inp = ev.target;
    var p = findPart(inp.getAttribute("data-part"));
    var oi = parseInt(inp.getAttribute("data-oi"), 10);
    state.warned = false;
    if (p.type === "radio") {
      state.answers[p.id] = oi;
    } else {
      var cur = (state.answers[p.id] || []).slice();
      var at = cur.indexOf(oi);
      if (inp.checked && at === -1) cur.push(oi);
      if (!inp.checked && at > -1) cur.splice(at, 1);
      state.answers[p.id] = cur;
    }
    // refresh visual state of this fieldset
    var count = p.type === "check" ? state.answers[p.id].length : 0;
    Array.prototype.forEach.call(app.querySelectorAll('input[name="' + p.id + '"]'), function (el) {
      el.parentNode.classList.toggle("sel", el.checked);
      if (p.type === "check") {
        var off = !el.checked && count >= p.pick;
        el.disabled = off;
        el.parentNode.classList.toggle("dis", off);
      }
    });
    var counter = app.querySelector('[data-count="' + p.id + '"]');
    if (counter) counter.textContent = count;
    var dots = app.querySelectorAll(".dots span");
    C.questions.forEach(function (qq, i) { dots[i].classList.toggle("done", qq.parts.every(isAnswered)); });
    document.getElementById("warn").textContent = "";
  }

  /* ---------- certificate ---------- */
  var EMBLEM =
    '<svg class="emblem" viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="56" fill="#f2b84b" stroke="#b8842a" stroke-width="4"/>' +
      '<circle cx="60" cy="60" r="46" fill="#fff7e0" stroke="#b8842a" stroke-width="2" stroke-dasharray="3 4"/>' +
      '<path d="M60 24l26 9v20c0 17-11 28-26 35-15-7-26-18-26-35V33z" fill="#1a2740"/>' +
      '<circle cx="54" cy="50" r="12" fill="none" stroke="#f2b84b" stroke-width="5"/>' +
      '<path d="M63 59l12 12" stroke="#f2b84b" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M48.5 50l4.5 4.5 8-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  function certificateHTML(r) {
    var date = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    return '<section class="certificate" id="certificate" aria-label="Certificate of achievement"><div class="cert-inner">' +
      '<div class="cert-emblem">' + EMBLEM + "</div>" +
      '<div class="cert-kicker">Phish Detectives</div>' +
      '<h2 class="cert-title">Certificate of Achievement</h2>' +
      '<p class="cert-line">This certificate is proudly awarded to</p>' +
      '<div class="cert-team">' + avatarHTML(state.avatar, "cert-avatar") + '<span class="cert-name">' + esc(state.team) + "</span></div>" +
      '<p class="cert-line">for solving <b>' + esc(C.title) + "</b> and earning the rank of</p>" +
      '<div class="cert-rank">' + esc(r.rank) + "</div>" +
      '<p class="cert-line">with a score of <b>' + r.total + " points</b> in " + fmt(state.elapsed) + ".</p>" +
      '<div class="cert-foot"><div class="cert-sig"><span>' + esc(date) + "</span><small>Date</small></div>" +
      '<div class="cert-sig"><span>Phish Detectives Training Team</span><small>Awarded by</small></div></div>' +
    "</div></section>";
  }

  /* print either the whole results page (with the certificate) or only the certificate */
  function printMode(mode) {
    var st = document.createElement("style");
    st.textContent = mode === "cert" ? "@page{size:A4 landscape;margin:10mm}" : "@page{size:A4 portrait;margin:12mm}";
    document.head.appendChild(st);
    document.body.classList.add("print-" + mode);
    function done() {
      document.body.classList.remove("print-cert", "print-results");
      if (st.parentNode) st.parentNode.removeChild(st);
      window.removeEventListener("afterprint", done);
    }
    window.addEventListener("afterprint", done);
    window.print();
  }

  function reviewDndHTML(p, pts) {
    var chips = [], a = state.answers[p.id];
    var chip = function (ok, txt) { chips.push('<span class="chip ' + (ok ? "ok" : "no") + '">' + (ok ? "Correct: " : "Not quite: ") + txt + "</span>"); };
    if (p.type === "sort") {
      var m = a || {};
      p.items.forEach(function (it, i) {
        var ok = m[i] === it.b;
        chip(ok, esc(it.t) + " &rarr; " + (m[i] == null ? "no answer" : esc(p.buckets[m[i]])) + (ok ? "" : " (should be: " + esc(p.buckets[it.b]) + ")"));
      });
    } else if (p.type === "match") {
      var mm = a || {}, all = chipsOf(p);
      p.pairs.forEach(function (pr, k) {
        var c = null;
        Object.keys(mm).forEach(function (key) { if (mm[key] === k) c = parseInt(key, 10); });
        var ok = c === k;
        chip(ok, esc(pr.p) + " &rarr; " + (c == null ? "no answer" : esc(all[c])) + (ok ? "" : " (best match: " + esc(pr.a) + ")"));
      });
    } else {
      var cur = a || state.order[p.id];
      if (!state.touched[p.id]) chips.push('<span class="chip no">No answer</span>');
      else cur.forEach(function (ii, pos) { chip(ii === pos, (pos + 1) + ". " + esc(p.items[ii])); });
      if (pts < partPoints(p)) chips.push('<span class="chip miss">Correct order: ' + p.items.map(function (t, i) { return (i + 1) + ". " + esc(t); }).join(" &rarr; ") + "</span>");
    }
    return '<div class="rpart"><div class="q">' + esc(p.text) + '</div><div class="chips">' + chips.join("") + '</div><p class="why">' + esc(p.explain) + " <b>(" + pts + "/" + partPoints(p) + ")</b></p></div>";
  }

  /* ---------- results ---------- */
  function renderResults() {
    var r = state.result;
    var earned = r.total >= CERT_MIN;
    var reviews = C.questions.map(function (q) {
      var got = 0;
      var partsHTML = q.parts.map(function (p) {
        var pts = scorePart(p); got += pts;
        if (p.type === "sort" || p.type === "match" || p.type === "order") return reviewDndHTML(p, pts);
        var a = state.answers[p.id];
        var chosen = p.type === "radio" ? (a == null ? [] : [a]) : (a || []);
        var chips = chosen.map(function (i) {
          return '<span class="chip ' + (p.options[i].ok ? "ok" : "no") + '">' + (p.options[i].ok ? "Correct: " : "Not quite: ") + esc(p.options[i].t) + "</span>";
        }).join("");
        if (!chosen.length) chips = '<span class="chip no">No answer</span>';
        var missed = "";
        if (p.type === "radio" && (a == null || !p.options[a].ok)) {
          p.options.forEach(function (o) { if (o.ok) missed += '<span class="chip miss">Best answer: ' + esc(o.t) + "</span>"; });
        }
        return '<div class="rpart"><div class="q">' + esc(p.text) + '</div><div class="chips">' + chips + missed + '</div><p class="why">' + esc(p.explain) + " <b>(" + pts + "/" + partPoints(p) + ")</b></p></div>";
      }).join("");
      return '<article class="review"><h3><span>' + esc(q.title) + '</span><span class="score">' + got + " / " + questionPoints(q) + "</span></h3>" + partsHTML + "</article>";
    }).join("");

    app.innerHTML =
      '<section class="hero">' +
        '<div class="ring" style="--pct:' + Math.min(100, r.total) + '"><div class="in"><div class="big">' + r.total + '</div><div class="of">points</div></div></div>' +
        "<div>" +
          '<div class="rank">' + esc(r.rank) + "</div>" +
          "<h1>Case closed, " + esc(state.team) + "!</h1>" +
          '<p class="calc">Answers ' + r.base + " &minus; hints " + r.penalty + " + speed bonus " + r.bonus + " &nbsp;|&nbsp; Time " + fmt(state.elapsed) + "</p>" +
          '<div class="actions"><button class="btn" id="again">Play again</button><button class="btn ghost" id="print">Print results</button>' + (earned ? '<button class="btn ghost" id="printCert">Print certificate</button>' : "") + "</div>" +
          (earned ? "" : '<p class="cert-locked">The certificate is awarded for ' + CERT_MIN + " points or more. You scored " + r.total + ". Play again to earn it!</p>") +
        "</div>" +
      "</section>" +
      (earned ? certificateHTML(r) : "") +
      '<div class="cols">' +
        "<div><h2>Case review</h2>" + reviews + "</div>" +
        "<aside>" +
          '<div class="rules"><h2>The 3 golden rules</h2><ol>' + C.rules.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>" +
          '<div class="sidebox board"><h3>Top teams on this computer</h3>' + boardHTML() + "</div>" +
        "</aside>" +
      "</div>";
    document.getElementById("again").addEventListener("click", renderIntro);
    document.getElementById("print").addEventListener("click", function () { printMode("results"); });
    var pc = document.getElementById("printCert");
    if (pc) pc.addEventListener("click", function () { printMode("cert"); });
  }

  bindDnd();
  renderIntro();
})();
