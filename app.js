// The screens. All data stays in this browser's storage on the phone; the page can't send it anywhere.
(() => {
  const $ = s => document.querySelector(s), C = Core;
  const I = {
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.500 10.500Z"/>', walk: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.400"/><path d="M2.500 20c0-4 2.400-6 5.500-6s5.500 2 5.500 6M15.500 14.200c3.500-.6 6 1.300 6 5.300"/>',
    pen: '<path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 3L8 18.500 4 20ZM14.500 6l3 3"/>', train: '<path d="M3 13h4l2.500-7 4.500 13 2.500-6H21"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-6 8.500H9A9 9 0 0 1 3 11ZM8 7.500c0-2 1.500-2 1.500-4M13.500 7.500c0-2 1.500-2 1.500-4"/>', apple: '<path d="M12 8c-2-2-8-1.500-8 5 0 4.500 3 8 5.500 8 1 0 1.500-.5 2.500-.5s1.500.5 2.500.5c2.500 0 5.500-3.500 5.500-8 0-6.500-6-7-8-5ZM12 8c0-2.500 1-4.500 3.500-5"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', today: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 12.300l2.500 2.500 4.500-5"/>', week: '<rect x="3.500" y="5" width="17" height="15" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
    side: '<path d="M6 21V4M6 4.500c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>',
    goals: '<path d="M2.500 19.500l6.500-12 4.300 7.500 2.200-3.500 6 8Z"/>', down: '<path d="M6 9l6 6 6-6"/>',
    quarter: '<path d="M4 20V4M4 20h16M8 16v-4M12.500 16V8M17 16v-6"/>', more: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
    pause: '<path d="M9 6v12M15 6v12"/>', warn: '<path d="M12 4l9 16H3L12 4ZM12 10v4M12 17v.1"/>', cross: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500v5.500M12 16v.1"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>'
  };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n] || I.check}</svg>`;
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const DN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dm = k => `${+k.slice(8)} ${MN[+k.slice(5, 7) - 1]}`, dl = k => `${DN[C.dow(k)]} ${dm(k)}`;
  const span = (a, b) => a.slice(5, 7) === b.slice(5, 7) ? `${+a.slice(8)} to ${dm(b)}` : `${dm(a)} to ${dm(b)}`;

  // ---- storage ----
  let S = null, saving = Promise.resolve(), canSave = true;
  const db = new Promise((ok, no) => { const r = indexedDB.open('main-quests', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const get = async () => { const d = await db; return new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get('state'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  // Writes start at once, in the same moment as the tap, so closing the app straight away loses nothing.
  let conn; db.then(d => conn = d).catch(() => {});
  const save = () => saving = new Promise((ok, no) => {
    const put = d => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(JSON.stringify(S), 'state'); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); if (t.commit) t.commit(); };
    try { conn ? put(conn) : db.then(put).catch(no); } catch (e) { no(e); }
  }).then(() => { if (!canSave) { canSave = true; draw(); } }, () => { canSave = false; draw(); });

  // ---- state of the screen ----
  let view = 'today', open = false, goal = '', wq = null, wi = null, scored = -1e3, wk = null, forms = {}, T = C.today(), timer;
  const P = () => S.plan, D = () => S.data;
  const say = t => { $('#say').innerHTML = `<span>${esc(t)}</span>`; clearTimeout(timer); timer = setTimeout(() => $('#say').innerHTML = '', 3000); };
  const ask = (q, yes) => new Promise(ok => { const d = $('#ask'); d.querySelector('p').textContent = q; d.querySelector('[value=yes]').textContent = yes; d.returnValue = ''; d.onclose = () => ok(d.returnValue === 'yes'); d.showModal(); });

  // ---- pieces ----
  const LIGHT = { G: ['G', 'check', 'Green'], A: ['A', 'warn', 'Amber'], R: ['R', 'cross', 'Red'], P: ['R', 'cross', 'Red, no plan'], reach: ['B', 'today', 'Green in reach'], best: ['A', 'warn', 'Amber at best'], off: ['B', 'pause', 'Week off'] };
  const chip = l => `<span class="light ${LIGHT[l][0]}">${ic(LIGHT[l][1])}${LIGHT[l][2]}</span>`;
  const toGreen = s => s.n >= s.green ? 'Green reached' : `${s.green - s.n} to green`;
  const ring = (q, s) => { const c = 2 * Math.PI * 28; return `<div class="ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" stroke="#1C3B66"/>${s.n ? `<circle class="v" cx="32" cy="32" r="28" stroke="var(--${q})" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, s.n / s.total))}"/>` : ''}</svg><b>${s.n}</b></div>`; };
  const tone = q => q === P().quests[0].id ? 'work' : 'life';

  const noteForm = (h, k) => {
    const n = D().notes[k] || { text: '', skills: [] }, s = C.stageOf(P(), C.weekOf(P(), k)), on = C.has(D(), h.id, k);
    return `<div class="card note"><label for="txt">${esc(h.prompt || 'One line is enough.')}</label><textarea id="txt" rows="3" data-note="${k}" placeholder="${esc(h.sub)}">${esc(n.text)}</textarea><p class="f1" style="margin-top:8px">No patient details or staff names.</p>
      <p class="f1">Skill practised, if any</p><div class="chips">${P().stages[s].skills.map(x => `<button data-skill="${esc(x)}" data-k="${k}" aria-pressed="${n.skills.includes(x)}">${esc(x)}</button>`).join('')}</div>
      <button class="go" data-savenote="${h.id}" data-k="${k}">${on ? 'Save note' : 'Save note and tick'}</button>${on ? `<button class="link" data-tick="${h.id}" data-k="${k}">Remove the tick</button>` : ''}</div>`;
  };
  const row = ({ h, k }) => {
    const on = C.has(D(), h.id, k), s = C.stageOf(P(), C.weekOf(P(), k)), sub = h.targets ? 'Target ' + C.target(h, s, k) + (C.weekOf(P(), k) < C.weekOf(P(), T) ? '. Counts for last week' : '') : h.sub, note = h.kind === 'note';
    return `<button class="card hab ${on ? 'on' : ''}" style="--c:var(--${tone(h.quest)})" ${note ? `data-open="${h.id}" aria-expanded="${open}"` : `data-tick="${h.id}" data-k="${k}" aria-pressed="${on}"`}><span class="tile">${ic(h.icon)}</span><span><strong>${esc(h.todayName || h.name)}${note && on ? '<span class="vh">, ticked</span>' : ''}</strong><span>${esc(sub)}</span><span class="min">Bad week: ${esc(h.min)}</span></span><span class="tick">${ic('check')}</span></button>${note && open ? noteForm(h, k) : ''}`;
  };

  const checkCard = ({ q, w }) => {
    const c = C.check(D(), q.id, w), s = C.score(P(), D(), q.id, w), id = C.checkKey(q.id, w), l = s.level, f = forms[id];
    const late = C.weekOf(P(), T) !== w ? ` for ${span(C.monday(P(), w), C.add(C.monday(P(), w), 6))}` : '';
    if (c && !f) return `<section class="card"><div class="row"><h2>${esc(q.checkName)}${late}</h2>${chip(C.light(P(), D(), q.id, w, T) === 'P' ? 'P' : l)}</div><p class="mut" style="margin-top:8px">Saved. ${s.n} of ${s.total} ticks.${c.plan ? ' Plan: ' + esc(c.plan) : ''}</p><div class="row"><button class="link" data-edit="${id}">Change it</button>${q.extras ? '<button class="go quiet" style="margin-top:4px" data-backup>Save a backup</button>' : ''}</div></section>`;
    const v = f || {}, last = q.extras && !C.over(P(), w, T) && T === C.add(C.monday(P(), w), 6);
    const wd = C.add(C.monday(P(), w), q.checkDay), weight = f && f.weight !== undefined ? f.weight : D().weights[wd] ?? '';
    return `<section class="card" data-form="${id}"><div class="row"><h2>${esc(q.checkName)}${late}</h2>${chip(l)}</div><p class="mut" style="margin-top:8px">${s.n} of ${s.total} ticks. ${l === 'G' ? 'Nothing to plan.' : l === 'A' ? 'Amber needs a one-line plan, or it turns red.' : 'Under half. A one-line plan helps, but it stays red.'}${last ? ' Tonight’s bedtime is ticked tomorrow and still counts.' : ''}</p>
      ${l === 'G' ? '' : `<input id="plan-${id}" data-f="plan" aria-label="Plan for next week" placeholder="Next week I will…" value="${esc(v.plan)}">`}
      ${q.extras ? `<label class="f1" for="kg-${id}">Weigh-in (kg)</label><input id="kg-${id}" data-f="weight" inputmode="decimal" placeholder="Leave blank to skip" value="${esc(weight)}"><p class="f1" id="cl-${id}">${esc(q.extras.count)}</p><div class="step" role="group" aria-labelledby="cl-${id}"><button data-n="-1" aria-label="One fewer">−</button><output>${v.count ?? 'Not set'}</output><button data-n="1" aria-label="One more">+</button></div><p class="f1">For the record only. Neither is scored.</p>` : ''}
      <button class="go" data-check="${id}">Save check-in</button></section>`;
  };
  // On the first days of a stage: move the alarm that changed.
  const alarmCard = () => {
    const w = C.weekOf(P(), T); if (w < 0 || w >= P().weeks) return '';
    const s = C.stageOf(P(), w), ch = s ? P().alarms.filter(a => a.times[s] !== a.times[s - 1]) : [];
    return !ch.length || D().seen['alarm-' + s] ? '' : `<section class="card"><h2>Move your alarm</h2><p class="mut" style="margin-top:8px">${ch.map(a => `In Clock, change “${esc(a.name)}” from ${a.times[s - 1]} to <b style="color:var(--ink)">${a.times[s]}</b>.`).join(' ')}</p><button class="go" data-seen="alarm-${s}">Done</button></section>`;
  };
  const broken = () => canSave ? '' : `<section class="card"><div class="row"><h2>Not saving</h2><span class="light R">${ic('cross')}Problem</span></div><p class="mut" style="margin-top:8px">This phone refused to save your last change. Save a backup now, then close and reopen the app.</p><button class="go" data-backup>Save a backup</button></section>`;

  // ---- screens ----
  const hero = (h1, d, big, p) => `<section class="hero">${Art.scene(p)}<div><h1>${h1}</h1><p class="d">${d}</p></div><p class="big">${big}</p></section>`;
  const today = () => {
    const w = C.weekOf(P(), T), L = C.list(P(), D(), T);
    if (w < 0) { const n = C.diff(T, P().start); return hero(dl(T), `Starts ${dl(P().start)}`, `${n}<small>day${n === 1 ? '' : 's'} to go</small>`, 0) + `<section class="card"><h2>Before you start</h2><p class="mut" style="margin-top:8px">Set your alarms from the More tab. Ticking opens on ${dl(P().start)}.</p><button class="go" data-go="more">See the alarms</button></section>` + wheelCard(); }
    const n = L.filter(x => C.has(D(), x.h.id, x.k)).length, cu = C.catchUp(P(), D(), T);
    if (w >= P().weeks) return hero(dl(T), 'The 12 weeks are done', 'Review<small>time</small>', 1) + (L.length ? `<div class="sec"><h2>One last tick</h2></div>${L.map(row).join('')}` : '') + C.checksDue(P(), D(), T).map(checkCard).join('') + wheelCard() + `<button class="go" data-go="quarter">See your review</button>`;
    const all = L.length && n === L.length;
    return hero(dl(T), `Week ${w + 1} of ${P().weeks}`, L.length ? `${n}<small>of ${L.length} done</small>` : '<small>Nothing to tick today</small>', L.length ? n / L.length : 1) + broken() +
      `<div class="rings">${P().quests.map(q => { if (C.isOff(P(), D(), q.id, w)) return `<button class="card" data-go="week"><span><strong style="color:var(--ink)">${esc(q.name)}</strong><span>Week off. Not scored.</span></span></button>`; const s = C.score(P(), D(), q.id, w); return `<button class="card" data-go="week">${ring(tone(q.id), s)}<span><strong style="color:var(--ink)">${esc(q.name)}</strong><span>of ${s.total} ticks</span><span>${toGreen(s)}</span></span></button>`; }).join('')}</div>` + alarmCard() +
      `<div class="sec"><h2>Today</h2><span>${all ? 'All done' : 'Tap to tick'}</span></div>${L.map(row).join('')}` +
      (cu.length ? `<div class="sec"><h2>Catch up</h2><span>Missed earlier this week</span></div>${cu.map(row).join('')}` : '') + C.checksDue(P(), D(), T).map(checkCard).join('') + wheelCard();
  };

  const grid = (q, w) => {
    const s = C.stageOf(P(), w), r = C.score(P(), D(), q.id, w), mon = C.monday(P(), w), c = tone(q.id);
    const cell = (h, i) => {
      const k = C.add(mon, i), lim = h.lastNight ? C.add(T, -1) : T, due = h.days.includes(i), on = C.has(D(), h.id, k);
      if (!due && !h.anyDay && !on) return '<span class="x">·</span>';
      if (k > lim) return due ? '<span class="x f"></span>' : '<span class="x">·</span>';
      return `<button class="${due ? '' : 'off'}" data-tick="${h.id}" data-k="${k}" aria-pressed="${on}" aria-label="${esc(h.name)}, ${DN[i]}">${ic('check')}</button>`;
    };
    const off = C.isOff(P(), D(), q.id, w), sw = q.leave ? `<button class="go quiet" data-off="${C.checkKey(q.id, w)}" data-to="${off ? 0 : 1}">${off ? 'Score this week after all' : 'Mark as a week off'}</button>` : '';
    if (off) return `<section class="card" style="--c:var(--${c})"><div class="row"><h2>${esc(q.long)}</h2>${chip('off')}</div><p class="mut" style="margin-top:8px">Not asked for and not scored this week.</p>${sw}</section>`;
    const notes = P().habits.some(h => h.quest === q.id && h.kind === 'note') ? [0, 1, 2, 3, 4, 5, 6].map(i => C.add(mon, i)).filter(k => D().notes[k] && (D().notes[k].text || D().notes[k].skills.length)) : [];
    const sk = notes.filter(k => D().notes[k].skills.length).length, aim = P().stages[s].skillAim, ck = C.check(D(), q.id, w), past = C.add(mon, q.checkDay) <= T, onToday = C.checksDue(P(), D(), T).some(x => x.q === q && x.w === w);
    return `<section class="card" style="--c:var(--${c})"><div class="row"><h2>${esc(q.long)}</h2>${chip(C.light(P(), D(), q.id, w, T))}</div><div class="row" style="justify-content:flex-start;margin-top:12px">${ring(c, r)}<div><strong>${r.n} of ${r.total} ticks</strong><p class="mut">${toGreen(r)}</p></div></div>
      <div class="bar"><i style="width:${Math.min(100, r.n / r.total * 100)}%"></i><u style="left:${r.green / r.total * 100}%"></u><em style="left:${r.green / r.total * 100}%">Green from ${r.green}</em></div>
      <table class="g"><thead><tr>${DN.map((d, i) => `<th scope="col" class="${C.add(mon, i) === T ? 'now' : ''}" aria-label="${d}">${d[0]}</th>`).join('')}</tr></thead>${C.habits(P(), s, q.id).map(h => `<tbody><tr><th class="h" colspan="7" scope="rowgroup">${esc(h.name)}${h.cap && h.cap < 7 ? ` (${h.cap} a week)` : ''}</th></tr><tr>${DN.map((_, i) => `<td>${cell(h, i)}</td>`).join('')}</tr></tbody>`).join('')}</table>
      ${notes.length ? `<ul class="list">${notes.map(k => `<li><b>${DN[C.dow(k)]}</b><span>${esc(D().notes[k].text)}</span>${D().notes[k].skills.length ? `<span>Skill: ${esc(D().notes[k].skills.join(', '))}</span>` : ''}</li>`).join('')}</ul>` : ''}${notes.length && aim ? `<p class="mut">Skill practised on ${sk} of ${aim} days aimed for. Not scored.</p>` : ''}${sw}</section>` +
      (past && !onToday ? checkCard({ q, w }) : '');
  };
  const week = () => {
    const now = Math.max(0, Math.min(P().weeks - 1, C.weekOf(P(), T))), w = wk ?? now, mon = C.monday(P(), w);
    return `<section class="card" style="margin-top:0"><div class="arr"><button data-wk="${w - 1}" aria-label="Previous week" ${w ? '' : 'disabled'}>${ic('left')}</button><div><h2>Week ${w + 1} of ${P().weeks}</h2><span class="mut">${span(mon, C.add(mon, 6))}</span></div><button data-wk="${w + 1}" aria-label="Next week" ${w < P().weeks - 1 ? '' : 'disabled'}>${ic('right')}</button></div><div class="weeks" aria-hidden="true">${Array.from({ length: P().weeks }, (_, i) => `<i class="${i === w ? 'n' : i <= now ? 'p' : ''}"></i>`).join('')}</div><div class="wl">${P().stages.map(s => `<span>${esc(s.name)}</span>`).join('')}</div></section>${P().quests.map(q => grid(q, w)).join('')}<p class="cap">Tap any past day to fill in a tick you missed. Dashed boxes are still to come${P().habits.some(h => h.anyDay) ? '; dotted ones are for a session you moved' : ''}.</p>`;
  };

  const chart = () => {
    const pts = Object.entries(D().weights).sort((a, b) => a[0] < b[0] ? -1 : 1); if (pts.length < 2) return '<p class="mut" style="margin-top:8px">The line starts after two weigh-ins.</p>';
    const W = 360, H = 170, l = 34, r = 34, t = 14, b = 26, v = pts.map(p => +p[1]), lo = Math.floor(Math.min(...v) - .3), hi = Math.ceil(Math.max(...v) + .3), a = pts[0][0], n = C.diff(a, pts.at(-1)[0]) || 1;
    const x = k => l + C.diff(a, k) / n * (W - l - r), y = z => t + (hi - z) / (hi - lo) * (H - t - b), step = Math.max(1, Math.ceil((hi - lo) / 4)), g = [];
    for (let z = lo; z <= hi; z += step) g.push(z);
    let path = ''; pts.forEach(([k, z], i) => path += `${i && C.diff(pts[i - 1][0], k) <= 14 ? 'L' : 'M'}${x(k).toFixed(1)} ${y(z).toFixed(1)}`);
    const e = pts.at(-1);
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight from ${v[0]} kg on ${dm(a)} to ${e[1]} kg on ${dm(e[0])}">${g.map(z => `<path d="M${l} ${y(z)}H${W - r}" stroke="var(--line)"/><text x="${l - 6}" y="${y(z) + 4}" text-anchor="end">${z}</text>`).join('')}<path d="${path}" fill="none" stroke="var(--life)" stroke-width="2" stroke-linejoin="round"/>${pts.map(([k, z]) => `<circle cx="${x(k)}" cy="${y(z)}" r="2.500" fill="var(--life)"/>`).join('')}<circle cx="${x(e[0])}" cy="${y(e[1])}" r="5" fill="var(--life)" stroke="var(--card)" stroke-width="2"/><text x="${l}" y="${H - 6}">${dm(a)}</text><text x="${W - r}" y="${H - 6}" text-anchor="end">${dm(e[0])}</text></svg><p class="mut">Latest: ${esc(e[1])} kg on ${dm(e[0])}. A gap in the line means over two weeks without a reading.</p>`;
  };
  // ---- Wheel of Life ----
  const wheelSvg = (s, was) => {
    const A = C.wheelAreas(P()), n = A.length, R = 104, xy = (i, r) => { const a = (i / n * 360 - 90) * Math.PI / 180; return [180 + r * Math.cos(a), 150 + r * Math.sin(a)].map(v => v.toFixed(1)); };
    const seg = (i, r, at) => `<path d="M180 150L${xy(i, r)}A${r} ${r} 0 0 1 ${xy(i + 1, r)}Z" ${at}/>`;
    return `<svg class="ch" viewBox="0 0 360 300" role="img" aria-label="Wheel of Life. ${A.map(a => `${esc(a.name)} ${s[a.id] || 'not scored'}`).join(', ')}">${A.map((_, i) => seg(i, R, 'fill="var(--raised)" stroke="var(--line)"')).join('')}${A.map((a, i) => s[a.id] ? seg(i, s[a.id] / 10 * R, `fill="var(--${a.group.c})" stroke="var(--card)" stroke-width="2"`) : '').join('')}<circle cx="180" cy="150" r="${R / 2}" fill="none" stroke="var(--edge)" stroke-dasharray="2 5"/>${was ? A.map((a, i) => { const r = was[a.id] / 10 * R; return was[a.id] ? `<path d="M${xy(i, r)}A${r} ${r} 0 0 1 ${xy(i + 1, r)}" fill="none" stroke="#fff" stroke-width="2.500" stroke-dasharray="5 3"/>` : ''; }).join('') : ''}${A.map((a, i) => { const [x, y] = xy(i + .5, R + 12), e = +x > 190 ? 'start' : +x < 170 ? 'end' : 'middle'; return `<text x="${x}" y="${+y + 4}" text-anchor="${e}" class="wt">${esc(a.name)}</text>`; }).join('')}</svg>`;
  };
  const wheelCard = () => { // the nudge on Today
    const due = C.wheelDue(P(), D(), T); if (!due || (due === 'start' && D().seen['wheel-start'])) return '';
    return `<section class="card"><h2>${due === 'start' ? 'Score your starting wheel' : 'Monthly Wheel of Life'}</h2><p class="mut" style="margin-top:8px">Nine quick scores${due === 'start' ? ' to compare each month against' : ', then one thing to change'}. About two minutes.</p><button class="go" data-wheel>${D().draft ? 'Carry on' : 'Start'}</button>${due === 'start' ? '<button class="link" data-seen="wheel-start">Not now</button>' : ''}</section>`;
  };
  const scoring = () => {
    const W = P().wheel, A = C.wheelAreas(P()), s = D().draft.s, a = A[wq], left = A.filter(x => !s[x.id]).length;
    if (a) return `<section class="card" style="margin-top:0;--c:var(--${a.group.c})"><div class="row"><span class="mut">${esc(a.group.name)}</span><span class="mut">${wq + 1} of ${A.length}</span></div><h2 class="wa">${esc(a.name)}</h2><p class="mut">${esc(a.hint)}</p><p style="margin-top:12px">${esc(W.question)}</p><div class="ten" role="group" aria-label="Score for ${esc(a.name)}">${Array.from({ length: 10 }, (_, i) => `<button data-score="${i + 1}" aria-pressed="${s[a.id] === i + 1}">${i + 1}</button>`).join('')}</div><div class="row"><button class="link" data-wq="${wq - 1}" ${wq ? '' : 'hidden'}>Back</button><button class="link" data-wstop>Finish later</button></div>${wheelSvg(s)}</section>`;
    return `<section class="card" style="margin-top:0"><h2>Check your wheel</h2>${wheelSvg(s)}<p class="mut">Tap a score to change it.</p>${W.groups.map(g => `<p class="f1">${esc(g.name)}</p><div class="chips" style="margin-bottom:0">${g.areas.map(x => `<button data-wq="${A.findIndex(y => y.id === x.id)}">${esc(x.name)} <b>${s[x.id] || '?'}</b></button>`).join('')}</div>`).join('')}<label class="f1" for="wn">One thing to change before the next wheel</label><textarea id="wn" rows="2" data-wnote placeholder="Small enough to fit around the main quests">${esc(D().draft.note)}</textarea><button class="go" data-wsave ${left ? 'disabled' : ''}>${left ? `${left} still to score` : 'Save this wheel'}</button><button class="link" data-wstop>Finish later</button></section>`;
  };
  const wheel = () => {
    const W = P().wheel, k = C.wheelDays(D()); if (!W) return '';
    const go = (t, q) => `<button class="go ${q ? 'quiet' : ''}" data-wheel>${t}</button>`;
    if (!k.length) return `<section class="card" style="margin-top:0"><h2>Wheel of Life</h2><p class="mut" style="margin-top:8px">Score nine parts of your life out of 10 once a month and watch how they move. Your first wheel is the starting point.</p>${go(D().draft ? 'Carry on scoring' : 'Score your starting wheel')}</section>`;
    const A = C.wheelAreas(P()), i = Math.min(wi ?? k.length - 1, k.length - 1), e = D().wheel[k[i]], p = i ? D().wheel[k[i - 1]].s : null, cols = k.slice(Math.max(0, i - 3), i + 1), sm = d => `${+d.slice(8)} ${MN[+d.slice(5, 7) - 1].slice(0, 3)}`, next = W.due.find(d => d > T);
    const diffs = p ? A.map(a => [a.name, e.s[a.id] - p[a.id]]).filter(x => x[1]) : [], low = Math.min(...A.map(a => e.s[a.id] || 10));
    const word = x => `${x[0]} ${x[1] > 0 ? 'up' : 'down'} ${Math.abs(x[1])}`;
    return `<section class="card" style="margin-top:0"><div class="arr"><button data-wi="${i - 1}" aria-label="Earlier wheel" ${i ? '' : 'disabled'}>${ic('left')}</button><div><h2>Wheel of Life</h2><span class="mut">${dm(k[i])} ${k[i].slice(0, 4)}</span></div><button data-wi="${i + 1}" aria-label="Later wheel" ${i < k.length - 1 ? '' : 'disabled'}>${ic('right')}</button></div>
      ${wheelSvg(e.s, p)}${p ? `<p class="mut">The dashed white line is ${dm(k[i - 1])}. ${diffs.length ? esc(diffs.map(word).join(', ')) + '.' : 'No change.'}</p>` : ''}<p class="mut">Lowest: ${esc(A.filter(a => e.s[a.id] === low).map(a => a.name).join(', '))} (${low}).</p>
      <table class="wh"><thead><tr><th scope="col"><span class="vh">Area</span></th>${cols.map(d => `<th scope="col">${sm(d)}</th>`).join('')}</tr></thead>${W.groups.map(g => `<tbody style="--c:var(--${g.c})"><tr class="gr"><th scope="row">${esc(g.name)}</th>${cols.map(d => `<td>${C.wheelAvg(g.areas, D().wheel[d].s)}</td>`).join('')}</tr>${g.areas.map(a => `<tr><th scope="row">${esc(a.name)}</th>${cols.map(d => `<td>${D().wheel[d].s[a.id] || '–'}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}</table>
      ${e.note ? `<p class="f1">One thing to change</p><p>${esc(e.note)}</p>` : ''}${k.length > 1 ? trend(k) : ''}
      ${D().draft ? go('Carry on scoring') : go(D().wheel[T] ? 'Change today’s scores' : 'Score a new wheel', !C.wheelDue(P(), D(), T))}${next ? `<p class="cap">Next one due ${dl(next)}.</p>` : ''}</section>`;
  };
  const trend = k => {
    const n = C.diff(k[0], k.at(-1)) || 1, x = d => 24 + C.diff(k[0], d) / n * 312, y = v => 12 + (10 - v) / 9 * 108, G = P().wheel.groups;
    return `<p class="f1">Average for each part</p><svg class="ch" viewBox="0 0 360 142" role="img" aria-label="${G.map(g => `${esc(g.name)} from ${C.wheelAvg(g.areas, D().wheel[k[0]].s)} to ${C.wheelAvg(g.areas, D().wheel[k.at(-1)].s)}`).join(', ')}">${[1, 5, 10].map(v => `<path d="M24 ${y(v)}H336" stroke="var(--line)"/><text x="16" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${G.map(g => { const q = k.map(d => [x(d), C.wheelAvg(g.areas, D().wheel[d].s)]).filter(z => z[1]).map(z => [z[0].toFixed(1), y(z[1]).toFixed(1)]); return `<path d="M${q.map(z => z.join(' ')).join('L')}" fill="none" stroke="var(--${g.c})" stroke-width="2.500"/>${q.map(z => `<circle cx="${z[0]}" cy="${z[1]}" r="3.500" fill="var(--${g.c})"/>`).join('')}`; }).join('')}<text x="24" y="138">${dm(k[0])}</text><text x="336" y="138" text-anchor="end">${dm(k.at(-1))}</text></svg><div class="lg">${G.map(g => `<span style="--c:var(--${g.c})">${esc(g.name)}</span>`).join('')}</div>`;
  };
  const quarter = () => {
    if (wq !== null && D().draft) return scoring();
    const now = C.weekOf(P(), T), r = C.review(P(), D(), T), avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), sm = { G: 'check', A: 'warn', R: 'cross', P: 'cross' };
    return `${wheel()}<section class="card" ${P().wheel ? '' : 'style="margin-top:0"'}><h2>12 weeks at a glance</h2>${P().quests.map(q => `<p class="f1">${esc(q.name)}</p><div class="q">${Array.from({ length: P().weeks }, (_, w) => { const l = w <= now || C.isOff(P(), D(), q.id, w) ? C.light(P(), D(), q.id, w, T) : ''; return l === 'off' ? `<i class="B" role="img" aria-label="Week ${w + 1}: week off">${ic('pause')}</i>` : sm[l] && (C.over(P(), w, T) || l === 'G') ? `<i class="${LIGHT[l][0]}" role="img" aria-label="Week ${w + 1}: ${LIGHT[l][2]}">${ic(sm[l])}</i>` : `<i role="img" aria-label="Week ${w + 1}: ${w === now ? 'this week' : w < now ? 'finishing' : 'to come'}">${w + 1}</i>`; }).join('')}</div>`).join('')}<div class="key">${chip('G')}${chip('A')}${chip('R')}</div></section>
      <section class="card"><h2>Weight</h2>${chart()}</section>
      <section class="card"><h2>${esc(P().review.name)}</h2><p class="mut" style="margin-top:8px">${esc(P().review.text)}</p>${r.hit.length && r.miss.length ? `<div class="two"><div><b>${avg(r.hit)}</b><span class="mut">a week, in the ${r.hit.length} that hit both targets</span></div><div><b>${avg(r.miss)}</b><span class="mut">a week, in the ${r.miss.length} that didn’t</span></div></div><p class="cap">A hint, not proof. A hard week at work could affect both.</p>` : `<p class="mut" style="margin-top:8px">Not enough weeks to compare yet: ${r.hit.length} hit both targets, ${r.miss.length} didn’t.</p>`}</section>`;
  };
  const side = () => {
    const { open, done } = C.sideList(P(), D()), n = open.length + done.length;
    if (!n) return `<section class="card" style="margin-top:0"><h2>Side quests</h2><p class="mut" style="margin-top:8px">None yet. Send your list to Claude in your project, then load the new plan file from More.</p></section>`;
    const item = (id, name, sub, on) => `<button class="card hab ${on ? 'on' : ''}" style="--c:var(--glow)" data-side="${esc(id)}" aria-pressed="${on}"><span class="tile">${ic('side')}</span><span><strong>${esc(name)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}</span><span class="tick">${ic('check')}</span></button>`;
    return `<section class="card" style="margin-top:0;--c:var(--glow)"><div class="row"><h2>Side quests</h2><span class="mut">${done.length} of ${n} done</span></div><div class="bar" style="margin-bottom:10px"><i style="width:${done.length / n * 100}%"></i></div><p class="mut">These don’t count towards your scores.</p></section>` +
      (open.length ? `<div class="sec"><h2>To do</h2><span>Tap when done</span></div>${open.map(q => item(q.id, q.name, [q.area, q.note].filter(Boolean).join('. '), false)).join('')}` : '') +
      (done.length ? `<div class="sec"><h2>Done</h2><span>Tap to undo</span></div>${done.map(q => item(q.id, q.name, dl(q.on), true)).join('')}` : '');
  };
  const STATUS = [['active', 'Active'], ['parked', 'Parked'], ['done', 'Completed']];
  const goals = () => {
    const l = C.goalList(P(), D()), n = l.active.length + l.parked.length + l.done.length, ns = (P().side || []).length;
    if (!n) return `<section class="card" style="margin-top:0"><h2>Goals</h2><p class="mut" style="margin-top:8px">None yet. Load the newest plan file from More to add them.</p></section>`;
    const item = g => { const on = goal === g.id, c = g.status === 'done' ? 'ok' : g.status === 'active' ? 'glow' : 'ink2';
      return `<button class="card hab goal" style="--c:var(--${c})" data-goal="${esc(g.id)}" aria-expanded="${on}"><span class="tile">${ic(g.status === 'done' ? 'check' : g.status === 'parked' ? 'pause' : 'goals')}</span><span><strong>${esc(g.name)}</strong><span>${esc(g.area)}${g.status === 'done' && g.on ? '. Completed ' + dm(g.on) : ''}${g.note ? '. Has a reflection' : ''}</span>${g.due && g.status !== 'done' ? `<span class="due">${esc(g.due)}</span>` : ''}</span>${ic('down')}</button>` +
        (on ? `<div class="card note">${[['Measure', g.measure], ['Now', g.now], ['Next step, from April', g.next]].filter(x => x[1]).map(x => `<p class="f1" style="margin-top:0">${x[0]}</p><p style="margin-bottom:12px">${esc(x[1])}</p>`).join('')}<p class="f1" id="gs" style="margin-top:0">Status</p><div class="chips" role="group" aria-labelledby="gs">${STATUS.map(([k, t]) => `<button data-status="${k}" aria-pressed="${g.status === k}">${t}</button>`).join('')}</div>
        <label for="gn">Reflection</label><textarea id="gn" rows="3" data-gnote="${esc(g.id)}" placeholder="What’s working, what isn’t: keep, change or drop?">${esc(g.note)}</textarea><p class="f1" style="margin-top:8px">Saves as you type. No patient details or staff names.</p></div>` : ''); };
    const sec = (t, s, a, none) => `<div class="sec"><h2>${t}</h2><span>${s}</span></div>${a.map(item).join('') || `<p class="cap" style="margin-top:8px">${none}</p>`}`;
    return `<section class="card" style="margin-top:0"><h2>All goals</h2><div class="two three">${[[l.active, 'active'], [l.parked, 'parked'], [l.done, 'completed']].map(([a, t]) => `<div><b>${a.length}</b><span class="mut">${t}</span></div>`).join('')}</div><p class="mut" style="margin-top:12px">Tap a goal to reflect on it or change its status. That doesn’t add or remove any daily habits.</p>${ns ? `<button class="link" data-go="side">See your ${ns} side quests</button>` : ''}</section>` +
      sec('Active', 'This quarter', l.active, 'Nothing active.') + sec('Parked', esc(P().parkedNote || ''), l.parked, 'Nothing parked.') + sec('Completed', '', l.done, 'Goals you complete will show here.');
  };
  const more = () => {
    const s = C.stageOf(P(), Math.max(0, C.weekOf(P(), T))), n = Object.values(D().ticks).reduce((a, x) => a + Object.keys(x).length, 0);
    return `<section class="card" style="margin-top:0"><h2>Alarms in the Clock app</h2><ul class="list">${P().alarms.map(a => `<li><b>${a.times[s]}, ${esc(a.days)}</b><span>${esc(a.name)}. ${esc(a.note || '')}</span></li>`).join('')}</ul></section>
      <section class="card"><h2>Backup</h2><p class="mut" style="margin-top:8px">${D().lastBackup ? 'Last saved ' + dl(D().lastBackup) + '.' : 'No backup saved yet.'} ${n} tick${n === 1 ? '' : 's'} on this phone. Your data is only here, so a lost phone loses anything since your last backup.</p><button class="go" data-backup>Save a backup</button><button class="go quiet" data-pick>Restore a backup or load a new plan</button></section>
      <section class="card icon"><img src="icon-192.png" alt=""><div><h2>Main Quests</h2><p class="mut">Works with no signal. Nothing you enter is sent anywhere. Version 5.</p></div></section>`;
  };
  const welcome = () => `${hero('Main Quests', 'Load your plan to begin', '', .5)}<section class="card"><h2>Load your plan</h2><p class="mut" style="margin-top:8px">Pick your start file, or a backup if you’re moving phones. It stays on this phone.</p><button class="go" data-pick>Choose the file</button></section>`;

  const draw = () => {
    const a = document.activeElement, at = a && a !== document.body ? [...a.attributes].filter(x => /^(data-|id$)/.test(x.name)).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join('') : '', sel = a && a.selectionStart;
    $('nav').hidden = !S;
    if (!S) { $('#m').innerHTML = welcome(); return; }
    $('#nav').innerHTML = [['today', 'Today'], ['week', 'Week'], ['side', 'Side'], ['goals', 'Goals'], ['quarter', 'Review'], ['more', 'More']].map(([k, l]) => `<button data-go="${k}" ${k === view ? 'aria-current="page"' : ''}>${ic(k)}${l}</button>`).join('');
    $('#m').innerHTML = { today, week, side, goals, quarter, more }[view]() + '';
    const b = at && document.querySelector(at); if (b) { b.focus({ preventScroll: true }); if (sel != null && b.setSelectionRange) try { b.setSelectionRange(sel, sel); } catch {} }
  };

  // ---- actions ----
  const note = k => D().notes[k] ||= { text: '', skills: [] };
  const goalData = id => { const g = (P().goals || []).find(x => x.id === id) || D().goals[id] || {}; return Object.assign(D().goals[id] ||= {}, { name: g.name, area: g.area }); };
  const toggle = (id, k) => { const t = D().ticks[id] ||= {}; if (t[k]) delete t[k]; else t[k] = 1; };
  const keep = id => { // what he's entering in a check-in, held while the screen redraws
    const c = D().checks[id] || {}, x = forms[id] ||= { plan: c.plan || '', count: c.count ?? null };
    document.querySelectorAll(`[data-form="${CSS.escape(id)}"] [data-f]`).forEach(el => { if (el.dataset.f === 'plan' || el.value !== el.defaultValue || x.weight !== undefined) x[el.dataset.f] = el.value; });
    return x;
  };
  const backup = async () => {
    const name = `main-quests-backup-${T}.txt`, was = D().lastBackup; D().lastBackup = T; const f = new File([C.write(S)], name, { type: 'text/plain' }); D().lastBackup = was;
    try {
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: name });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
      D().lastBackup = T; await save(); draw(); say('Backup saved');
    } catch (e) { if (e.name !== 'AbortError') say('The backup wasn’t saved. Try again.'); }
  };
  const load = async file => {
    try {
      const text = await file.text(), n = C.read(text, S), whole = JSON.parse(text).kind === 'backup';
      if (S && !await ask(whole ? 'Replace everything on this phone with this backup?' : 'Load this plan? Your ticks and notes stay.', whole ? 'Replace' : 'Load')) return;
      S = n; forms = {}; wk = wq = wi = null; view = 'today'; await save(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); draw(); scrollTo(0, 0); say(whole ? 'Backup restored' : 'Plan loaded');
    } catch (e) { say(e.message); }
  };
  document.addEventListener('input', e => { if (e.target.dataset.note) { note(e.target.dataset.note).text = e.target.value; save(); } else if (e.target.dataset.gnote) { goalData(e.target.dataset.gnote).note = e.target.value; save(); } else if ('wnote' in e.target.dataset) { D().draft.note = e.target.value; save(); } });
  $('#file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) load(f); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.closest('dialog')) { b.closest('dialog').close(b.value); return; }
    if ('pick' in d) return $('#file').click();
    if ('backup' in d) return backup();
    const box = b.closest('[data-form]');
    document.querySelectorAll('[data-form]').forEach(el => { if ([...el.querySelectorAll('[data-f]')].some(x => x.value !== x.defaultValue)) keep(el.dataset.form); });
    if (d.go) { view = d.go; wk = null; open = false; goal = ''; wq = wi = null; forms = {}; scrollTo(0, 0); }
    else if (d.wk) { wk = +d.wk; forms = {}; }
    else if (d.open) open = !open;
    else if (d.skill) { const s = note(d.k).skills, i = s.indexOf(d.skill); i < 0 ? s.push(d.skill) : s.splice(i, 1); save(); }
    else if (d.savenote) { const n = note(d.k); if (!n.text.trim()) { $('#txt').focus(); return say('One line is enough'); } (D().ticks[d.savenote] ||= {})[d.k] = 1; open = false; save(); say('Note saved'); }
    else if (d.tick) { toggle(d.tick, d.k); open = false; save(); if (navigator.vibrate) navigator.vibrate(12); }
    else if (d.side) { const s = D().side; if (s[d.side]) delete s[d.side]; else s[d.side] = { on: T, name: P().side.find(q => q.id === d.side)?.name || '' }; save(); if (navigator.vibrate) navigator.vibrate(12); }
    else if ('wheel' in d) { const A = C.wheelAreas(P()), t = D().wheel[T]; D().draft ||= t ? { s: { ...t.s }, note: t.note } : { s: {}, note: '' }; const i = A.findIndex(a => !D().draft.s[a.id]); wq = i < 0 ? A.length : i; view = 'quarter'; save(); scrollTo(0, 0); }
    else if (d.score) { if (e.timeStamp - scored < 300) return; scored = e.timeStamp; const A = C.wheelAreas(P()), s = D().draft.s, full = A.every(a => s[a.id]); s[A[wq].id] = +d.score; wq = full ? A.length : wq + 1; save(); if (wq === A.length) scrollTo(0, 0); } // an accidental double tap mustn't score the next one
    else if (d.wq) { wq = +d.wq; scrollTo(0, 0); }
    else if ('wstop' in d) { wq = null; scrollTo(0, 0); }
    else if ('wsave' in d) { D().wheel[T] = { s: D().draft.s, note: D().draft.note.trim() }; delete D().draft; wq = wi = null; save(); scrollTo(0, 0); say('Wheel saved'); }
    else if (d.wi) wi = +d.wi;
    else if (d.goal) goal = goal === d.goal ? '' : d.goal;
    else if (d.status) { Object.assign(goalData(goal), { status: d.status, on: T }); save(); say({ active: 'Now active', parked: 'Parked', done: 'Completed' }[d.status]); }
    else if (d.off) { D().off[d.off] = d.to === '1'; save(); say(d.to === '1' ? 'Marked as a week off' : 'This week is scored again'); }
    else if (d.seen) { D().seen[d.seen] = 1; save(); }
    else if (d.edit) keep(d.edit);
    else if (d.n) { const x = keep(box.dataset.form); x.count = x.count == null ? (+d.n > 0 ? 1 : 0) : Math.max(0, x.count + +d.n); }
    else if (d.check) {
      const x = keep(d.check), i = d.check.lastIndexOf('-'), q = C.quest(P(), d.check.slice(0, i)), w = +d.check.slice(i + 1), l = C.score(P(), D(), q.id, w).level, plan = l === 'G' ? '' : x.plan.trim();
      if (l === 'A' && !plan) { box.querySelector('[data-f=plan]').focus(); return say('Amber needs a one-line plan'); }
      if (q.extras && x.weight !== undefined) {
        const day = C.add(C.monday(P(), w), q.checkDay), raw = String(x.weight).trim().replace(',', '.'), kg = +raw;
        if (raw && !(kg >= 30 && kg <= 300)) { box.querySelector('[data-f=weight]').focus(); return say('Enter a weight in kg, such as 89.2'); }
        if (raw) D().weights[day] = kg; else delete D().weights[day];
      }
      D().checks[d.check] = { at: T, plan, ...(q.extras ? { count: x.count } : {}) }; delete forms[d.check]; save(); say('Check-in saved');
    } else return;
    draw();
  });
  // A new day: redraw, unless he's in the middle of typing.
  const tickOver = () => { const n = C.today(); if (n !== T && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) { T = n; open = false; forms = {}; wk = null; if (S) draw(); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tickOver(); }); setInterval(tickOver, 30000);

  get().then(v => { S = v ? JSON.parse(v) : null; if (S) S.data = { ...C.blank(), ...S.data }; draw(); }).catch(() => { $('#m').innerHTML = '<section class="card"><h2>Can’t open your data</h2><p class="mut" style="margin-top:8px">Close the app and open it again. Nothing has been changed.</p></section>'; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // When an update arrives, show it at once, unless he's typing or answering a question.
    const had = navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '') && !document.querySelector('dialog[open]')) saving.then(() => location.reload()); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
