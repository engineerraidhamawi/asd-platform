'use client'
import {useState} from 'react'
import {Activity,ClipboardList,Target,AudioLines} from 'lucide-react'
import {domains,options,modalities,riyadhDay,type Row} from '@/lib/remote'
import {fixedTargets} from '@/lib/fictionalSession'
import './clinical-intelligence.css'

export function historyFor(rows:Row[],row:Row){
 return rows.filter(x=>x.state.consent&&!x.state.closed&&(row.profileKey?x.profileKey===row.profileKey:x.id===row.id))
 .sort((a,b)=>a.createdAt.localeCompare(b.createdAt))
}
function metrics(row:Row){
 const s=row.state.student
 const answers=s?.submitted?s.answers:[]
 const items=answers.flatMap((a,j)=>options[j]?.includes(a.value)?[{...a,j}]:[])
 const scored=items.filter(x=>fixedTargets[x.j])
 const supported=items.filter(a=>a.help==='hint'||a.help==='assisted')
 const matched=scored.filter(x=>x.value===fixedTargets[x.j])
 return {answered:items.length,total:answers.length,items,scored,matched,supported,skipped:answers.filter(a=>a.value==='skip').length}
}
const ratio=(n:number,d:number)=>d?n+'/'+d:'—'
type Props={row:Row,rows:Row[],i:number,mask:boolean,send:(a:Record<string,unknown>)=>void}
export default function Intelligence({row,rows,i,mask,send}:Props){
 const t=(a:string,b:string)=>i?b:a
 const [tab,choose]=useState(0),[filter,set]=useState(-1),[selected,select]=useState('')
 const history=historyFor(rows,row)
 if(!history.length||!row.state.consent||row.state.closed)return null
 const focus=history.find(x=>x.id===selected)??row
 const s=focus.state,stats=metrics(focus)
 const sessions=history.filter(x=>x.state.student?.submitted)
 const goals=history.flatMap(x=>(x.state.goals??[]).map(g=>({...g,source:x}))).sort((a,b)=>Number(a.closed)-Number(b.closed)||a.due.localeCompare(b.due))
 const active=goals.filter(g=>!g.closed),measured=active.filter(g=>g.reviews.length)
 const met=measured.filter(g=>g.reviews[g.reviews.length-1].value>=g.target)
 const due=active.filter(g=>g.due<=riyadhDay(new Date().toISOString()))
 const evidence=history.flatMap(x=>(x.state.evidence??[]).map(e=>({...e,source:x}))).sort((a,b)=>b.at.localeCompare(a.at)||a.seconds-b.seconds)
 const labels=[t('التقييمات','Assessments'),t('الأهداف','Goals'),t('الملاحظات','Notes'),t('الأدلة','Evidence')]
 const number=(r:Row)=>'#'+r.id.slice(-6)
 const date=(r:Row)=>riyadhDay(r.createdAt)
 const pairs=sessions.filter(x=>x.createdAt<focus.createdAt).at(-1)
 const older=pairs?metrics(pairs):null
 const common=stats.scored.filter(x=>older?.scored.some(y=>x.j===y.j))
 const commonIds=new Set(common.map(x=>x.j))
 const compare=(x:typeof stats)=>ratio(x.matched.filter(y=>commonIds.has(y.j)).length,common.length)
 const showPrivate=mask?t('المحتوى مخفي في وضع الخصوصية','Content hidden in privacy mode'):''
 return <section className="tci" data-testid="clinical-intelligence" dir={i?'ltr':'rtl'}>
 <header><div><small>{t('طيفا • الملف النمائي','TAYFA • Developmental profile')}</small><h2>{mask?number(row):row.label}</h2></div>
 <span>{t('التقييمات المرسلة','Submitted assessments')} · {sessions.length}</span></header>
 <div className="tcstats">
 {[[t('استجابات الجلسة','Session responses'),ratio(stats.answered,stats.total)],[t('بدعم','Supported'),ratio(stats.supported.length,stats.answered)],[t('أهداف مقاسة بلغت الهدف','Measured goals at target'),ratio(met.length,measured.length)],[t('مراجعات مستحقة','Reviews due'),due.length]].map(([name,val],k)=><div key={k}><small>{name}</small><bdi>{val}</bdi></div>)}
 </div>
 <div className="tcnav">{[Activity,Target,ClipboardList,AudioLines].map((Icon,k)=><button type="button" key={k} data-section={k} aria-pressed={tab===k} onClick={()=>choose(k)}><Icon size={16}/>{labels[k]}</button>)}</div>
 {(tab===0||tab===2)&&<label>{t('الجلسة المعروضة','Viewing session')} <select data-testid="session-choice" value={focus.id} onChange={e=>select(e.target.value)}>{history.slice().reverse().map(r=><option key={r.id} value={r.id}>{date(r)} · {number(r)}</option>)}</select></label>}
 {tab===0&&<div className="tcpair"><div>
 <h3>{t('مطابقة الأهداف الثابتة','Fixed-target matches')}</h3>
 {sessions.length===0&&<p>{t('بانتظار إرسال الأنشطة','Awaiting activity submission')}</p>}
 <div className="tcscroll">{sessions.slice().reverse().map(x=>{
 const m=metrics(x)
 return <button className="tcbar" key={x.id} aria-pressed={focus.id===x.id} onClick={()=>select(x.id)}>
 <bdi>{date(x)}</bdi><span><i style={{width:(m.scored.length?100*m.matched.length/m.scored.length:0)+'%'}}/></span><bdi>{ratio(m.matched.length,m.scored.length)}</bdi></button>
 })}</div>
 <small>{t('تُستبعد التفضيلات والتخطي والمهام بلا هدف ثابت.','Excludes preferences, skips and tasks without a fixed target.')}</small>
 </div><div>
 <h3>{t('المقارنة بأقرب جلسة سابقة','Previous session comparison')}</h3>
 {older&&common.length?<p>{t('المهام المشتركة','Matched tasks')} · <bdi dir="ltr">{compare(older)} → {compare(stats)}</bdi></p>:<p>{t('لا تتوافر مهام مشتركة للمقارنة','No paired tasks available')}</p>}
 <p>{t('تخطّي','Skipped')} · {stats.skipped}</p>
 <p>{t('الأنشطة التي تلقت دعماً','Supported activities')} · {stats.supported.map(x=>domains[x.j][i]).join(' · ')||'—'}</p>
 <small>{t('نتائج وصفية للأنشطة وليست درجة تشخيصية.','Descriptive observations only. No diagnostic score.')}</small>
 </div></div>}
 {tab===1&&<>
 <p>{active.length-measured.length} {t('أهداف نشطة بانتظار أول متابعة','active goals awaiting a first follow-up')}</p>
 {!goals.length&&<p>{t('لا توجد أهداف مسجلة','No recorded goals')}</p>}
 <div className="tcscroll">{goals.map((g,j)=>{
 const values=[g.baseline,...g.reviews.map(x=>x.value)],last=values[values.length-1]
 return <div className="tcitem" key={j}><strong>{mask?domains[g.exercise][i]:g.title}</strong> · <bdi>{number(g.source)}</bdi>
 <div>{g.closed?t('مغلق','Closed'):t('المراجعة','Review')+' '+g.due} · {t('المستهدف','Target')} <bdi>{g.target}/{g.trials}</bdi> · {values.length===1?t('خط البداية فقط','Baseline only'):last>=g.target?t('بلغ الهدف في آخر قياس','At target on last check'):t('دون الهدف في آخر قياس','Below target on last check')}</div>
 <div className="tcplot" dir="ltr">{values.map((v,k)=><div key={k} title={k?riyadhDay(g.reviews[k-1].at):riyadhDay(g.created)}><bdi>{v}/{g.trials}</bdi><meter min="0" max={g.trials} value={v}/></div>)}</div>
 <small>{t('البداية ثم المتابعات بالترتيب','Baseline followed by checks in order')}</small></div>})}</div></>}
 {tab===2&&<div className="tcscroll">
 <h3>{t('ملاحظات الأخصائي المعتمدة','Approved specialist observations')}</h3>
 <p dir="auto">{showPrivate||s.report?.notes||t('لم يعتمد التقرير بعد','Report not finalized')}</p>
 {s.report&&<p dir="auto">{showPrivate||s.report.plan}</p>}
 {(['patient','school'] as const).map(k=>s[k]?.submitted&&<details key={k}><summary>{k==='school'?t('المدرسة','School'):t('الأسرة','Family')}</summary>
 {s[k]?.answers.map((a,j)=><p key={j} dir="auto">{showPrivate||a.value}</p>)}</details>)}
 {s.goals?.map((g,j)=>g.reviews.length>0&&<details key={j}><summary>{domains[g.exercise][i]} · {t('متابعات','Reviews')} ({g.reviews.length})</summary>{g.reviews.map((x,k)=><p key={k}>{riyadhDay(x.at)} · {showPrivate||x.note}</p>)}</details>)}</div>}
 {tab===3&&<>
 <p>{t('ملاحظات يدوية عبر الجلسات. لا توجد تسجيلات مرتبطة.','Manual observations across sessions. No media linked.')}</p>
 <select aria-label={t('مصدر الملاحظة','Observation type')} value={filter} onChange={e=>set(Number(e.target.value))}><option value={-1}>{t('الكل','All')}</option>{modalities.map((m,k)=><option key={k} value={k}>{m[i]}</option>)}</select>
 <div className="tcscroll">{!evidence.some(e=>filter<0||filter===e.mode)&&<p>{t('لا توجد ملاحظات مطابقة','No matching observations')}</p>}
 {evidence.filter(e=>filter<0||filter===e.mode).map((e,j)=><div className="tcitem" key={j}><small>{date(e.source)} · {number(e.source)} · {domains[e.activity][i]} · {modalities[e.mode][i]} · {e.seconds} {t('ث','s')}</small><p dir="auto">{showPrivate||e.note}</p></div>)}</div>
 {row.state.student?.submitted&&!mask&&<details key={row.state.evidence?.length??0}><summary>{t('إضافة ملاحظة خاصة للجلسة','Add private observation to session')} <bdi>{number(row)}</bdi></summary>
 <form data-testid="evidence-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);send({op:'evidence',activity:Number(f.get('activity')),mode:Number(f.get('mode')),seconds:Number(f.get('seconds')),note:f.get('note')})}}>
 <label>{t('النشاط','Activity')}<select name="activity">{domains.map((d,k)=><option key={k} value={k}>{d[i]}</option>)}</select></label>
 <label>{t('النوع','Type')}<select name="mode">{modalities.map((m,k)=><option key={k} value={k}>{m[i]}</option>)}</select></label>
 <label>{t('الثواني من بداية الجلسة','Seconds from session start')}<input required type="number" name="seconds" min={0} max={86400}/></label>
 <label>{t('الملاحظة','Observation')}<input required maxLength={400} name="note"/></label>
 <button type="submit">{t('حفظ خاص','Save privately')}</button></form></details>}
 </>}
 </section>
}