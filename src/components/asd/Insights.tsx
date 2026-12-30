import Assistant from './Assistant'
import {useState} from 'react'
import {domains,options,type Answer} from '@/lib/remote'
import './insights.css'

// Only fixed-target activities. Shared attention depends on a live cue.
const targets=['🍎','📘','🙂','■','💧','⭐','🚗','🔵',null,'💧',null,null]
function metrics(data:Answer[]){
 const rows=data.map((a,j)=>({...a,j})).filter(a=>a.value!=='skip'&&options[a.j]?.includes(a.value))
 const scored=rows.filter(a=>targets[a.j])
 const matched=scored.filter(a=>a.value===targets[a.j]).length
 const times=rows.flatMap(a=>typeof a.seconds==='number'&&a.seconds>=0?[a.seconds]:[]).sort((a,b)=>a-b)
 const mid=Math.floor(times.length/2)
 const median=times.length?(times[mid]+times[Math.floor((times.length-1)/2)])/2:null
 const supported=rows.filter(a=>a.help==='hint'||a.help==='assisted')
 return {rows,scored,matched,median,supported,skip:data.filter(a=>a.value==='skip').length}
}
export default function Insights({answers,prior,i,insert,sample}:{answers:Answer[],prior?:Answer[],i:number,insert?: (notes:string,plan:string)=>void,sample:boolean}){
 const t=(a:string,b:string)=>i?b:a
 const [focus,pick]=useState(false)
 const m=metrics(answers),s=t(' ث',' s')
 const paired=m.rows.filter(a=>prior&&options[a.j].includes(prior[a.j]?.value)&&typeof prior[a.j]?.seconds==='number'&&typeof a.seconds==='number')
 const now=metrics(paired.length?answers.map((a,j)=>paired.some(b=>b.j===j)?a:{value:'skip'}):[])
 const before=metrics(prior?.map((a,j)=>paired.some(b=>b.j===j)?a:{value:'skip'})||[])
 const max=Math.max(1,...m.rows.map(a=>a.seconds||0),...paired.map(a=>prior?.[a.j]?.seconds||0))
 const ratio=m.matched+'/'+m.scored.length
 const summary=t('عدد الأنشطة المجاب عنها '+m.rows.length+' من '+answers.length+'، والمتخطاة '+m.skip+'.','Answered '+m.rows.length+' of '+answers.length+' activities. Skipped '+m.skip+'.')+
 (m.scored.length?t(' تطابقت الاستجابة مع الهدف في '+m.matched+' من '+m.scored.length+' أنشطة محددة الهدف.',' Responses matched '+m.matched+' of '+m.scored.length+' fixed targets.'):'')+
 (m.median===null?'':t(' وسيط زمن النشاط '+m.median+' ثانية.',' Median activity time was '+m.median+' seconds.'))+
 t(' عدد الأنشطة التي سُجل فيها دعم '+m.supported.length+'.',' Support was recorded in '+m.supported.length+' answered activities.')
 const plan=m.supported.length?t('راجع نوع المساعدة مع المشرف عند تكرار نشاط ','Review support with the supervisor when repeating ')+domains[m.supported[0].j][i]+'.':t('ناقش مع الأسرة ظروف الجلسة وحدّد هدف المتابعة.','Discuss session conditions with the family and agree on a follow-up goal.')
 const flagged=(a:Answer,j:number)=>a.value==='skip'||['hint','assisted'].includes(a.help||'')||(a.attempts||0)>1||!!targets[j]&&a.value!==targets[j]
 return <section className="tyins" data-testid="insights">
 <div className="inshead"><b>{t('طيفا · تحليل الأنشطة','Tayfa · Activity insights')}</b><small>{t('وصفي · بلا تشخيص','Descriptive · No diagnosis')}</small></div>
 <div className="insstats">{[[t('أجاب','Answered'),m.rows.length+'/'+answers.length],[t('مطابقة الهدف','Target matches'),m.scored.length?ratio:'—'],[t('وسيط الوقت','Median time'),m.median===null?'—':m.median+s],[t('مع دعم','Supported'),m.supported.length]].map(([label,v])=><div key={label}><small>{label}</small><bdi>{v}</bdi></div>)}</div>
 <small>{t('تُحتسب المطابقة للأنشطة ذات الهدف الثابت فقط. الوقت يشمل قراءة التعليمات ولا يدل وحده على التقدم.','Matches cover answered fixed targets only. Time includes instructions and alone cannot establish progress.')}</small>
 {paired.length>0?<p className="instrend">{sample?t('مقارنة افتراضية','Simulated comparison'):t('مقارنة الجلستين','Session comparison')} · {paired.length} {t('نشاطاً مشتركاً','paired activities')} · {t('الوسيط السابق','Previous median')} {before.median}{s} · {t('الحالي','Current')} {now.median}{s}</p>:<small>{t('لا توجد جلسة سابقة قابلة للمقارنة','No comparable earlier session')}</small>}
 <details><summary>{t('تفاصيل الأنشطة والوقت','Activity evidence and timing')}</summary>
 <button type="button" className="tyquiet" aria-pressed={focus} onClick={()=>pick(!focus)}>{focus?t('عرض الكل','Show all'):t('للمراجعة فقط','Review only')}</button>
 <small>{t('الأخضر للجلسة الحالية والرمادي للسابقة. تشمل المراجعة التخطي والمساعدة وتكرار الاختيار وعدم المطابقة.','Teal shows current time, grey previous. Review includes skips, help, repeat selections and mismatches.')}</small>
 {answers.map((a,j)=>focus&&!flagged(a,j)?null:<div className="insrow" key={j}><span>{domains[j]?.[i]} · {a.value==='skip'?t('تخطٍّ','Skipped'):a.value}</span>
 <div>{a.value!=='skip'&&typeof a.seconds==='number'&&<div><i style={{width:100*a.seconds/max+'%'}}/>{a.seconds}{s}</div>}
 {paired.some(x=>x.j===j)&&<div><i style={{background:'#96a9b9',width:100*(prior?.[j].seconds||0)/max+'%'}}/>{prior?.[j].seconds}{s}</div>}</div>
 <small>{a.attempts??'—'} {t('اختيار','selections')} · {a.help==='hint'?t('تلميح','Hint'):a.help==='assisted'?t('مساعدة','Assisted'):a.help==='none'?t('مستقل','Unaided'):'—'}</small></div>)}
 {!answers.some(flagged)&&focus&&<p>{t('لا توجد عناصر للمراجعة','No flagged activities')}</p>}</details>
 {sample&&prior&&insert&&<Assistant key={i} answers={answers} prior={prior} targets={targets} i={i} insert={insert}/>}
 {insert&&<><details><summary>{t('مسودة آلية للمراجعة','Rule-based draft for review')}</summary><p>{summary}</p><p>{plan}</p>
 <button type="button" data-testid="draft" onClick={()=>insert(summary,plan)}>{t('تعبئة الحقول الفارغة','Fill empty fields')}</button></details></>}
 </section>
}