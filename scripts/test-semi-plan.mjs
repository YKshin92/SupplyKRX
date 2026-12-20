import test from 'node:test';
import assert from 'node:assert/strict';
import {downTrend,targets,volumeProfile,supplyAbove,confirmation} from '../src/semi-plan.ts';
const mk=(highs)=>highs.map((h,i)=>({date:`d${String(i).padStart(2,'0')}`,open:h-1,high:h,low:h-3,close:h-1,volume:100}));
test('down trendline: upper tangent, failed breakout redraws, attempts are counted',()=>{
 const highs=[...Array(15).fill(100),160,150,146,144,142,140,150,138,135,125,128,130,132,131,146];
 const bars=mk(highs);
 bars[20].close=130;bars[21].close=149.5;            // closes above the first line → breakout
 bars[22].close=130;              // next day back under → failed, line redrawn through d21
 bars[24]={...bars[24],low:118};  // the low
 bars[29].close=145.5;            // final breakout
 const t=downTrend(bars,{date:'d24',price:118});
 assert.equal(t.anchor.date,'d15');assert.equal(t.touch.date,'d21');
 assert.equal(t.breaks.length,2);assert.equal(t.breaks[0].date,'d21');assert.equal(t.breaks[0].failed,'d22');assert.equal(t.breaks[1].failed,null);
 assert.equal(t.current.date,'d29');assert.equal(t.attempts,3);
 assert.ok(Math.abs(t.lineAt('d21')-150)<1e-9);assert.equal(t.height,160-118);
 const g=targets(100,40);assert.deepEqual(g.map(x=>x.price),[110,120,130,140]);
 const c=confirmation(bars,t);
 assert.equal(c.date,'d29');assert.equal(c.held,null);assert.equal(c.retest,'none');assert.equal(c.center,(145+145.5)/2);
 assert.ok(Math.abs(c.target25-(t.current.line+42*0.25))<1e-9);assert.equal(c.captured,145.5>=c.target25);
});
test('volume profile spreads each day over its range and finds the thickest zone above a price',()=>{
 const bars=[{date:'a',open:1,high:103.9,low:100,close:1,volume:200},{date:'b',open:1,high:109.9,low:106,close:1,volume:400},{date:'c',open:1,high:111.9,low:108,close:1,volume:400}];
 const p=volumeProfile(bars,'a',2);
 assert.equal(p.total,1000);assert.equal(p.bins.find(b=>b.low===108).volume,400);
 const s=supplyAbove(p.bins,101);assert.equal(s.low,106);assert.equal(s.high,112);assert.ok(Math.abs(s.share-0.8)<1e-9);
 assert.equal(volumeProfile(bars,'c',2).total,400);
});
