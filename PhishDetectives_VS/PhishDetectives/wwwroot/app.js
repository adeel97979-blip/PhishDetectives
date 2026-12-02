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
  function partPoints(p) { return p.type === "check" && p.mode !== "all" ? p.pick * p.per : p.points; }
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
    return p.type === "radio" ? a != null : !!a && a.length === p.pick;
  }

  /* ---------- game flow ---------- */
  function newGame(team) {
    var order = {};
    C.questions.forEach(function (q) {
      q.parts.forEach(function (p) {
        var idx = p.options.map(function (_, i) { return i; });
        order[p.id] = p.keepOrder ? idx : shuffle(idx);
      });
    });
    state = { team: team, start: Date.now(), qi: 0, answers: {}, order: order, hints: {}, ev: "e1", warned: false, screen: "play" };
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
    board.push({ team: state.team, score: state.result.total, rank: state.result.rank, time: state.elapsed });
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
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(r.team) + "</td><td>" + r.score + "</td><td>" + fmt(r.time) + "</td></tr>";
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
            "<li><b>7 questions, 100 points.</b> Choose the best answers.</li>" +
            "<li><b>Speed bonus:</b> finish within 20 minutes for +" + S.bonusPoints + " points.</li>" +
            "<li><b>Hints:</b> up to " + S.maxHints + ", each costs " + S.hintCost + " points.</li>" +
            "<li><b>Teams of 2 to 4</b> work best. Discuss before you answer.</li>" +
          "</ul>" +
          '<form id="startForm">' +
            '<div class="field"><label for="team">Team name</label><input id="team" maxlength="28" placeholder="e.g. The Phish Finders" autocomplete="off"></div>' +
            '<button class="btn" type="submit">Open the case file</button>' +
          "</form>" +
          '<div class="board"><h3>Top teams on this computer</h3>' + boardHTML() + "</div>" +
        "</aside>" +
      "</div>";
    document.getElementById("startForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = document.getElementById("team").value.trim() || "Team Detective";
      newGame(name);
    });
  }

  /* ---------- play ---------- */
  function renderPlay() {
    var q = C.questions[state.qi];
    var last = state.qi === C.questions.length - 1;

    var tabs = C.evidence.map(function (e) {
      return '<button class="tab" role="tab" data-ev="' + e.id + '" aria-selected="' + (state.ev === e.id) + '">' + esc(e.tab) + "</button>";
    }).join("");

    var parts = q.parts.map(function (p) {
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
          '<div class="panel-head"><h2>Evidence board</h2><span class="muted" style="font-size:13px">Click a tab to switch</span></div>' +
          '<div class="tabs" role="tablist">' + tabs + "</div>" +
          '<div class="evidence" id="evBody">' + evidenceHTML(evidenceById(state.ev)) + "</div>" +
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
    tick();
  }

  function bindPlay(q, last) {
    Array.prototype.forEach.call(app.querySelectorAll(".tab"), function (b) {
      b.addEventListener("click", function () {
        state.ev = b.getAttribute("data-ev");
        Array.prototype.forEach.call(app.querySelectorAll(".tab"), function (t) { t.setAttribute("aria-selected", t === b ? "true" : "false"); });
        document.getElementById("evBody").innerHTML = evidenceHTML(evidenceById(state.ev));
      });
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

  /* ---------- results ---------- */
  function renderResults() {
    var r = state.result;
    var reviews = C.questions.map(function (q) {
      var got = 0;
      var partsHTML = q.parts.map(function (p) {
        var pts = scorePart(p); got += pts;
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
          '<div class="actions"><button class="btn" id="again">Play again</button><button class="btn ghost" id="print">Print results</button></div>' +
        "</div>" +
      "</section>" +
      '<div class="cols">' +
        "<div><h2>Case review</h2>" + reviews + "</div>" +
        "<aside>" +
          '<div class="rules"><h2>The 3 golden rules</h2><ol>' + C.rules.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>" +
          '<div class="sidebox board"><h3>Top teams on this computer</h3>' + boardHTML() + "</div>" +
        "</aside>" +
      "</div>";
    document.getElementById("again").addEventListener("click", renderIntro);
    document.getElementById("print").addEventListener("click", function () { window.print(); });
  }

  renderIntro();
})();
