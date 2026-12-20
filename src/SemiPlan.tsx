import {useMemo} from 'react';
import {ZONES,pair,soxlAt,swing} from './semi-daily';
import {AUTHOR_SPOTS,VIEWS,confirmation,downTrend,supplyAbove,targets,volumeProfile} from './semi-plan';
import type {Bar,Live,Point} from './semis';

const usd=(v:number|null|undefined,d=2)=>v==null?'—':`$${v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})}`;
const pct=(v:number|null|undefined,d=1)=>v==null?'—':`${v>0?'+':v<0?'−':''}${Math.abs(v*100).toFixed(d)}%`;
const tone=(v:number|null|undefined)=>v==null||v===0?'':v>0?'positive':'negative';

/** 오늘 판단: 작성자 시나리오의 자리들을 자료로 다시 계산해 한 줄씩 보여 주고, 글의 체크리스트 4개를 자동 판정한다. */
export default function SemiPlan({bars,confirmed,soxl,soxlQuote,soxxLive,cycleHigh,second,stageConfirm,cycleHalf}:{bars:Bar[];confirmed:Bar[];soxl:Bar[]|null;soxlQuote:Live|null;soxxLive:boolean;cycleHigh:Point;second:Point|null;stageConfirm:number|null;cycleHalf:number}){
 const v=useMemo(()=>{
  const sw=swing(confirmed,cycleHigh,second);if(!sw)return null;
  const trend=downTrend(confirmed,sw.low);
  const profile=volumeProfile(confirmed,sw.high.date,2);
  const close=new Map(confirmed.map(b=>[b.date,b.close]));
  const closeOn=(date:string)=>{let c:number|null=null;for(const b of confirmed){if(b.date>date)break;c=b.close;}return close.get(date)??c;};
  return {sw,trend,profile,tg:trend?.current?targets(trend.current.line,trend.height):null,cf:trend?confirmation(confirmed,trend):null,closeOn};
 },[confirmed,cycleHigh,second]);
 if(!v)return <p className="notice">이번 하락 구간을 찾지 못했습니다.</p>;
 const {sw,trend,tg,cf}=v,price=bars[bars.length-1].close;
 const base=soxxLive&&soxlQuote?{soxx:price,soxl:soxlQuote.price}:soxl?pair(bars,soxl):null;
 const lv=(r:number)=>sw.levels.find(l=>l.r===r)!.price;
 const supply=supplyAbove(v.profile.bins,Math.min(price,ZONES[0].low));
 const sx=(t:number)=>{if(!base)return '—';const x=soxlAt(base.soxx,base.soxl,t);return Math.abs(x.high-x.low)<0.05?usd(x.low,1):`${usd(x.low,1)}~${x.high.toFixed(1)}`;};
 const state=(lo:number,hi:number,up=true)=>up?(price>hi?'지남(위)':price>=lo?'지금 이 구간':`${pct(lo/price-1)} 남음`):(price<lo?'이탈':`${pct(hi/price-1)} 아래`);
 const steps=[
  {n:'①',name:'1차 체크 자리',author:`${AUTHOR_SPOTS.pause[0]}~${AUTHOR_SPOTS.pause[1]}달러`,calc:`되돌림 0.5 = ${usd(lv(0.5))}${tg?` · 0.25 목표 = ${usd(tg[0].price)}`:''}`,lo:ZONES[0].low,hi:ZONES[0].high,note:'0.25 목표치와 되돌림 0.5가 겹치는 자리 · 하루 이틀 조정이 나올 수 있음',up:true},
  {n:'②',name:'위쪽 매물대',author:`${AUTHOR_SPOTS.supply}달러`,calc:supply?`거래가 가장 몰린 가격대 ${usd(supply.low,0)}~${supply.high}(하락 구간 거래량의 ${(supply.share*100).toFixed(0)}%)`:'—',lo:supply?.low??AUTHOR_SPOTS.supply,hi:supply?.high??AUTHOR_SPOTS.supply,note:'본전 생각에 파는 사람들이 기다리는 자리',up:true},
  {n:'③',name:'반등의 최대 목표',author:`${AUTHOR_SPOTS.max[0]}~${AUTHOR_SPOTS.max[1]}달러`,calc:`되돌림 0.618 = ${usd(lv(0.618))}${tg?` · 0.5 목표 = ${usd(tg[1].price)}`:''}`,lo:ZONES[1].low,hi:ZONES[1].high,note:'매수보다 매도 쪽 관점 · 2018 · 2022년에 반등이 멈춘 자리',up:true},
  {n:'④',name:'반등 뒤 되밀림',author:`약 ${AUTHOR_SPOTS.path}달러`,calc:`하락 추세선 오늘 ${usd(trend?.today)}`,lo:AUTHOR_SPOTS.path,hi:AUTHOR_SPOTS.path,note:'12-20 글 차트의 예상 경로: 0.618 부근까지 오른 뒤 추세선 아래로',up:false},
  {n:'⑤',name:'전저점 재이탈',author:'우선 시나리오',calc:`이번 저점 ${usd(sw.low.price)}(${sw.low.date})`,lo:sw.low.price,hi:sw.low.price,note:'반등 뒤 전저점을 다시 이탈하는 흐름을 우선으로 봄',up:false},
  {n:'⑥',name:'큰 그림의 바닥',author:`약 ${AUTHOR_SPOTS.floor}달러`,calc:`사이클 되돌림 0.5 = ${usd(cycleHalf)}`,lo:cycleHalf,hi:cycleHalf,note:'11월 글: 이 근처에서 조정이 끝나면 1~2년 뒤 320달러대',up:false},
 ];
 const cur=trend?.current,broke=!!cur;
 const checks=[
  {q:'하락 추세선을 몇 번째에 뚫었나',a:trend?(broke?`${trend.attempts}번째 시도에 추세선 돌파${cf&&!cf.captured?' · 확정 전':''}`:`${trend.attempts}번 시도 · 아직 선 아래`):'—',ok:broke&&trend!.attempts>=4&&!!cf?.captured,
   d:trend?`${trend.anchor.date.slice(5)} 고점 ${usd(trend.anchor.price,1)}에서 그은 선${cur?` · ${cur.date.slice(5)} 종가 ${usd(cur.close)}가 선(${usd(cur.line)}) 위로`:''} · 오늘 선 ${usd(trend.today)}${trend.breaks.filter(b=>b.failed).map(b=>` · ${b.date.slice(5)} 돌파는 다음 날 실패`).join('')}`:'추세선을 그을 고점을 찾지 못함',
   author:`작성자: ${AUTHOR_SPOTS.attempt}차 돌파 — 3차면 한 번 더 의심, 4차면 조금 더 믿어 봄`},
  {q:'위쪽 매물대는 어디인가',a:supply?`${usd(supply.low,0)}~${supply.high}`:'—',ok:null,
   d:supply?`${sw.high.date.slice(5)} 고점 뒤 거래량을 가격대별로 합쳤을 때 현재가 위에서 가장 두꺼운 6달러 구간 · ${state(supply.low,supply.high)}`:'거래량 자료 없음',author:`작성자: ${AUTHOR_SPOTS.supply}달러 매물대`},
  {q:'목표가 0.25 · 0.5 자리는 어디인가',a:tg?`${usd(tg[0].price,1)} · ${usd(tg[1].price,1)}`:'—',ok:null,
   d:tg&&trend?`돌파한 날 추세선 ${usd(cur!.line)} + (선 시작 고점 − 저점 = ${usd(trend.height,1)}) × 0.25 · 0.5 · 그다음 0.75 = ${usd(tg[2].price,1)}, 1 = ${usd(tg[3].price,1)}`:'추세선 돌파 뒤에 계산',author:`작성자: ${AUTHOR_SPOTS.pause[0]}~${AUTHOR_SPOTS.pause[1]} · ${AUTHOR_SPOTS.max[1]}달러 — 반등이 마무리되기 쉬운 자리`},
  {q:'되돌림 0.618 자리는 어디인가',a:usd(lv(0.618)),ok:null,
   d:`${usd(sw.high.price)}(${sw.high.date.slice(5)}) → ${usd(sw.low.price)}(${sw.low.date.slice(5)}) 하락의 로그 되돌림 · 지금 ${sw.position.toFixed(3)} · 0.5 = ${usd(lv(0.5))}`,author:`작성자: 약 ${AUTHOR_SPOTS.retrace['0.618']}달러 — 2018 · 2022년 모두 여기서 반등이 멈춤`},
 ];
 return <section className="semi-block semi-plan" aria-label="오늘 판단">
  <h4>시나리오 지도 <small>양봉업자 글({AUTHOR_SPOTS.date})의 자리를 자료로 다시 계산 · 가격대는 직접 정한 저항 구간 · 작성자 견해 요약이며 투자 권유가 아닙니다</small></h4>
  <div className="semi-table-scroll"><table className="semi-table plan">
   <thead><tr><th>순서</th><th>자리</th><th>SOXX 구간</th><th>지금 {usd(price)} 대비</th><th>SOXL 환산{base?` (지금 ${usd(base.soxl)})`:''}</th><th>작성자</th><th>자료 계산</th></tr></thead>
   <tbody>{steps.map(s=><tr key={s.n} className={s.up&&price>=s.lo&&price<=s.hi?'near':''}><td>{s.n}</td><td><b>{s.name}</b><small>{s.note}</small></td><td>{s.lo===s.hi?usd(s.lo):`${usd(s.lo)}~${s.hi.toFixed(2)}`}</td><td className={tone(s.lo/price-1)}>{state(s.lo,s.hi,s.up)}</td><td>{s.lo===s.hi?sx(s.lo):`${sx(s.lo)} → ${sx(s.hi)}`}</td><td>{s.author}</td><td>{s.calc}</td></tr>)}</tbody>
  </table></div>

  <h4 className="semi-sub">글의 체크리스트, 자료로 판정 <small>추세선 · 목표가 · 매물대는 글에 계산법이 다 나와 있지 않아 이 사이트 규칙으로 계산했고, 작성자 수치를 아래에 함께 적었습니다</small></h4>
  <div className="semi-checks">{checks.map(c=><article key={c.q} className={c.ok===true?'ok':''}><span>{c.q}</span><b>{c.a}</b><small>{c.d}</small><em>{c.author}</em></article>)}</div>

  {cf&&trend&&<>
   <h4 className="semi-sub">돌파 확인 단계 <small>작성자 규칙: 종가로 판단 · 일봉 → 주봉 순서로 확인 · 패턴 폭의 0.25를 장악해야 돌파 확정 · 돌파선 리테스트 성공이 핵심</small></h4>
   <ol className="semi-steps">
    <li className="ok"><b>일봉 종가 돌파</b><span>{cf.date} · {trend.attempts}번째 시도</span></li>
    <li className={cf.held==null?'':cf.held?'ok':'no'}><b>2거래일 유지</b><span>{cf.held==null?'다음 거래일 확인':cf.held?'다음 날도 선 위에서 마감':'다음 날 선 아래로'}</span></li>
    <li className={cf.weekly==null?'':cf.weekly?'ok':'no'}><b>주봉 종가 돌파</b><span>{cf.weekly==null?'이번 주 마감 때 확인':cf.weekly?'주 마지막 종가가 선 위':'주 마지막 종가가 선 아래'}</span></li>
    <li className={cf.captured?'ok':''}><b>0.25 장악</b><span>{cf.captured?`종가가 ${usd(cf.target25)} 위`:`종가 ${usd(cf.target25)} 이상 필요 · 지금 ${pct(cf.target25/price-1)} 남음${cf.everCaptured?' (한 번 넘었다가 내려옴)':''}`}</span></li>
    <li className={cf.retest==='ok'?'ok':cf.retest==='fail'?'no':''}><b>돌파선 리테스트</b><span>{cf.retest==='ok'?'선 근처까지 내려왔다가 선 위에서 마감':cf.retest==='fail'?'선 아래에서 마감':`아직 없음 · 선은 오늘 ${usd(trend.today)}`}</span></li>
   </ol>
   <p className="semi-stage-now"><b>{cf.captured?'0.25를 장악해 돌파가 확정된 상태입니다.':'추세선은 넘었지만 0.25 장악 전이라, 작성자 규칙으로는 아직 돌파가 확정되지 않았습니다.'}</b> 장악에 실패하고 선 아래로 돌아오면 속임수 돌파로 봅니다.</p>
  </>}

  <h4 className="semi-sub">이 시나리오가 틀리는 조건</h4>
  <ul className="semi-notes strong">
   <li><b>종가가 {usd(ZONES[1].high)} 위에 안착</b> — ‘반등은 0.618(162~164)에서 막힌다’는 전제가 깨집니다. 지금 {pct(ZONES[1].high/price-1)} 위. SOXL 약 {sx(ZONES[1].high)}.</li>
   {cf&&<li><b>종가가 돌파 장대양봉의 중심값 {usd(cf.center)} 아래</b> — 작성자는 장대양봉의 중심값을 지키는 동안 추세가 유지된다고 봅니다({cf.centerDate.slice(5)} 봉 기준). 지금 {pct(cf.center/price-1)} 아래. SOXL 약 {sx(cf.center)}. 1차 경계선입니다.</li>}
   {trend&&<li><b>종가가 하락 추세선(오늘 {usd(trend.today)}) 아래로 복귀</b> — {broke?`${trend.attempts}번째 돌파`:'돌파 시도'}가 실패한 것으로 봅니다. 지금 {pct(trend.today/price-1)} 아래. SOXL 약 {sx(trend.today)}.</li>}
   {stageConfirm!=null&&<li><b>관점이 엇갈리는 구간</b> — 이 사이트의 사이클 단계 규칙은 종가 {usd(stageConfirm)} 이상이면 ‘반등장 진입’으로 표시합니다. 작성자는 바로 그 위 162~164달러를 매도 자리로 봅니다. 그 구간에서는 두 표시가 반대 방향이라는 점을 알고 보셔야 합니다.</li>}
  </ul>

  <h4 className="semi-sub">견해 기록 <small>양봉업자 글 요약 · 그날 SOXX 종가와 그 뒤 변화</small></h4>
  <ol className="semi-views">{[...VIEWS].reverse().map(x=>{const c=v.closeOn(x.date);return <li key={x.date}><span>{x.date}</span><b>{x.title}</b><em>{x.stance}</em><small>그날 종가 {usd(c)} → 지금 {usd(price)}({pct(c?price/c-1:null)})</small><ul>{x.points.map(p=><li key={p}>{p}</li>)}</ul></li>;})}</ol>
 </section>;
}
