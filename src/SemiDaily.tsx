import {useMemo} from 'react';
import {ResponsiveContainer,ComposedChart,Line,Bar as RBar,XAxis,YAxis,Tooltip,CartesianGrid,ReferenceLine,ReferenceArea} from 'recharts';
import {Candle} from './ChartPrimitives';
import RsiChart from './RsiChart';
import StochChart from './StochChart';
import VolumeChart from './VolumeChart';
import {stochastic} from './stochastic';
import {MAS,ZONES,ZONES_SET,pair,rsi,sma,soxlAt,swing,tracking} from './semi-daily';
import {WEIGHTS,downTrend,volumeProfile} from './semi-plan';
import {rsiTrendlines} from './rsi-trend';
import type {Bar,Live,Point} from './semis';

const usd=(v:number|null|undefined,d=2)=>v==null?'—':`$${v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})}`;
const pct=(v:number|null|undefined,d=1)=>v==null?'—':`${v>0?'+':v<0?'−':''}${Math.abs(v*100).toFixed(d)}%`;
const tone=(v:number|null|undefined)=>v==null||v===0?'':v>0?'positive':'negative';
const Y=52,SPAN=130,SYNC='semi-daily';
const MA_COLOR=['var(--ma5)','var(--ma20)','var(--ma60)','var(--ma120)'];

/** 단기 흐름: SOXX 일봉 · 이동평균 · 거래량 · RSI · 스토캐스틱, 이번 하락 구간 되돌림, 직접 정한 저항 구간, SOXL 환산. */
export default function SemiDaily({bars,soxl,soxlQuote,soxxLive,cycleHigh,second,confirm,narrow}:{bars:Bar[];soxl:Bar[]|null;soxlQuote:Live|null;soxxLive:boolean;cycleHigh:Point;second:Point|null;confirm:number|null;narrow:boolean}){
 const v=useMemo(()=>{
  const closes=bars.map(b=>b.close),ma=MAS.map(n=>sma(closes,n)),r=rsi(closes),st=stochastic(bars);
  const all=bars.map((b,i)=>({...b,wick:[b.low,b.high] as [number,number],ma5:ma[0][i],ma20:ma[1][i],ma60:ma[2][i],ma120:ma[3][i],rsi:r[i],previousClose:i?bars[i-1].close:null}));
  const from=Math.max(0,bars.length-SPAN),rows=all.slice(from),last=all[all.length-1],prev=all[all.length-2];
  const sw=swing(bars,cycleHigh,second),trend=sw?downTrend(bars,sw.low):null;
  const lrows=soxl?soxl.slice(-SPAN):null,lst=soxl?stochastic(soxl):null,lc=soxl?soxl.map(b=>b.close):null,lm=lc?[sma(lc,5),sma(lc,20)]:null,lf=soxl?Math.max(0,soxl.length-SPAN):0;
  const lev=lrows&&lm?lrows.map((b,i)=>({...b,wick:[b.low,b.high] as [number,number],ma5:lm[0][lf+i],ma20:lm[1][lf+i]})):null;
  const profile=sw?volumeProfile(bars,sw.high.date,2):null;
  return {rows,last,prev,stoch:st.slice(from),k:st[st.length-1],sw,trend,lev,lstoch:lst?lst.slice(lf):null,lk:lst?lst[lst.length-1]:null,profile,rsiLines:rsiTrendlines(rows.map(r=>({date:r.date,rsi:r.rsi}))),
   track:soxl?[5,20,60].map(n=>tracking(bars,soxl,n)).filter(<T,>(x:T|null):x is T=>x!=null):[]};
 },[bars,soxl,cycleHigh,second]);
 const {rows,last,sw}=v,price=last.close;
 /* SOXX ↔ SOXL pair: both live quotes when available, otherwise the latest closes of the same date. */
 const base=soxxLive&&soxlQuote?{date:'실시간',soxx:price,soxl:soxlQuote.price}:soxl?pair(bars,soxl):null;
 const lows=rows.map(r=>r.low),highs=rows.map(r=>r.high);
 const lo=Math.min(...lows)*0.97,hi=Math.max(...highs,ZONES[1].high)*1.02;
 const mas=[last.ma5,last.ma20,last.ma60,last.ma120];
 const above=mas.filter(m=>m!=null&&price>=m).length,known=mas.filter(m=>m!=null).length;
 const order=mas.every(m=>m!=null)?(mas[0]!>mas[1]!&&mas[1]!>mas[2]!&&mas[2]!>mas[3]!?'정배열(5>20>60>120)':mas[0]!<mas[1]!&&mas[1]!<mas[2]!&&mas[2]!<mas[3]!?'역배열(5<20<60<120)':'혼조'):'—';
 const zoneState=(z:(typeof ZONES)[number])=>price>z.high?'돌파(구간 위)':price>=z.low?'구간 안':`${pct(z.low/price-1)} 남음`;
 type Level={name:string;price:number;kind:string};
 const levels:Level[]=[
  ...ZONES.flatMap(z=>[{name:`${z.label} 하단`,price:z.low,kind:'zone'},{name:`${z.label} 상단`,price:z.high,kind:'zone'}]),
  ...(confirm?[{name:'반등장 확인 기준(종가)',price:confirm,kind:'stage'}]:[]),
  ...(sw?sw.levels.map(l=>({name:`하락 되돌림 ${l.r}`,price:l.price,kind:'fib'})):[]),
  ...MAS.map((n,i)=>mas[i]!=null?{name:`${n}일선`,price:mas[i]!,kind:'ma'}:null).filter((x):x is Level=>x!=null),
  ...(sw?[{name:`이번 저점(${sw.low.date.slice(5)})`,price:sw.low.price,kind:'low'}]:[]),
 ].sort((a,b)=>b.price-a.price);
 return <section className="semi-block semi-daily" aria-label="SOXX 단기 흐름">
  <h4>단기 흐름 <small>SOXX 일봉 · 최근 {rows.length}거래일 · 이동평균 5 · 20 · 60 · 120일 · 보라 띠 = 직접 정한 저항 구간({ZONES_SET})</small></h4>
  <div className="semi-cards daily">
   <article><span>이동평균</span><b>{above}/{known}개 위</b><small>{order} · 20일선 {usd(last.ma20)}({pct(last.ma20?price/last.ma20-1:null)}) · 60일 이격 {pct(last.ma60?price/last.ma60-1:null)}</small></article>
   <article><span>RSI(14)</span><b>{last.rsi==null?'—':last.rsi.toFixed(1)}</b><small>{last.rsi==null?'':last.rsi<30?'30 미만 과매도 구간':last.rsi>=70?'70 이상 과매수 구간':'30~70'} · 전일 {v.prev?.rsi==null?'—':v.prev.rsi.toFixed(1)}</small></article>
   <article><span>스토캐스틱(5,3,3)</span><b>{v.k?.k==null?'—':v.k.k.toFixed(1)}</b><small>%D {v.k?.d==null?'—':v.k.d.toFixed(1)} · {v.k?.k==null||v.k.d==null?'—':v.k.k>=v.k.d?'%K가 %D 위':'%K가 %D 아래'}</small></article>
   <article><span>이번 하락 되돌림</span><b>{sw?sw.position.toFixed(3):'—'}</b><small>{sw?`${usd(sw.high.price)}(${sw.high.date.slice(5)}) → ${usd(sw.low.price)}(${sw.low.date.slice(5)}) 중 회복 비율`:'—'}</small></article>
   {ZONES.map(z=><article key={z.label} className="zone"><span>{z.label}</span><b>{usd(z.low)}~{z.high.toFixed(2)}</b><small>{zoneState(z)}{base&&price<z.low?` · SOXL 약 ${usd(soxlAt(base.soxx,base.soxl,z.low).low,1)}`:''}</small></article>)}
  </div>
  <div className="semi-chart-daily"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={rows} syncId={SYNC} margin={{top:10,right:narrow?70:112,left:0,bottom:0}}>
   <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 5"/>
   <XAxis dataKey="date" tickFormatter={d=>String(d).slice(5)} tick={{fontSize:11,fill:'var(--muted)'}} minTickGap={28}/>
   <YAxis domain={[lo,hi]} allowDataOverflow width={Y} tick={{fontSize:11,fill:'var(--muted)'}} tickFormatter={t=>`$${Math.round(Number(t))}`}/>
   {ZONES.map(z=><ReferenceArea key={z.label} y1={z.low} y2={z.high} fill="var(--semi-zone)" stroke="var(--semi-zone-line)" strokeOpacity={0.7} label={{value:narrow?z.label.slice(0,2):`${z.label} ${z.low}~${z.high}`,position:'insideTopLeft',fontSize:10,fill:'var(--semi-zone-line)'}}/>)}
   {sw&&[{r:0,price:sw.low.price},...sw.levels,{r:1,price:sw.high.price}].filter(l=>l.price<=hi).map(l=><ReferenceLine key={l.r} y={l.price} stroke="var(--semi-box)" strokeDasharray={l.r===0||l.r===1?'0':'4 3'} label={{value:`${l.r} $${l.price.toFixed(1)}`,position:'right',fontSize:10,fill:'var(--muted)'}}/>)}
   {confirm!=null&&confirm<=hi&&<ReferenceLine y={confirm} stroke="var(--semi-target)" strokeDasharray="6 3" label={{value:narrow?`확인 $${confirm.toFixed(0)}`:`반등장 확인 $${confirm.toFixed(1)}`,position:'insideBottomRight',fontSize:10,fill:'var(--semi-target)'}}/>}
   <Tooltip content={({active,payload,label})=>{const r=payload?.[0]?.payload as (typeof rows)[number]|undefined;if(!active||!r)return null;const c=r.previousClose?r.close/r.previousClose-1:null;
    return <div className="chart-tip"><strong>{label}</strong><div>시가 {usd(r.open)} · 고가 {usd(r.high)}</div><div>저가 {usd(r.low)} · 종가 {usd(r.close)} <span className={tone(c)}>({pct(c,2)})</span></div><div>5일 {usd(r.ma5)} · 20일 {usd(r.ma20)}</div><div>60일 {usd(r.ma60)} · 120일 {usd(r.ma120)}</div></div>;}}/>
   {v.trend&&rows.some(r=>r.date===v.trend!.anchor.date)&&<ReferenceLine segment={[{x:v.trend.anchor.date,y:v.trend.anchor.price},{x:last.date,y:v.trend.today}]} stroke="var(--semi-trend)" strokeWidth={1.6} ifOverflow="hidden"/>}
   <RBar dataKey="wick" name="일봉" shape={<Candle/>} maxBarSize={9} isAnimationActive={false}/>
   {MAS.map((n,i)=><Line key={n} dataKey={`ma${n}`} name={`${n}일선`} stroke={MA_COLOR[i]} strokeWidth={1.4} dot={false} activeDot={false} connectNulls={false} isAnimationActive={false}/>)}
  </ComposedChart></ResponsiveContainer></div>
  <p className="semi-legend">{MAS.map((n,i)=><span key={n}><i style={{borderColor:MA_COLOR[i]}}/>{n}일선 {usd(mas[i])}</span>)}<span><i className="zone"/>직접 정한 저항 구간</span><span><i className="box"/>이번 하락 구간 되돌림(로그 눈금)</span><span><i className="trend"/>하락 추세선{v.trend?.current?` · ${v.trend.current.date.slice(5)} 돌파`:''}</span><span><i className="target"/>반등장 확인 기준</span></p>
  <h5 className="stoch-title">거래량</h5>
  <VolumeChart data={rows} syncId={SYNC} yWidth={Y} margin={{left:0,right:narrow?70:112}}/>
  <h5 className="stoch-title">RSI(14) <small>Wilder · 30 미만 파랑 · 70 이상 빨강 · 굵은 선 = RSI 추세선(가격보다 먼저 돌파하는지 보는 용도)</small></h5>
  <div className="semi-chart-osc"><RsiChart series={rows} syncId={SYNC} yWidth={Y} right={narrow?70:112} trendlines={v.rsiLines}/></div>
  <h5 className="stoch-title">스토캐스틱 슬로우(5,3,3) <small>%K 실선 · %D 점선 · 20 미만 파랑 · 80 초과 빨강</small></h5>
  <div className="semi-chart-osc"><StochChart points={v.stoch} syncId={SYNC} yWidth={Y} right={narrow?70:112}/></div>

  {v.profile&&sw&&<>
   <h5 className="stoch-title">가격대별 거래량(매물대) <small>{sw.high.date} 고점 뒤 거래량을 2달러 칸으로 합침 · 막대가 길수록 그 가격대에서 거래가 많았음 · 현재가 위의 두꺼운 구간이 매물대</small></h5>
   <div className="semi-profile">{(()=>{const bins=v.profile.bins.filter(b=>b.low>=Math.floor(sw.low.price/2)*2-2&&b.low<=sw.high.price).reverse(),max=Math.max(...bins.map(b=>b.share));
    return bins.map(b=>{const here=price>=b.low&&price<b.high,zone=ZONES.some(z=>b.high>z.low&&b.low<z.high);
     return <div key={b.low} className={`${here?'here':''}${zone?' zone':''}${b.low>=price?' above':''}`}><span>${b.low}</span><i style={{width:`${(b.share/max*100).toFixed(1)}%`}}/><em>{(b.share*100).toFixed(1)}%{here?' ← 현재가':''}</em></div>;});})()}</div>
  </>}

  {v.lev&&v.lstoch&&<>
   <h5 className="stoch-title">SOXL 일봉 <small>실제 거래 종목 · 최근 {v.lev.length}거래일 · 이동평균 5 · 20일 · 종가 {usd(v.lev[v.lev.length-1].close)}</small></h5>
   <div className="semi-chart-soxl"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={v.lev} syncId="semi-soxl" margin={{top:10,right:narrow?70:112,left:0,bottom:0}}>
    <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 5"/>
    <XAxis dataKey="date" tickFormatter={d=>String(d).slice(5)} tick={{fontSize:11,fill:'var(--muted)'}} minTickGap={28}/>
    <YAxis scale="log" domain={['auto','auto']} width={Y} tick={{fontSize:11,fill:'var(--muted)'}} tickFormatter={t=>`$${Math.round(Number(t))}`}/>
    <Tooltip content={({active,payload,label})=>{const r=payload?.[0]?.payload as {open:number;high:number;low:number;close:number}|undefined;if(!active||!r)return null;return <div className="chart-tip"><strong>{label} · SOXL</strong><div>시가 {usd(r.open)} · 고가 {usd(r.high)}</div><div>저가 {usd(r.low)} · 종가 {usd(r.close)}</div></div>;}}/>
    <Line dataKey="close" name="SOXL 종가" stroke="var(--semi-line)" strokeWidth={1.8} dot={false} isAnimationActive={false}/>
    <Line dataKey="ma5" name="5일선" stroke="var(--ma5)" strokeWidth={1.2} dot={false} activeDot={false} isAnimationActive={false}/>
    <Line dataKey="ma20" name="20일선" stroke="var(--ma20)" strokeWidth={1.2} dot={false} activeDot={false} isAnimationActive={false}/>
   </ComposedChart></ResponsiveContainer></div>
   <h5 className="stoch-title">SOXL 스토캐스틱 슬로우(5,3,3) <small>%K {v.lk?.k==null?'—':v.lk.k.toFixed(1)} · %D {v.lk?.d==null?'—':v.lk.d.toFixed(1)} · 작성자는 과매도 → 과열 직행을 강세로 보지만, 과거 92번에서는 그 뒤 수익률이 평소와 같았습니다(주장 검증 탭)</small></h5>
   <div className="semi-chart-osc"><StochChart points={v.lstoch} syncId="semi-soxl" yWidth={Y} right={narrow?70:112}/></div>
  </>}

  <h5 className="stoch-title">SOXX 상위 10종목 비중 <small>리밸런싱 전({WEIGHTS.before}) → 뒤({WEIGHTS.after}) · {WEIGHTS.effective}부터 적용 · 작성자 글에서 옮긴 값이며 자동으로 갱신되지 않습니다</small></h5>
  <div className="semi-table-scroll"><table className="semi-table">
   <thead><tr><th>종목</th><th>리밸런싱 전</th><th>리밸런싱 뒤</th><th>변화</th></tr></thead>
   <tbody>{WEIGHTS.rows.map(([n,a,b])=><tr key={n}><td>{n}</td><td>{a.toFixed(2)}%</td><td>{b.toFixed(2)}%</td><td className={tone(b-a)}>{`${b>a?'+':b<a?'−':''}${Math.abs(b-a).toFixed(2)}%p`}</td></tr>)}</tbody>
  </table></div>

  <h5 className="stoch-title">SOXX 레벨 → SOXL 환산 <small>{base?`기준 SOXX ${usd(base.soxx)} = SOXL ${usd(base.soxl)}(${base.date})`:'SOXL 자료가 아직 없습니다(다음 미국 자료 수집 뒤 표시)'}</small></h5>
  <div className="semi-table-scroll"><table className="semi-table">
   <thead><tr><th>SOXX 레벨</th><th>SOXX 가격</th><th>지금 대비</th><th>SOXL 예상</th><th>SOXL 지금 대비</th></tr></thead>
   <tbody>{levels.map(l=>{const x=base?soxlAt(base.soxx,base.soxl,l.price):null,near=Math.abs(l.price/price-1)<0.004;
    return <tr key={l.name} className={`${l.kind}${l.price>=price?' up':' down'}${near?' near':''}`}><td>{l.name}</td><td>{usd(l.price)}</td><td className={tone(l.price/price-1)}>{pct(l.price/price-1)}</td><td>{x?(Math.abs(x.high-x.low)<0.05?usd(x.low,1):`${usd(x.low,1)} ~ ${x.high.toFixed(1)}`):'—'}</td><td>{x&&base?`${pct(x.low/base.soxl-1,0)}${Math.abs(x.high-x.low)<0.05?'':` ~ ${pct(x.high/base.soxl-1,0)}`}`:'—'}</td></tr>;})}</tbody>
  </table></div>
  {v.track.length>0&&<div className="semi-table-scroll"><table className="semi-table">
   <thead><tr><th>최근 구간</th><th>SOXX</th><th>SOXL 실제</th><th>SOXX × 3</th><th>차이(실제 − 3배)</th></tr></thead>
   <tbody>{v.track.map(t=><tr key={t.n}><td>{t.n}거래일<small>{t.from} ~ {t.to}</small></td><td className={tone(t.soxx)}>{pct(t.soxx)}</td><td className={tone(t.soxl)}>{pct(t.soxl)}</td><td>{pct(t.simple)}</td><td className={tone(t.gap)}><b>{`${t.gap>0?'+':t.gap<0?'−':''}${Math.abs(t.gap*100).toFixed(1)}%p`}</b></td></tr>)}</tbody>
  </table></div>}
  <ul className="semi-notes">
   <li>SOXL은 SOXX의 <b>하루</b> 등락을 3배로 따라갑니다. 예상가의 낮은 쪽은 하루 만에 그 가격에 갈 때(단순 3배), 높은 쪽은 며칠에 걸쳐 한 방향으로 갈 때(복리)입니다. 오르내리며 가면 두 값보다 낮아집니다.</li>
   <li>아래 표의 ‘차이’가 마이너스면 그 기간 동안 출렁임 때문에 SOXL이 단순 3배보다 덜 벌었다(더 잃었다)는 뜻입니다. 보유 기간이 길고 변동이 클수록 커집니다.</li>
   <li>저항 구간은 직접 정하신 값({ZONES_SET})이라 자동으로 바뀌지 않습니다. 이동평균 · RSI · 스토캐스틱 · 되돌림은 이 사이트에서 성과를 검증한 지표가 아닌 참고 표시이며, 투자 권유가 아닙니다.</li>
  </ul>
 </section>;
}
