/** 자동매매 성과 옆에 붙이는 비교 기준: 같은 기간 KOSPI200 ETF(KODEX 200)를 그냥 들고 있었을 때.
 *  봇의 일별 평가자산 날짜마다 ETF 종가를 맞춰 시작일 종가 대비 누적 수익률을 낸다. 종가가 없는 날은 비워 둔다(채우지 않음).
 *  ETF 가격은 시뮬레이션 입력의 ETF_KOSPI200(분배금 미반영 가격)이다. */
export type EquityDay={date:string;equity:number};
export type IndexBar={date:string;close:number|null}|null;
export type BenchRow={date:string;bot:number|null;etf:number|null;excess:number|null};
export function benchmark(equity:EquityDay[],base:number|null,etf:IndexBar[]):{rows:BenchRow[];last:BenchRow|null;start:string|null}{
 const close=new Map<string,number>();
 for(const b of etf)if(b&&typeof b.close==='number'&&b.close>0)close.set(b.date,b.close);
 const first=equity.find(d=>close.has(d.date));
 const c0=first?close.get(first.date)!:null;
 const rows=equity.map(d=>{
  const bot=base&&base>0?(d.equity/base-1)*100:null;
  const c=close.get(d.date);
  const etfReturn=c0&&c&&first&&d.date>=first.date?(c/c0-1)*100:null;
  return {date:d.date,bot,etf:etfReturn,excess:bot!=null&&etfReturn!=null?bot-etfReturn:null};
 });
 const last=[...rows].reverse().find(r=>r.etf!=null)??null;
 return {rows,last,start:first?.date??null};
}
