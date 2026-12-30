'use client'
import {useState} from 'react'
import {createPortal} from 'react-dom'
import {QRCodeSVG} from 'qrcode.react'
import {domains,type Edition,type Row} from '@/lib/remote'
import './reports.css'

export function Sheet({e,i,reference,sample=false,label}:{e:Edition,i:number,reference:string,sample?:boolean,label?:string}){
 const t=(a:string,b:string)=>i?b:a
 const family=e.kind==='family'
 return <article className="tay-sheet" dir={i?'ltr':'rtl'} lang={i?'en':'ar'} data-testid="report-sheet">
 <header><img src="/tayfa-logo.svg" alt="TAYFA" width="102"/><div><b>{sample?t('مثال تدريبي • غير رسمي','DEMO • FICTIONAL'):t('خاص وسري','PRIVATE • CONFIDENTIAL')}</b><div>{t('الإصدار','Version')} {e.version} · <bdi>{new Date(e.at).toLocaleDateString(i?'en-GB':'ar-SA-u-ca-gregory',{timeZone:'Asia/Riyadh'})}</bdi></div></div></header>
 <h1>{family?t('تقرير المتابعة للأسرة','Family progress report'):t('تقرير الأخصائي النمائي','Specialist developmental report')}</h1>
 <p>{label} · {t('مرجع التقييم','Assessment reference')} <bdi>#{reference}</bdi></p>
 <h2>{family?t('رسالة الأخصائي للأسرة','Specialist summary for the family'):t('ملاحظات الأخصائي المعتمدة','Approved specialist observations')}</h2>
 <p dir="auto">{e.body}</p>
 {!family&&e.plan&&<><h2>{t('خطة الدعم','Support plan')}</h2><p dir="auto">{e.plan}</p></>}
 {!!e.activities.length&&<><h2>{t('أنشطة منزلية','Home activities')}</h2><p>{e.activities.map(k=>domains[k][i]).join(' · ')}</p></>}
 {!!e.goals.length&&<h2>{t('أهداف التدخل والمتابعة','Intervention and follow-up goals')}</h2>}
 {e.goals.map((g,j)=>{
 const data=family||g.baseline===undefined?[]:[g.baseline,...(g.values??[])]
 const y=(n:number)=>70-60*n/g.trials
 return <section key={j}><strong dir="auto">{g.title}</strong>
 <p>{domains[g.exercise][i]} · {g.weekly} {t('مرات أسبوعياً','times weekly')} · {t('الهدف','Target')} <bdi>{g.target}/{g.trials}</bdi> · {g.closed?t('مغلق','Closed'):<>{t('المراجعة','Review')} <bdi>{g.due}</bdi></>}</p>
 {!!data.length&&<><svg viewBox="0 0 360 80" role="img" aria-label={t('مسار النجاحات','Successes over time')}>
 <path d="M8 70H352" stroke="#bfd3d6"/><path d={'M8 '+y(g.target)+'H352'} stroke="#a56a11" strokeDasharray="5 3" strokeWidth="2"/>
 <polyline fill="none" stroke="#06796c" strokeWidth="2.6" points={data.map((n,k)=>(8+344*k/Math.max(1,data.length-1))+','+y(n)).join(' ')}/>
 {data.map((n,k)=><circle key={k} cx={8+344*k/Math.max(1,data.length-1)} cy={y(n)} r="3" fill="#06796c"/>)}</svg>
 <small>{t('من البداية إلى آخر قياس · الخط المتقطع للهدف','Baseline through latest check · dashed line is target')} <bdi dir="ltr">{data.join(' → ')}</bdi> / {g.trials}</small></>}
 </section>})}
 <footer>{!sample&&<QRCodeSVG value={window.location.origin+'/verify-report#'+e.id} size={92} level="M" marginSize={4}/>}
 <div><b>{sample?t('للتجربة فقط','For demonstration only'):t('تحقق بعد تسجيل الدخول','Sign in to verify')}</b>
 <p>{sample?t('لا توجد بيانات حقيقية.','No real student data.'):t('قارن هذه النسخة بالسجل المعتمد في طيفا.','Compare this copy with the current Tayfa record.')}</p>
 <small>{t('ملخص للمتابعة ولا يمثل تشخيصاً مستقلاً.','For follow-up. This summary does not establish a diagnosis.')}</small></div></footer>
 </article>
}

export default function Reports({row,i,family=false,sample=false,send}:{row:Row,i:number,family?:boolean,sample?:boolean,send?:(a:Record<string,unknown>)=>void}){
 const t=(a:string,b:string)=>i?b:a
 const [id,show]=useState(''),[language,lang]=useState(i)
 const all=row.state.editions??[]
 const current=all.filter(x=>x.kind==='clinical').at(-1)
 const list=all.filter(e=>!family||e.kind==='family'&&e.id===row.state.familyEdition)
 const e=list.find(x=>x.id===id)
 const open=(code:string)=>{lang(i);show(code)}
 const live=(x:Edition)=>x.kind==='clinical'?x.id===current?.id:x.id===row.state.familyEdition
 return <div data-testid="reports">
 {family?list.map(x=><button key={x.id} onClick={()=>open(x.id)}>{t('معاينة تقرير الأسرة','Preview family report')}</button>):<>
 {current&&<button onClick={()=>open(current.id)}>{t('طباعة التقرير','Print report')} · PDF</button>}
 {send&&<button className="tyquiet" onClick={()=>{if(confirm(t('اعتماد نسخة تشمل أحدث قياسات الأهداف؟','Approve a version with current goal measurements?')))send({op:'issueClinical',confirmed:true})}}>{t('اعتماد نسخة متابعة','Approve progress edition')}</button>}
 <details><summary>{t('سجل الإصدارات','Version history')} ({list.length})</summary>
 {list.slice().reverse().map(x=><button className="tyquiet" key={x.id} onClick={()=>open(x.id)}>{x.kind==='clinical'?t('الأخصائي','Specialist'):t('الأسرة','Family')} · {x.version} · {x.at.slice(0,10)} · {live(x)?t('حالي','Current'):t('مؤرشف','Archived')}</button>)}</details></>}
 {e&&createPortal(<div role="dialog" aria-modal="true" aria-label={t('معاينة التقرير','Report preview')} className="tay-overlay" onKeyDown={ev=>{if(ev.key==='Escape')show('')}}>
 <nav><button autoFocus onClick={()=>show('')}>{t('إغلاق','Close')}</button><button onClick={()=>lang(1-language)}>{language?'العربية':'English'}</button>
 {live(e)?<button onClick={()=>window.print()}>{t('طباعة أو حفظ PDF','Print or save PDF')}</button>:<b>{t('نسخة مؤرشفة','Archived copy')}</b>}</nav>
 <Sheet e={e} i={language} reference={row.id.slice(-6)} label={row.label} sample={sample}/></div>,document.body)}
 </div>
}