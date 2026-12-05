function estimate(modules, s) {
  var hrs = s.hoursBySize || { S: 40, M: 100, L: 240, XL: 480 }, mult = s.riskMultiplier || { low: 1, med: 1.25, high: 1.6 };
  var rows = modules.map(function (m) { var base = hrs[m.size] || 0, k = mult[m.risk] || 1; return { name: m.name, size: m.size, risk: m.risk, base: base, hours: base * k }; });
  var base = rows.reduce(function (a, r) { return a + r.base; }, 0), likely = rows.reduce(function (a, r) { return a + r.hours; }, 0);
  var buffer = 1 + (s.bufferPct == null ? 15 : s.bufferPct) / 100, rate = s.blendedRate || 0, team = s.teamSize || 1, hpw = s.hoursPerWeek || 30;
  var range = { low: likely * 0.8, likely: likely * buffer, high: likely * 1.35 * buffer };
  var share = rows.map(function (r) { return { name: r.name, pct: likely ? r.hours / likely : 0 }; }).sort(function (a, b) { return b.pct - a.pct; });
  var weeks = range.likely / (team * hpw);
  return { rows: rows, base: base, likely: likely, range: range, cost: { low: range.low * rate, likely: range.likely * rate, high: range.high * rate }, weeks: weeks, topShare: share[0] || null, highRisk: rows.filter(function (r) { return r.risk === 'high'; }).map(function (r) { return r.name; }) };
}
function f0(n) { return Math.round(n).toLocaleString('en-US'); }
function run(inputs) {
  var m, s; try { m = JSON.parse(inputs[0]); s = JSON.parse(inputs[1] || '{}'); } catch (e) { return { error: 'Both inputs must be valid JSON: ' + e.message }; }
  if (!Array.isArray(m) || !m.length) return { error: 'Modules must be a non-empty JSON array.' };
  var e = estimate(m, s), cur = s.currency || '$', items = [];
  if (e.topShare && e.topShare.pct > 0.35) items.push({ sev: 'medium', title: e.topShare.name + ' is ' + Math.round(e.topShare.pct * 100) + '% of the effort', text: 'One module dominates. Split it or de-risk it with a spike before committing to the number.' });
  if (e.highRisk.length) items.push({ sev: 'high', title: 'High-risk modules: ' + e.highRisk.join(', '), text: 'These carry a risk multiplier. Name the assumption behind each in the proposal.' });
  return {
    stats: [['effort (likely)', f0(e.range.likely) + ' h'], ['range', f0(e.range.low) + ' to ' + f0(e.range.high) + ' h'], ['cost (likely)', cur + f0(e.cost.likely)], ['timeline', e.weeks.toFixed(1) + ' weeks'], ['team', s.teamSize || 1]],
    table: { head: ['Module', 'Size', 'Risk', 'Base h', 'Risk-adjusted h'], rows: e.rows.map(function (r) { return [r.name, r.size, r.risk, r.base, f0(r.hours)]; }) },
    items: items
  };
}
var SAMPLE_INPUTS = [
  JSON.stringify([{ name: 'Data ingestion and cleanup', size: 'L', risk: 'med' }, { name: 'Retrieval and knowledge base', size: 'L', risk: 'low' }, { name: 'Agent layer with tool calling', size: 'XL', risk: 'high' }, { name: 'ERP and CRM integrations', size: 'L', risk: 'high' }, { name: 'Evaluation and guardrails', size: 'M', risk: 'low' }, { name: 'Security review and audit trail', size: 'M', risk: 'med' }, { name: 'Admin dashboard', size: 'M', risk: 'low' }], null, 1),
  JSON.stringify({ hoursBySize: { S: 40, M: 100, L: 240, XL: 480 }, riskMultiplier: { low: 1, med: 1.25, high: 1.6 }, blendedRate: 45, teamSize: 4, hoursPerWeek: 30, bufferPct: 15, currency: '$' }, null, 1)
];
