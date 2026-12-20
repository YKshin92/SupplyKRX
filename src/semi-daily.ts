/** 반도체 지수 · 단기 흐름(일봉)과 SOXL 환산. Pure helpers for SemiDaily.tsx.
 *  The traded instrument is SOXL (3× the daily SOXX move), so SOXX levels are also shown as estimated SOXL prices. */
import type {Bar,Point} from './semis.ts';
export const MAS=[5,20,60,120] as const;
/** 사용자가 직접 정한 SOXX 저항 구간(2026-12-18). 자동으로 바뀌지 않는다. */
export const ZONES=[{label:'1차 저항',low:152.05,high:154.35},{label:'2차 저항',low:162.93,high:164.45}] as const;
export const ZONES_SET='2026-12-18';
export const SWING=[0.236,0.382,0.5,0.618,0.786] as const;

export function sma(v:number[],n:number):(number|null)[]{let s=0;return v.map((x,i)=>{s+=x;if(i>=n)s-=v[i-n];return i>=n-1?s/n:null;});}
/** Wilder RSI on closes (same definition as the index charts). */
export function rsi(closes:number[],n=14):(number|null)[]{
 const out:(number|null)[]=closes.map(()=>null);let g=0,l=0;
 for(let i=1;i<closes.length;i++){
  const c=closes[i]-closes[i-1],up=Math.max(c,0),dn=Math.max(-c,0);
  if(i<=n){g+=up;l+=dn;if(i===n){g/=n;l/=n;}else continue;}
  else{g=(g*(n-1)+up)/n;l=(l*(n-1)+dn)/n;}
  out[i]=g===0&&l===0?null:l===0?100:100-100/(1+g/l);
 }
 return out;
}
/** 이번 하락 구간: 고점 = 사이클 고점 뒤 두 번째 고점(쌍봉의 둘째 봉우리)이 저점보다 앞이면 그것, 아니면 사이클 고점. 저점 = 고점 뒤 최저가.
 *  로그 눈금(2026-12-20~): 양봉업자 글의 0.5 = 153.28 · 0.618 = 162.98 과 같은 기준. 처음(12-20 오전)에는 일반 눈금이었다. */
export function swing(bars:Bar[],cycleHigh:Point,second:Point|null){
 let low:Point|null=null;
 for(const b of bars)if(b.date>cycleHigh.date&&(!low||b.low<low.price))low={date:b.date,price:b.low};
 if(!low)return null;
 const high=second&&second.date<low.date?second:cycleHigh;
 if(!(high.price>low.price))return null;
 const last=bars[bars.length-1].close;
 const ratio=high.price/low.price;
 return {high,low,levels:SWING.map(r=>({r,price:low!.price*Math.pow(ratio,r)})),position:Math.log(last/low.price)/Math.log(ratio)};
}
/** SOXL price if SOXX goes from `soxx` to `target`: in one session (simple 3×) and as a smooth multi-day move (compounded). Real paths with swings end lower. */
export function soxlAt(soxx:number,soxl:number,target:number,factor=3){
 const r=target/soxx-1,fast=soxl*(1+factor*r),slow=soxl*Math.pow(target/soxx,factor);
 const a=fast>0?Math.min(fast,slow):slow,b=Math.max(fast,slow);
 return {change:r,low:a,high:b};
}
/** Realised SOXL vs SOXX over the last n shared sessions; gap = SOXL − 3 × SOXX (percentage points). */
export function tracking(soxx:Bar[],soxl:Bar[],n:number,factor=3){
 const m=new Map(soxl.map(b=>[b.date,b.close]));
 const shared=soxx.filter(b=>m.has(b.date));
 if(shared.length<=n)return null;
 const a=shared[shared.length-1-n],b=shared[shared.length-1];
 const x=b.close/a.close-1,l=m.get(b.date)!/m.get(a.date)!-1;
 return {n,from:a.date,to:b.date,soxx:x,soxl:l,simple:factor*x,gap:l-factor*x};
}
/** Latest close pair on the same date (used when no live quote pair is available). */
export function pair(soxx:Bar[],soxl:Bar[]){
 const m=new Map(soxx.map(b=>[b.date,b.close]));
 for(let i=soxl.length-1;i>=0;i--){const s=m.get(soxl[i].date);if(s)return {date:soxl[i].date,soxx:s,soxl:soxl[i].close};}
 return null;
}
