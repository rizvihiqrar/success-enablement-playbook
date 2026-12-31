// The Triage Simulator: shows one scenario at a time, marks the answer with words and icons as well as colour, explains it,
// then shows Your Result with a review of every scenario. Nothing typed or chosen is stored or sent anywhere.
var PlaybookSimulator = (function () {
  var LETTERS = 'ABCDEFGH';

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function mount(findGuide) {
    var card = document.getElementById('sim');
    var result = document.getElementById('res');
    var picked = {};   // scenario index -> index of the choice the person made (the latest try)
    var queue = [];    // scenario indexes still to play in this round
    var pos = 0;
    var retry = false;

    function bestIndex(s) { return s.choices.findIndex(function (c) { return c.best; }); }
    function isRight(i) { return picked[i] === bestIndex(SCENARIOS[i]); }
    function missed() { return SCENARIOS.map(function (s, i) { return i; }).filter(function (i) { return !isRight(i); }); }

    function guideLink(s, text) {
      var g = findGuide(s.guide);
      var a = make('a', '', text.replace('{title}', g.title));
      a.href = g.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.appendChild(make('span', 'sr-only', ' (opens on GitHub)'));
      return a;
    }

    function begin(list, isRetry) {
      queue = list;
      pos = 0;
      retry = isRetry;
      result.hidden = true;
      card.hidden = false;
      question(false);
    }

    function question(moveFocus) {
      var si = queue[pos];
      var s = SCENARIOS[si];
      var g = findGuide(s.guide);
      card.replaceChildren();

      var top = make('div', 'sim-top');
      var prog = make('div', 'prog');
      prog.appendChild(make('span', '', 'Scenario ' + (pos + 1) + ' of ' + queue.length));
      queue.forEach(function (q, n) {
        var seg = make('i', n < pos ? 'done' : n === pos ? 'now' : '');
        seg.setAttribute('aria-hidden', 'true');
        prog.appendChild(seg);
      });
      top.appendChild(prog);
      if (g.topic) top.appendChild(make('span', 'tag', g.topic));
      card.appendChild(top);
      if (retry) card.appendChild(make('p', 'retry', 'Trying the scenarios you missed.'));

      var h = make('h2', '', s.title);
      h.tabIndex = -1;
      card.appendChild(h);
      card.appendChild(make('p', 'sit', s.situation));

      var list = make('ul', 'ch');
      var buttons = s.choices.map(function (c, n) {
        var li = make('li');
        var b = make('button');
        b.type = 'button';
        var k = make('span', 'k', LETTERS[n]);
        k.setAttribute('aria-hidden', 'true');
        b.appendChild(k);
        b.appendChild(make('span', 'tx', c.text));
        b.appendChild(make('span', 'st'));
        li.appendChild(b);
        list.appendChild(li);
        return b;
      });
      card.appendChild(list);

      var why = make('div', 'why');
      why.setAttribute('aria-live', 'polite');
      card.appendChild(why);
      var actions = make('div', 'sim-actions');
      card.appendChild(actions);

      var answered = false;
      buttons.forEach(function (b, n) {
        b.addEventListener('click', function () {
          if (answered) return;
          answered = true;
          choose(s, si, n, buttons, why, actions);
        });
      });
      if (moveFocus) h.focus();
    }

    function mark(b, cls, glyph, label) {
      b.classList.add(cls);
      b.querySelector('.k').textContent = glyph;
      b.querySelector('.st').textContent = label;
    }

    function choose(s, si, n, buttons, why, actions) {
      var best = bestIndex(s);
      var right = n === best;
      picked[si] = n;
      buttons.forEach(function (b) { b.setAttribute('aria-disabled', 'true'); });
      if (right) mark(buttons[n], 'sel-ok', '\u2713', 'Your answer: best first step');
      else {
        mark(buttons[n], 'sel-bad', '\u2715', 'Your answer: not the best');
        mark(buttons[best], 'is-best', '\u2713', 'Best first step');
      }
      var head = make('b', '', right ? 'Correct.' : 'Not the best first step.');
      why.appendChild(head);
      why.appendChild(make('span', '', s.choices[n].why + ' '));
      if (!right) why.appendChild(make('span', 'bestwhy', 'Best first step: ' + s.choices[best].why + ' '));
      why.appendChild(guideLink(s, 'Read the guide: {title} \u2192'));

      var next = make('button', 'btn pri', pos === queue.length - 1 ? 'See result' : 'Next scenario');
      next.type = 'button';
      next.addEventListener('click', function () {
        if (pos === queue.length - 1) showResult();
        else { pos += 1; question(true); }
      });
      actions.appendChild(next);
      next.focus();
    }

    function showResult() {
      var total = SCENARIOS.length;
      var right = total - missed().length;
      var miss = missed();
      card.hidden = true;
      result.hidden = false;
      result.replaceChildren();

      var h = make('h2', '', 'Your Result');
      h.tabIndex = -1;
      result.appendChild(h);

      var score = make('div', 'score');
      var ring = make('div', 'ring');
      ring.setAttribute('role', 'img');
      ring.setAttribute('aria-label', right + ' of ' + total + ' correct');
      ring.style.setProperty('--pct', String(Math.round(right * 100 / total)));
      ring.appendChild(make('span', '', right + '/' + total));
      score.appendChild(ring);
      var msg = make('div');
      msg.appendChild(make('b', '', right === total ? 'Well done.' : right === 0 ? 'Worth another go.' : 'Good start.'));
      msg.appendChild(make('br'));
      msg.appendChild(make('span', 'sub', 'You chose the best first step in ' + right + ' of ' + total + ' scenarios.' +
        (miss.length ? ' Read the guide for ' + (miss.length === 1 ? 'the one' : 'each one') + ' you missed.' : ' Every first step matches the guides.')));
      score.appendChild(msg);
      result.appendChild(score);

      var review = make('ul', 'rv');
      SCENARIOS.forEach(function (s, i) {
        var ok = isRight(i);
        var chosen = s.choices[picked[i]];
        var best = s.choices[bestIndex(s)];
        var li = make('li');
        var m = make('span', 'm ' + (ok ? 'ok' : 'bad'), ok ? '\u2713' : '\u2715');
        m.setAttribute('aria-label', ok ? 'Correct' : 'Missed');
        li.appendChild(m);
        var d = make('div');
        d.appendChild(make('b', '', s.title));
        d.appendChild(make('small', '', 'You chose: ' + chosen.text + (ok ? ' Best first step.' : '')));
        if (!ok) d.appendChild(make('small', '', 'Best first step: ' + best.text));
        li.appendChild(d);
        li.appendChild(guideLink(s, 'Guide'));
        review.appendChild(li);
      });
      result.appendChild(review);

      var actions = make('div', 'sim-actions');
      if (miss.length) {
        var again = make('button', 'btn pri', 'Try missed scenarios (' + miss.length + ')');
        again.type = 'button';
        again.addEventListener('click', function () { begin(miss, true); card.querySelector('h2').focus(); });
        actions.appendChild(again);
      }
      var restart = make('button', 'btn ' + (miss.length ? 'sec' : 'pri'), 'Start again');
      restart.type = 'button';
      restart.addEventListener('click', function () {
        picked = {};
        begin(SCENARIOS.map(function (s, i) { return i; }), false);
        card.querySelector('h2').focus();
      });
      actions.appendChild(restart);
      result.appendChild(actions);
      h.focus();
    }

    begin(SCENARIOS.map(function (s, i) { return i; }), false);
  }

  return { mount: mount };
})();
