/** 반도체 지수 · 오늘 판단: 양봉업자 글(2026-12-18경 · 12-20)의 체크리스트를 자료로 판정하는 계산.
 *  하락 추세선 · 돌파 시도 횟수 · 수렴 목표가 · 매물대는 글에 계산법이 다 나와 있지 않아 아래 규칙으로 정했다(화면에 작성자 수치와 나란히 표시).
 *  모두 확정 일봉 기준이며 신호·자동매매와 무관하다. */
import type {Bar,Point} from './semis.ts';

/** 하락 추세선(로그 눈금): 시작 = 저점 직전 15거래일 안의 최고가. 선 = 시작 고점에서 그 뒤 고가들 위로 걸치는 가장 완만한 선(위쪽 접선).
 *  돌파 = 종가가 선 위로 올라선 날(그날부터 선을 고정). 종가가 고정된 선 아래로 돌아오면 실패로 보고 그 고점까지 넣어 선을 다시 긋는다.
 *  시도 횟수 = 시작 고점 + 최종 선의 4% 안까지 오른 뒤 고점(좌우 2일 기준) + 지금 돌파 상태면 1. */
export const TREND={lookback:15,minAge:5,near:0.04} as const;
export type TrendBreak={date:string;close:number;line:number;failed:string|null};
export function downTrend(bars:Bar[],low:Point){
 const li=bars.findIndex(b=>b.date===low.date);if(li<TREND.lookback)return null;
 let ai=li-TREND.lookback;for(let i=ai;i<li;i++)if(bars[i].high>bars[ai].high)ai=i;
 const a=Math.log(bars[ai].high);
 /* slope of the upper tangent from the anchor over highs in (ai, end] */
 const tangent=(end:number)=>{let s=-Infinity,at=-1;for(let i=ai+1;i<=end;i++){const v=(Math.log(bars[i].high)-a)/(i-ai);if(v>s){s=v;at=i;}}return {slope:s,at};};
 const at=(slope:number,i:number)=>Math.exp(a+slope*(i-ai));
 const breaks:TrendBreak[]=[];let frozen:number|null=null,slope=0,touch=-1;
 for(let i=ai+TREND.minAge;i<bars.length;i++){
  if(frozen!=null){
   if(bars[i].close<at(frozen,i)){breaks[breaks.length-1].failed=bars[i].date;frozen=null;}
   else continue;
  }
  const t=tangent(i-1);slope=t.slope;touch=t.at;
  if(slope<0&&bars[i].close>at(slope,i)){frozen=slope;breaks.push({date:bars[i].date,close:bars[i].close,line:at(slope,i),failed:null});}
 }
 if(!(slope<0))return null;
 const n=bars.length-1,current=breaks.length&&!breaks[breaks.length-1].failed?breaks[breaks.length-1]:null;
 const end=current?bars.findIndex(b=>b.date===current.date):n+1;
 let attempts=1;const tried:Point[]=[{date:bars[ai].date,price:bars[ai].high}];
 for(let i=ai+2;i<end&&i<n-1;i++){
  const w=bars.slice(i-2,i+3);
  if(bars[i].high===Math.max(...w.map(x=>x.high))&&bars[i].high>=at(slope,i)*(1-TREND.near)){attempts++;tried.push({date:bars[i].date,price:bars[i].high});}
 }
 if(current)attempts++;
 return {anchor:{date:bars[ai].date,price:bars[ai].high},touch:touch>0?{date:bars[touch].date,price:bars[touch].high}:null,slope,today:at(slope,n),
  breaks,current,attempts,tried,height:bars[ai].high-low.price,lineAt:(date:string)=>{const i=bars.findIndex(b=>b.date===date);return i<0?null:at(slope,i);}};
}
/** 수렴 목표가: 돌파한 날의 추세선 가격 + (추세선 시작 고점 − 저점) × 0.25 · 0.5. */
export const targets=(base:number,height:number)=>[0.25,0.5].map(f=>({f,price:base+height*f}));

/** 매물대: 기간 안 거래량을 그날 저가~고가에 고르게 나눠 가격대별로 합친 것. step 달러 단위. */
export function volumeProfile(bars:Bar[],from:string,step=2){
 const m=new Map<number,number>();let total=0;
 for(const b of bars){
  if(b.date<from||!b.volume)continue;
  const lo=Math.floor(b.low/step),hi=Math.floor(b.high/step),share=b.volume/(hi-lo+1);
  for(let k=lo;k<=hi;k++)m.set(k,(m.get(k)??0)+share);
  total+=b.volume;
 }
 const bins=[...m.entries()].map(([k,v])=>({low:k*step,high:(k+1)*step,volume:v,share:total?v/total:0})).sort((x,y)=>x.low-y.low);
 return {bins,total};
}
/** 가장 두꺼운 매물대(연속 3칸 합 기준) 중 price 위에 있는 것. */
export function supplyAbove(bins:{low:number;high:number;share:number}[],price:number){
 let best:{low:number;high:number;share:number}|null=null;
 for(let i=0;i+2<bins.length;i++){
  if(bins[i].low<price)continue;
  const s=bins[i].share+bins[i+1].share+bins[i+2].share;
  if(!best||s>best.share)best={low:bins[i].low,high:bins[i+2].high,share:s};
 }
 return best;
}

/** 양봉업자 견해 기록(요약). 새 글은 사용자가 전달하면 덧붙인다. */
export const VIEWS=[
 {date:'2026-11-23',title:'투자특강 교재 11월 4주차',stance:'하락장 진행',points:['0.382(약 123.5달러)에 닿음 · 0.5(약 103.5달러)가 가장 유력한 저점','0.382 · 0.5 · 0.618에서 3분할 접근','반등장 목표는 1.272(약 328달러)']},
 {date:'2026-12-18',title:'초보자 특강: 반도체는 4차에 뚫었어요',stance:'단기 반등 인정 · 이후 재하락 우선',points:['고점끼리 이은 하락 추세선을 4번째 시도에 긴 양봉으로 돌파 — 3차는 가짜가 많고 4차는 진짜일 확률이 높다고 봄','체크 자리 ① 152~153달러(0.25 목표치 + 되돌림 0.5, 하루 이틀 조정 가능) ② 157달러 매물대 ③ 162~164달러(되돌림 0.618 약 162 · 0.5 목표가 164 = 반등의 최대 목표, 매도 관점)','2018 · 2022년(금리 인상기)에도 추세선 돌파 뒤 반등이 되돌림 0.618에서 멈추고 다시 하락','그 뒤 전저점을 다시 이탈하는 시나리오를 우선으로 봄']},
 {date:'2026-12-20',title:'리밸런싱 · SOXL 스토캐스틱',stance:'한 번 더 상승 기대',points:['12-18 장 마감 뒤 지수 리밸런싱(21일부터 적용) — 과거 리밸런싱 뒤 오른 경우가 많았고 2022년 3월 구간과 비슷하다고 봄','SOXL 일봉 스토캐스틱(5,3,3)이 과매도에서 한 번도 꺾이지 않고 과열까지 올라온 것을 강세로 해석','SOXX가 저점을 높인 자리라 추가 상승을 기대']},
] as const;
/** 작성자가 짚은 자리(2026-12-18 · 12-20 글). */
export const AUTHOR_SPOTS={date:'2026-12-20',pause:[152,153] as [number,number],supply:157,max:[162,164] as [number,number],retrace:{'0.5':153.28,'0.618':162.98} as Record<string,number>,attempt:4};
