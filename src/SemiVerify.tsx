/** 주장 검증: 양봉업자 글의 주장 네 가지를 SOXX · SOXL 일봉으로 다시 잰 결과(사전 등록 뒤 계산, 2026-12-20).
 *  숫자는 비공개 저장소 outputs/research/adhoc-2026-12-20-soxx-claims/RESULTS.md 의 값이며 자동으로 다시 계산되지 않는다. */
import {useMemo} from 'react';
import {ResponsiveContainer,LineChart,Line,XAxis,YAxis,Tooltip,CartesianGrid,ReferenceLine} from 'recharts';
import {swing} from './semi-daily';
import {ANALOGS,downTrend} from './semi-plan';
import {cycleFrom,doubleTop,stages,type Bar} from './semis';
const AS_OF='2026-12-18';
const BEFORE=30,AFTER=60;
/** 추세선 돌파일을 0으로 맞춘 되돌림 경로: 0 = 하락 저점, 1 = 하락 고점(로그). */
function path(bars:Bar[],high:number,low:number,breakout:string){
 const i=bars.findIndex(b=>b.date===breakout);if(i<0)return null;
 const m=new Map<number,number>();
 for(let k=-BEFORE;k<=AFTER;k++){const b=bars[i+k];if(b)m.set(k,Math.log(b.close/low)/Math.log(high/low));}
 return m;
}
const CLAIMS=[
 {claim:'4차 돌파는 3차보다 믿을 만하다',how:'하락 추세선 돌파 44건(2001~) · 돌파 뒤 20거래일 수익률과 60거래일 안 저점 재이탈 비율',
  rows:[['4차 이상(27건)','+1.5%','재이탈 31%'],['3차 이하(17건)','−3.3%','재이탈 38%']],stat:'차이 t 1.50',verdict:'방향은 같으나 확인 안 됨',tone:'weak',
  note:'차이(약 4.8%p)는 작성자 말과 같은 방향이지만 건수가 적어 우연과 구분되지 않습니다. 돌파 전체의 20일 수익률(−0.3%)은 모든 날 평균(+1.3%)보다 낮았습니다.'},
 {claim:'반등은 되돌림 0.618에서 멈춘다',how:'같은 돌파 42건 · 돌파 뒤 60거래일(또는 저점 재이탈 전)까지 반등이 닿은 최고 되돌림',
  rows:[['0.5 미만에서 끝남','9건','21%'],['0.5~0.7에서 끝남','13건','31%'],['0.7 넘게 감','20건','48%']],stat:'중앙값 0.68 · 0.618 넘은 것 69% · 전고점까지 31%',verdict:'뒷받침 안 됨',tone:'no',
  note:'가장 흔한 경우는 0.7을 넘는 것이었습니다. 2018 · 2022년처럼 0.618 근처에서 멈춘 사례는 셋 중 하나꼴입니다. 162~164달러를 ‘넘지 못할 자리’로 단정하기는 어렵습니다.'},
 {claim:'리밸런싱 뒤에는 오른다',how:'3 · 6 · 9 · 12월 셋째 금요일 101번 · 그 뒤 수익률을 모든 날 평균과 비교',
  rows:[['5거래일','−0.1%','평소 +0.3%'],['10거래일','+0.4%','평소 +0.6%'],['20거래일','+0.9%','평소 +1.3%']],stat:'10거래일 t −0.39',verdict:'확인 안 됨',tone:'no',
  note:'리밸런싱 뒤 수익률은 평소와 다르지 않았고 오히려 조금 낮았습니다.'},
 {claim:'SOXL 스토캐스틱이 과매도에서 과열로 직행하면 강세다',how:'SOXL %K(5,3,3)가 20 미만에서 매일 올라 80을 넘은 92번(2010~) · 그 뒤 SOXL 수익률',
  rows:[['5거래일','−0.9%','평소 +1.3%'],['10거래일','+2.3%','평소 +2.4%'],['20거래일','+5.2%','평소 +4.9%']],stat:'10거래일 t −0.02',verdict:'확인 안 됨',tone:'no',
  note:'그 뒤 10 · 20거래일 수익률은 평소와 같았고, 직후 5거래일은 평소보다 낮았습니다(t −1.55).'},
] as const;
export default function SemiVerify({bars}:{bars:Bar[]}){
 const overlay=useMemo(()=>{
  const ext=(from:string,to:string,k:'high'|'low')=>{let v=k==='high'?-Infinity:Infinity;for(const b of bars)if(b.date>=from&&b.date<=to)v=k==='high'?Math.max(v,b.high):Math.min(v,b.low);return v;};
  const series:{name:string;m:Map<number,number>;peak:number}[]=[];
  for(const a of ANALOGS){const h=ext(a.high,a.high,'high'),l=ext(a.low,a.low,'low'),m=path(bars,h,l,a.breakout);if(m)series.push({name:a.name,m,peak:Math.max(...[...m.entries()].filter(([k])=>k>=0&&k<=30).map(([,v])=>v))});}
  const st=stages(bars),c=st?cycleFrom(bars,st.low,st.high):null;
  if(c){const second=doubleTop(bars,c.high)?.second??null;
   const sw=swing(bars,c.high,second),tr=sw?downTrend(bars,sw.low):null;
   if(sw&&tr?.current){const m=path(bars,sw.high.price,sw.low.price,tr.current.date);if(m)series.push({name:'지금',m,peak:Math.max(...[...m.entries()].filter(([k])=>k>=0).map(([,v])=>v))});}}
  const rows:Record<string,number|null>[]=[];for(let k=-BEFORE;k<=AFTER;k++){const r:Record<string,number|null>={k};for(const x of series)r[x.name]=x.m.get(k)??null;rows.push(r);}
  return {rows,series};
 },[bars]);
 const COLOR:Record<string,string>={'2018년':'var(--ma120)','2022년':'var(--ma60)','지금':'var(--semi-up)'};
 return <section className="semi-block semi-verify" aria-label="주장 검증">
  <h4>주장 검증 <small>양봉업자 글의 주장을 SOXX(2001~) · SOXL(2010~) 일봉으로 다시 잰 결과 · 판정 기준을 먼저 적어 두고 계산 · 기준일 {AS_OF} · 자동 갱신 아님</small></h4>
  <h5 className="stoch-title">2018 · 2022년과 지금 겹쳐 보기 <small>가로 = 하락 추세선 돌파일로부터 거래일 수 · 세로 = 하락폭을 얼마나 되찾았나(0 = 저점, 1 = 고점, 로그) · 작성자가 비교한 두 구간</small></h5>
  <div className="semi-chart-daily"><ResponsiveContainer width="100%" height="100%"><LineChart data={overlay.rows} margin={{top:10,right:70,left:0,bottom:0}}>
   <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 5"/>
   <XAxis dataKey="k" type="number" domain={[-BEFORE,AFTER]} ticks={[-30,-20,-10,0,10,20,30,40,50,60]} tick={{fontSize:11,fill:'var(--muted)'}} tickFormatter={k=>Number(k)===0?'돌파일':`${Number(k)>0?'+':''}${k}`}/>
   <YAxis domain={[-0.6,1.05]} allowDataOverflow ticks={[-0.5,0,0.25,0.5,0.618,1]} width={44} tick={{fontSize:11,fill:'var(--muted)'}}/>
   <ReferenceLine x={0} stroke="var(--muted)" strokeDasharray="2 4"/>
   <ReferenceLine y={0.618} stroke="var(--semi-target)" strokeDasharray="6 3" label={{value:'0.618',position:'right',fontSize:10,fill:'var(--semi-target)'}}/>
   <ReferenceLine y={0.5} stroke="var(--semi-box)" strokeDasharray="4 3" label={{value:'0.5',position:'right',fontSize:10,fill:'var(--muted)'}}/>
   <ReferenceLine y={0} stroke="var(--muted)" label={{value:'저점',position:'right',fontSize:10,fill:'var(--muted)'}}/>
   <Tooltip content={({active,payload,label})=>{if(!active||!payload?.length)return null;return <div className="chart-tip"><strong>돌파일 {Number(label)>=0?'+':''}{label}거래일</strong>{payload.map(p=><div key={String(p.name)}>{p.name}: {typeof p.value==='number'?p.value.toFixed(3):'—'}</div>)}</div>;}}/>
   {overlay.series.map(x=><Line key={x.name} dataKey={x.name} name={x.name} stroke={COLOR[x.name]} strokeWidth={x.name==='지금'?2.4:1.6} dot={false} connectNulls={false} isAnimationActive={false}/>)}
  </LineChart></ResponsiveContainer></div>
  <p className="semi-legend">{overlay.series.map(x=><span key={x.name}><i style={{borderColor:COLOR[x.name]}}/>{x.name} · 돌파 뒤 반등 최고 {x.peak.toFixed(3)}</span>)}</p>
  <ul className="semi-notes">
   <li>2018년과 2022년 모두 돌파 뒤 반등이 종가 기준 0.60~0.62(장중 고가 기준 0.62~0.63)에서 멈추고 저점 아래로 내려갔습니다. 작성자 글의 관찰과 자료가 일치합니다.</li>
   <li>그 뒤는 달랐습니다. 2018년은 저점을 깬 뒤 돌파일로부터 60거래일 안에 하락 전 고점까지 회복했고, 2022년은 계속 내려갔습니다.</li>
   <li>다만 이 두 번은 작성자가 고른 사례입니다. 추세선 돌파 42건 전체로 보면 0.618을 넘어간 경우가 69%였습니다(아래 표).</li>
  </ul>
  <div className="semi-claims">{CLAIMS.map(c=><article key={c.claim} className={c.tone}>
   <b>{c.claim}</b><em>{c.verdict}</em><small>{c.how}</small>
   <table className="semi-table"><tbody>{c.rows.map(r=><tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody></table>
   <span>{c.stat}</span><p>{c.note}</p></article>)}</div>
  <ul className="semi-notes">
   <li>판정: 가설 방향이면서 |t| ≥ 2이면 ‘자료가 뒷받침’, 아니면 ‘확인 안 됨’. 네 가지 모두 기준을 넘지 못했습니다.</li>
   <li>‘확인 안 됨’은 틀렸다는 뜻이 아니라, 과거 자료에서 평소와 구분되는 차이가 보이지 않았다는 뜻입니다. 작성자는 차트 모양 · 뉴스 · 수급을 함께 보고 판단하므로 이 표가 그 판단 전체를 재현하지는 않습니다.</li>
   <li>추세선과 시도 횟수는 이 사이트 규칙으로 센 것이라 손으로 그은 것과 다를 수 있습니다. 이번 12-17 돌파는 같은 규칙에서도 4차로 나왔습니다.</li>
  </ul>
 </section>;
}
