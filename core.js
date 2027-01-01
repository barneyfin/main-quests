// The rules: dates, stages, ticks and traffic lights. No screen code, so it can be tested on its own.
// Days are "YYYY-MM-DD" strings. Monday is 0. A day runs until 4:00 AM.
const Core = (() => {
  const DAY = 864e5, utc = k => Date.parse(k + 'T00:00:00Z');
  const add = (k, n) => new Date(utc(k) + n * DAY).toISOString().slice(0, 10);
  const diff = (a, b) => Math.round((utc(b) - utc(a)) / DAY);
  const dow = k => (new Date(utc(k)).getUTCDay() + 6) % 7;
  const today = (now = new Date()) => {
    const p = n => String(n).padStart(2, '0');
    const k = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
    return now.getHours() < 4 ? add(k, -1) : k;
  };
  const weekOf = (plan, k) => Math.floor(diff(plan.start, k) / 7); // 0 is the first week
  const monday = (plan, w) => add(plan.start, w * 7);
  const inPlan = (plan, k) => { const w = weekOf(plan, k); return w >= 0 && w < plan.weeks; };
  const stageOf = (plan, w) => Math.max(0, Math.min(plan.stages.length - 1, Math.floor(w / plan.stageWeeks)));
  const habits = (plan, s, q) => plan.habits.filter(h => h.from <= s && (!q || h.quest === q));
  const quest = (plan, q) => plan.quests.find(x => x.id === q);
  const has = (d, h, k) => !!(d.ticks[h] && d.ticks[h][k]);
  const target = (h, s, k) => h.targets ? h.targets[s][dow(k)] : '';

  const ticksIn = (plan, d, h, w) => { let n = 0; for (let i = 0; i < 7; i++) if (has(d, h.id, add(monday(plan, w), i))) n++; return n; };
  const counted = (plan, d, h, w) => Math.min(h.cap || h.days.length, ticksIn(plan, d, h, w));
  const score = (plan, d, q, w) => {
    const s = stageOf(plan, w), [total, green, amber] = quest(plan, q).levels[s];
    const n = habits(plan, s, q).reduce((t, h) => t + counted(plan, d, h, w), 0);
    return { n, total, green, amber, level: n >= green ? 'G' : n >= amber ? 'A' : 'R' };
  };
  const checkKey = (q, w) => q + '-' + w;
  const check = (d, q, w) => d.checks[checkKey(q, w)];
  // A week off: the quest isn't asked for or scored. The plan can set one ahead, and the switch in the app overrides it.
  const isOff = (plan, d, q, w) => d.off[checkKey(q, w)] ?? !!(plan.off && plan.off[q] || []).includes(w);
  // The first day a tick can still be earned: last night for a bedtime, else today.
  const openFrom = (h, t) => h.lastNight ? add(t, -1) : t;
  const reach = (plan, d, q, w, t) => {
    const s = score(plan, d, q, w), mon = monday(plan, w);
    let left = 0;
    for (const h of habits(plan, stageOf(plan, w), q)) {
      const from = openFrom(h, t), done = ticksIn(plan, d, h, w); let open = 0;
      for (let i = 0; i < 7; i++) { const k = add(mon, i); if (k >= from && !has(d, h.id, k) && (h.anyDay || h.days.includes(i))) open++; }
      left += Math.max(0, Math.min(open, (h.cap || h.days.length) - done));
    }
    return s.n + left;
  };
  // A week is over once its last night has had its morning: from Tuesday, or once that night is ticked.
  const over = (plan, w, t) => t > add(monday(plan, w), 7);
  // What to show for a quest: a light, or what is still possible while the week runs.
  const light = (plan, d, q, w, t) => {
    if (isOff(plan, d, q, w)) return 'off';
    const s = score(plan, d, q, w);
    if (s.level === 'G') return 'G';
    if (over(plan, w, t)) { const c = check(d, q, w); return s.level === 'A' && !(c && c.plan) ? 'P' : s.level; } // P: amber without a plan, so red
    const best = reach(plan, d, q, w, t);
    return best >= s.green ? 'reach' : best >= s.amber ? 'best' : 'R';
  };
  // Today's habits, each with the day its tick belongs to.
  const list = (plan, d, t) => {
    const out = [];
    for (const h of plan.habits) {
      const k = openFrom(h, t);
      if (inPlan(plan, k) && h.from <= stageOf(plan, weekOf(plan, k)) && h.days.includes(dow(k)) && !isOff(plan, d, h.quest, weekOf(plan, k))) out.push({ h, k });
    }
    return out;
  };
  // A session missed earlier this week that can still be done today.
  const catchUp = (plan, d, t) => {
    if (!inPlan(plan, t)) return [];
    const w = weekOf(plan, t), s = stageOf(plan, w), i = dow(t);
    return plan.habits.filter(h => h.anyDay && h.from <= s && !isOff(plan, d, h.quest, w) && !h.days.includes(i) &&
      (has(d, h.id, t) || ticksIn(plan, d, h, w) < h.days.filter(x => x < i).length)).map(h => ({ h, k: t }));
  };
  // Check-ins waiting today. Each shows from its own day until it's saved, for up to `keep` days.
  const checksDue = (plan, d, t) => plan.quests.flatMap(q => [weekOf(plan, t) - 1, weekOf(plan, t)].filter(w => {
    if (w < 0 || w >= plan.weeks || isOff(plan, d, q.id, w)) return false;
    const day = add(monday(plan, w), q.checkDay), n = diff(day, t);
    return n >= 0 && n <= q.keep && (n === 0 || !check(d, q.id, w));
  }).map(w => ({ q, w })));
  // Weeks that hit the review targets against weeks that didn't.
  const review = (plan, d, t) => {
    const r = { hit: [], miss: [] };
    for (let w = 0; w < plan.weeks && over(plan, w, t); w++) {
      const c = check(d, plan.review.quest, w); if (!c || c.count == null) continue;
      const hit = Object.entries(plan.review.needs).every(([id, n]) => ticksIn(plan, d, plan.habits.find(h => h.id === id), w) >= n);
      (hit ? r.hit : r.miss).push(c.count);
    }
    return r;
  };
  // Side quests: the plan lists them, the phone remembers which are done and when. They never touch a score.
  const sideList = (plan, d) => {
    const all = plan.side || [], done = Object.entries(d.side).map(([id, x]) => ({ id, name: (all.find(q => q.id === id) || x).name, on: x.on })).sort((a, b) => a.on < b.on ? 1 : -1);
    return { open: all.filter(q => !d.side[q.id]), done };
  };
  // Goals: the plan gives each a starting status; a change made in the app wins. They never touch a score.
  const goalList = (plan, d) => {
    const all = plan.goals || [], x = d.goals, full = g => ({ ...g, status: x[g.id]?.status || g.status, on: x[g.id]?.on || '', note: x[g.id]?.note || '' });
    const kept = Object.entries(x).filter(([id, v]) => !all.some(g => g.id === id) && (v.note || v.status)).map(([id, v]) => ({ id, name: v.name, area: v.area, status: 'parked' })); // no longer in the plan, but he wrote on it
    const l = [...all, ...kept].map(full), by = s => l.filter(g => g.status === s);
    return { active: by('active'), parked: by('parked'), done: by('done').sort((a, b) => a.on < b.on ? 1 : -1) };
  };
  // Wheel of Life: nine scores out of 10, saved under the day he did them. Never part of the weekly scores.
  const wheelDays = d => Object.keys(d.wheel).sort();
  const wheelAreas = plan => plan.wheel ? plan.wheel.groups.flatMap(g => g.areas.map(a => ({ ...a, group: g }))) : [];
  const wheelAvg = (areas, s) => { const v = areas.map(a => s[a.id]).filter(Boolean); return v.length ? (v.reduce((x, y) => x + y, 0) / v.length).toFixed(1) : ''; };
  // 'start' until the first one is done, then each review date for a week, unless he did it from three days before.
  const wheelDue = (plan, d, t) => {
    if (!plan.wheel) return '';
    const done = wheelDays(d), due = plan.wheel.due.filter(k => diff(k, t) >= 0 && diff(k, t) <= 7 && !done.some(x => diff(k, x) >= -3));
    return due.at(-1) || (done.length ? '' : 'start');
  };
  const blank = () => ({ ticks: {}, notes: {}, checks: {}, weights: {}, seen: {}, side: {}, off: {}, goals: {}, wheel: {}, lastBackup: '' });
  // Reads a file he picks. A start file changes the plan and only fills gaps; a backup replaces everything.
  const read = (text, now) => {
    let f; try { f = JSON.parse(text); } catch { throw new Error('That file isn’t a Main Quests file.'); }
    const p = f && f.plan;
    if (!f || f.app !== 'main-quests' || !p || !/^\d{4}-\d\d-\d\d$/.test(p.start) || dow(p.start) !== 0 || !Array.isArray(p.habits) || !Array.isArray(p.quests) || !Array.isArray(p.stages)) throw new Error('That file isn’t a Main Quests file.');
    if (f.kind === 'backup') return { plan: p, data: { ...blank(), ...f.data } };
    const d = { ...blank(), ...(now ? now.data : {}) };
    return { plan: p, data: { ...d, weights: { ...(f.weights || {}), ...d.weights } } };
  };
  const write = s => JSON.stringify({ app: 'main-quests', v: 1, kind: 'backup', plan: s.plan, data: s.data });
  return { add, diff, dow, today, weekOf, monday, inPlan, stageOf, habits, quest, has, target, ticksIn, score, check, checkKey, isOff, reach, over, light, list, catchUp, checksDue, review, sideList, goalList, wheelDays, wheelAreas, wheelAvg, wheelDue, blank, read, write };
})();
if (typeof module !== 'undefined') module.exports = Core;
