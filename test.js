const T=require('./mktest.js')(__dirname);const {ctx}=T;
const mods=JSON.parse(ctx.SAMPLE_INPUTS[0]),s=JSON.parse(ctx.SAMPLE_INPUTS[1]);
const e=ctx.estimate(mods,s);
T.eq('base hours',e.base,240+240+480+240+100+100+100);
T.eq('risk adjusted rows',e.rows.map(r=>r.hours),[300,240,768,384,100,125,100]);
T.near('likely hours',e.likely,300+240+768+384+100+125+100,1e-9);
T.near('likely range includes buffer',e.range.likely,e.likely*1.15,1e-9);T.near('low range',e.range.low,e.likely*0.8,1e-9);T.near('high range',e.range.high,e.likely*1.35*1.15,1e-9);
T.truthy('low < likely < high',e.range.low<e.range.likely&&e.range.likely<e.range.high);
T.near('cost',e.cost.likely,e.range.likely*45,1e-9);
T.near('weeks',e.weeks,e.range.likely/(4*30),1e-9);
T.eq('biggest module',e.topShare.name,'Agent layer with tool calling');T.near('its share',e.topShare.pct,768/e.likely,1e-9);
T.eq('high risk modules',e.highRisk,['Agent layer with tool calling','ERP and CRM integrations']);
// defaults
const d=ctx.estimate([{name:'a',size:'S',risk:'low'}],{});T.eq('default hours for S',d.base,40);T.near('default buffer 15%',d.range.likely,46,1e-9);T.eq('no rate means no cost',d.cost.likely,0);T.near('default team of one at 30h a week',d.weeks,46/30,1e-9);
T.eq('unknown size contributes nothing',ctx.estimate([{name:'a',size:'XXL',risk:'low'}],{}).base,0);T.eq('unknown risk is neutral',ctx.estimate([{name:'a',size:'M',risk:'weird'}],{}).likely,100);
T.eq('custom multipliers',ctx.estimate([{name:'a',size:'M',risk:'high'}],{riskMultiplier:{high:2}}).likely,200);
T.eq('zero buffer',ctx.estimate([{name:'a',size:'M',risk:'low'}],{bufferPct:0}).range.likely,100);
T.eq('bigger team is faster',ctx.estimate(mods,{teamSize:8,hoursPerWeek:30}).weeks<ctx.estimate(mods,{teamSize:4,hoursPerWeek:30}).weeks,true);
// run
const out=ctx.run(ctx.SAMPLE_INPUTS);T.eq('five stats',out.stats.length,5);T.eq('table row per module',out.table.rows.length,7);
T.truthy('high-risk item first or present',out.items.some(i=>i.sev==='high'&&i.title.indexOf('Agent layer')>-1));
T.truthy('dominant module flagged',out.items.some(i=>i.title.indexOf('is ')>-1&&i.title.indexOf('% of the effort')>-1)===(768/e.likely>0.35));
T.eq('balanced estimate has no dominant warning',ctx.run([JSON.stringify([{name:'a',size:'M',risk:'low'},{name:'b',size:'M',risk:'low'},{name:'c',size:'M',risk:'low'}]),'{}']).items.length,0);
T.truthy('currency symbol',ctx.run([ctx.SAMPLE_INPUTS[0],JSON.stringify(Object.assign({},s,{currency:'INR '}))]).stats[2][1].indexOf('INR ')===0);
T.truthy('bad json',ctx.run(['{x','{}']).error.indexOf('valid JSON')>-1);T.truthy('empty modules',ctx.run(['[]','{}']).error.indexOf('non-empty')>-1);
T.done();
