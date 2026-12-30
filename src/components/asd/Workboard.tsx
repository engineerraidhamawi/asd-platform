'use client'
import {useState} from 'react'
import {AlarmClock,CalendarDays,ClipboardCheck,ChartNoAxesCombined,Search,ChevronRight,ChevronLeft} from 'lucide-react'
import {ready,riyadhDay,domains,type Row,type Goal} from '@/lib/remote'
import './workboard.css'

function Trend({goal:g,ar}:{goal:Goal,ar:boolean}){
 const series=[g.baseline,...g.reviews.map(x=>x.value)]
 const y=(n:number)=>45-39*n/g.trials
 const last=series[series.length-1]
 const diff=last-g.baseline
 return <div className="twtrend" dir="ltr">
 <svg viewBox="0 0 124 50" role="img" aria-label={(ar?'النجاحات بالترتيب ':'Successes in order ')+series.join(', ')}>
 <path d={'M4 '+y(g.target)+'H120'} fill="none" stroke="#ad762a" strokeDasharray="4 3" strokeWidth="1.5"/>
 <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={series.map((n,k)=>(4+116*k/Math.max(1,series.length-1))+','+y(n)).join(' ')}/>
 <circle cx={series.length===1?4:120} cy={y(last)} r="3.6" fill="currentColor"/></svg>
 <span><b>{last}/{g.trials}</b><small>{series.length===1?(ar?'البداية':'Baseline'):(diff>0?'+':'')+diff+' Δ'}</small></span></div>
}

export default function Workboard({rows,ar,mask,active,pick}:{rows:Row[],ar:boolean,mask:boolean,active:string,pick:(id:string)=>void}){
 const t=(a:string,b:string)=>ar?a:b
 const [filter,set]=useState('all'),[query,search]=useState(''),[page,move]=useState(0)
 const today=riyadhDay(new Date().toISOString())
 const items=rows.filter(r=>!r.state.closed).map(row=>{
  const s=row.state
  const goals=s.consent&&s.report?(s.goals??[]).filter(g=>!g.closed).sort((a,b)=>a.due.localeCompare(b.due)):[]
  const due=goals[0]?.due
  const review=!s.report&&ready(s)
  const rank=due&&due<today?0:due===today?1:review?2:due?3:!s.report?4:5
  return {row,goals,due,review,rank,label:mask?'#'+row.id.slice(-6):row.label}
 }).sort((a,b)=>a.rank-b.rank||(a.due??a.row.createdAt).localeCompare(b.due??b.row.createdAt))
 const all=items.flatMap(c=>c.goals)
 const measured=all.filter(g=>g.reviews.length)
 const met=measured.filter(g=>g.reviews[g.reviews.length-1].value>=g.target)
 const menu=[
  {id:'late',label:t('متأخرة','Overdue'),icon:AlarmClock,match:(x:typeof items[number])=>x.rank===0},
  {id:'today',label:t('مراجعة اليوم','Due today'),icon:CalendarDays,match:(x:typeof items[number])=>x.goals.some(g=>g.due===today)},
  {id:'review',label:t('جاهزة للمراجعة','Ready to review'),icon:ClipboardCheck,match:(x:typeof items[number])=>x.review},
  {id:'plan',label:t('بأهداف نشطة','Active plans'),icon:ChartNoAxesCombined,match:(x:typeof items[number])=>x.goals.length>0}]
 const match=menu.find(x=>x.id===filter)?.match
 const filtered=items.filter(c=>(!match||match(c))&&(c.label+' '+c.row.id.slice(-6)).toLowerCase().includes(query.trim().toLowerCase()))
 const pages=Math.max(1,Math.ceil(filtered.length/5)),p=Math.min(page,pages-1)
 const Arrow=ar?ChevronLeft:ChevronRight
 const current=items.find(c=>c.row.id===active)
 return <section className="twboard" dir={ar?'rtl':'ltr'} data-testid="workboard">
 <div className="twtop"><strong>{t('متابعة التقييمات عن بُعد','Remote assessment queue')}</strong>
 <small>{t('توقيت الرياض','Riyadh')} · <bdi>{today}</bdi></small></div>
 <div className="twmetrics">{menu.map(({id,icon:Icon,label,match})=><button type="button" key={id} data-filter={id} aria-pressed={filter===id} onClick={()=>{set(filter===id?'all':id);move(0)}}>
 <Icon size={18}/><span>{label}</span><b>{items.filter(match).length}</b></button>)}</div>
 <div className="twbody"><div>
 <div className="twtools"><button onClick={()=>{set('all');search('');move(0)}}>{t('الكل','All')} ({items.length})</button>
 <label><Search size={15}/><input aria-label={t('بحث','Search')} placeholder={mask?t('رقم الملف','Record ID'):t('الاسم أو رقم الملف','Name or record ID')} value={query} onChange={e=>{search(e.target.value);move(0)}}/></label></div>
 {filtered.slice(p*5,p*5+5).map(({row,rank,due,goals,label})=><button className="twcase" key={row.id} aria-pressed={active===row.id} onClick={()=>pick(row.id===active?'':row.id)}>
 <span><strong>{label}</strong><small>{!mask&&<bdi>#{row.id.slice(-6)} · </bdi>}{goals.length?domains[goals[0].exercise][ar?0:1]:row.createdAt.slice(0,10)}</small></span>
 <span data-rank={rank}>{[t('متأخرة','Overdue'),t('اليوم','Today'),row.state.draft?t('مسودة','Draft'):t('للمراجعة','Review'),t('متابعة','Follow-up'),row.state.consent?t('قيد التنفيذ','In progress'):t('بانتظار الموافقة','Awaiting consent'),t('تمت المراجعة','Reviewed')][rank]}{due&&<small><bdi>{due}</bdi></small>}</span><Arrow size={16}/></button>)}
 {!filtered.length&&<p>{t('لا توجد ملفات مطابقة','No matching records')}</p>}
 {pages>1&&<div className="twtools"><button disabled={!p} onClick={()=>move(p-1)}>{t('السابق','Previous')}</button><bdi>{p+1}/{pages}</bdi><button disabled={p>=pages-1} onClick={()=>move(p+1)}>{t('التالي','Next')}</button></div>}</div>
 <aside><b>{t('نتائج آخر متابعة','Latest goal observations')}</b>
 <div className="twresult"><strong>{measured.length?met.length+'/'+measured.length:'—'}</strong> {t('أهداف بلغت المستهدف من الأهداف المقاسة','measured goals at target')}</div>
 <small>{all.length-measured.length} {t('بانتظار أول متابعة','awaiting first review')}</small>
 <hr/><strong>{current?.label??t('أقرب المواعيد','Next reviews')}</strong>
 <div className="twplots">{(current?[current]:items).flatMap(c=>c.goals.map((goal,k)=>({goal,c,k}))).sort((a,b)=>a.goal.due.localeCompare(b.goal.due)).map(({goal,c,k})=><button key={c.row.id+k} onClick={()=>pick(c.row.id)}><span>{!current&&<b>{c.label} · </b>}{domains[goal.exercise][ar?0:1]}<small>{t('الهدف','Target')} {goal.target}/{goal.trials} · <bdi>{goal.due}</bdi></small></span><Trend goal={goal} ar={ar}/></button>)}</div>
 {!(current?current.goals:all).length?<small>{t('لا توجد أهداف نشطة','No active goals')}</small>:<small>{t('الخط المتقطع هو الهدف. التغيّر عن البداية بعدد النجاحات.','Dashed line is target. Δ counts successes from baseline.')}</small>}</aside></div>
 {current&&<div className="twtop"><strong>{current.label} · {t('الملف مفتوح أدناه','Record open below')}</strong><button onClick={()=>pick('')}>{t('إغلاق','Close')}</button></div>}
 </section>
}