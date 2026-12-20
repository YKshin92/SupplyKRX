import test from 'node:test';
import assert from 'node:assert/strict';
import {sma,rsi,swing,soxlAt,tracking,pair} from '../src/semi-daily.ts';
const bar=(date,close,high=close,low=close)=>({date,open:close,high,low,close});
test('moving average and Wilder RSI',()=>{
 assert.deepEqual(sma([1,2,3,4],2),[null,1.5,2.5,3.5]);
 const c=[44,44.34,44.09,44.15,43.61,44.33,44.83,45.10,45.42,45.84,46.08,45.89,46.03,45.61,46.28,46.28,46.00];
 const r=rsi(c);
 assert.equal(r[13],null);
 let g=0,l=0;for(let i=1;i<=14;i++){const d=c[i]-c[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=14;l/=14;
 assert.ok(Math.abs(r[14]-(100-100/(1+g/l)))<1e-9);
 const d=c[15]-c[14];g=(g*13+Math.max(d,0))/14;l=(l*13+Math.max(-d,0))/14;
 assert.ok(Math.abs(r[15]-(100-100/(1+g/l)))<1e-9);
 assert.equal(rsi([5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5])[15],null);
});
test('swing uses the second peak when it precedes the low; levels are linear',()=>{
 const bars=[bar('2026-06-22',215,218.65,210),bar('2026-10-02',195,198.71,190),bar('2026-11-25',128,128,118.11),bar('2026-12-17',148.78)];
 const s=swing(bars,{date:'2026-06-22',price:218.65},{date:'2026-10-02',price:198.71});
 assert.equal(s.high.price,198.71);assert.equal(s.low.price,118.11);
 assert.ok(Math.abs(s.levels[2].price-Math.sqrt(198.71*118.11))<1e-9);assert.ok(Math.abs(s.levels[3].price-118.11*(198.71/118.11)**0.618)<1e-9);
 assert.ok(Math.abs(s.position-Math.log(148.78/118.11)/Math.log(198.71/118.11))<1e-9);
 assert.equal(swing(bars,{date:'2026-06-22',price:218.65},{date:'2026-12-01',price:150}).high.price,218.65);
 assert.equal(swing(bars.slice(0,1),{date:'2026-06-22',price:218.65},null),null);
});
test('SOXL conversion gives the one-day and smooth-path range',()=>{
 const x=soxlAt(148.78,45.10,154.35);
 assert.ok(Math.abs(x.low-45.10*(1+3*(154.35/148.78-1)))<1e-9);assert.ok(Math.abs(x.high-45.10*(154.35/148.78)**3)<1e-9);
 const d=soxlAt(100,30,60);assert.ok(Math.abs(d.low-30*0.6**3)<1e-9);assert.equal(d.low,d.high);
});
test('tracking compares realised SOXL with three times SOXX over shared sessions',()=>{
 const a=[bar('d1',100),bar('d2',110),bar('d3',99),bar('d4',100)],b=[bar('d1',50),bar('d2',65),bar('d4',45.5)];
 const t=tracking(a,b,2);
 assert.equal(t.from,'d1');assert.ok(Math.abs(t.soxx)<1e-12);assert.ok(Math.abs(t.soxl+0.09)<1e-12);assert.ok(Math.abs(t.gap+0.09)<1e-12);
 assert.equal(tracking(a,b,5),null);assert.deepEqual(pair(a,b),{date:'d4',soxx:100,soxl:45.5});
});
