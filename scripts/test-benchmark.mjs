import test from 'node:test';
import assert from 'node:assert/strict';
import {benchmark} from '../src/benchmark.ts';
test('benchmark aligns ETF closes to the bot equity dates from the first shared day',()=>{
 const eq=[{date:'2026-11-09',equity:20_000_000},{date:'2026-11-10',equity:20_200_000},{date:'2026-11-11',equity:19_000_000},{date:'2026-11-12',equity:19_500_000}];
 const etf=[{date:'2026-11-06',close:90},{date:'2026-11-09',close:100},{date:'2026-11-10',close:102},null,{date:'2026-11-12',close:95}];
 const b=benchmark(eq,20_000_000,etf);
 assert.equal(b.start,'2026-11-09');
 assert.deepEqual(b.rows[0],{date:'2026-11-09',bot:0,etf:0,excess:0});
 assert.ok(Math.abs(b.rows[1].etf-2)<1e-9);assert.ok(Math.abs(b.rows[1].excess-(-1))<1e-9);
 assert.equal(b.rows[2].etf,null);assert.equal(b.rows[2].excess,null);assert.ok(Math.abs(b.rows[2].bot+5)<1e-9);
 assert.equal(b.last.date,'2026-11-12');assert.ok(Math.abs(b.last.etf+5)<1e-9);assert.ok(Math.abs(b.last.excess-2.5)<1e-9);
});
test('no ETF data or no base gives empty comparisons, never invented ones',()=>{
 const b=benchmark([{date:'2026-11-09',equity:1}],null,[]);
 assert.equal(b.last,null);assert.equal(b.start,null);assert.deepEqual(b.rows,[{date:'2026-11-09',bot:null,etf:null,excess:null}]);
});
