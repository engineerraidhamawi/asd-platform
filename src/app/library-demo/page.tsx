'use client'
import {useState,useEffect} from 'react'
import {bands,groups,protocols,revision} from '@/lib/observation-library'
import {BookOpen,ChevronLeft,ChevronRight,Download,EyeOff,RotateCcw} from 'lucide-react'
import './library.css'

const ratings=[['دون مساعدة','Unaided'],['بعد تلميح','After cue'],['بمساعدة','Assisted'],['لم يُلاحظ','Not observed']]
const quality=[['وضوح التعليمات','Instruction clarity'],['ملاءمة العمر والسياق','Age and context fit'],['تكافؤ اللغتين','Language equivalence'],['إتاحة المشاركة','Accessibility']]
const choices=[['لم يُراجع','Unreviewed'],['مناسب للتجربة','Suitable for pilot'],['يحتاج إلى تعديل','Revise']]
const cases=[
 ['استجاب الطالب بعد قراءة السؤال مرة واحدة دون مساعدة أخرى.','The student responded after one reading without further support.'],
 ['أعاد المشرف التعليمات وأشار إلى الصور ثم استجاب الطالب.','The supervisor repeated the instructions and pointed to the pictures before the student responded.'],
 ['عرض المشرف الخطوات واحدة تلو الأخرى ونفّذ الطالب كل خطوة معه.','The supervisor demonstrated each step and the student followed along.'],
 ['طلب الطالب التوقف قبل المحاولة وانتهى النشاط.','The student asked to stop before trying. The activity ended.']
]
type Entry={checks:number[],a:number,b:number}
const blank=():Entry=>({checks:[0,0,0,0],a:-1,b:-1})
export default function Library(){
 const [i,lang]=useState(0),[band,age]=useState(0),[group,domain]=useState(0)
 const [entries,save]=useState(()=>protocols.map(blank)),[hidden,hide]=useState(false),[stage,present]=useState(false),[path,trace]=useState<string[]>([])
 const [storage,local]=useState(true),[loaded,load]=useState(false)
 const t=(ar:string,en:string)=>i?en:ar
 const id=group*3+band,task=protocols[id],entry=entries[id],Arrow=i?ChevronRight:ChevronLeft
 const paired=entries.filter(x=>x.a>=0&&x.b>=0),matched=paired.filter(x=>x.a===x.b)
 const completed=entries.filter(x=>!x.checks.includes(0)),revise=entries.filter(x=>x.checks.includes(2))
 const update=(patch:Partial<Entry>)=>save(old=>old.map((x,k)=>k===id?{...x,...patch}:x))
 const reset=()=>{hide(false);trace([]);present(false)}
 useEffect(()=>{
  try{
   const saved=JSON.parse(sessionStorage.getItem(revision)||'null')
   if(Array.isArray(saved)&&saved.length===protocols.length&&saved.every(e=>[e.a,e.b].every(v=>[-1,0,1,2,3].includes(v))&&Array.isArray(e.checks)&&e.checks.length===4&&e.checks.every((v:number)=>[0,1,2].includes(v))))save(saved)
  }catch{local(false)}
  load(true)
 },[])
 useEffect(()=>{if(loaded)try{sessionStorage.setItem(revision,JSON.stringify(entries))}catch{local(false)}},[loaded,entries])
 function download(){
  const result={revision,status:'simulation only - no clinical validation',generated:new Date().toISOString(),items:entries.map((x,k)=>({id:k+1,domain:groups[Math.floor(k/3)][1],band:bands[k%3],activity:protocols[k][2],example:cases[k%4][1],checks:Object.fromEntries(x.checks.map((v,j)=>[quality[j][1],choices[v][1]])),observerA:ratings[x.a]?.[1]??null,observerB:ratings[x.b]?.[1]??null})),paired:paired.length,agreements:matched.length}
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));link.download=revision+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 return <main className="tlib" dir={i?'ltr':'rtl'} lang={i?'en':'ar'}>
 <header><img src="/tayfa-reverse.svg" width="100" alt="Tayfa"/><h1>{t('مكتبة الأنشطة النمائية','Developmental activity library')}</h1>
 <button onClick={()=>lang(1-i)}>{t('English','العربية')}</button></header>
 <div className="libnotice">{t('تجربة تدريبية فقط · الأنشطة غير معتمدة سريرياً ولا تنتج درجة تشخيصية.','Training sandbox · Activities have no clinical validation or diagnostic scores.')}</div>
 {!stage&&<><div className="libtop"><div>{bands.map((b,k)=><button key={b} dir="ltr" data-band={k} aria-pressed={band===k} onClick={()=>{age(k);reset()}}>{b}</button>)}</div>
 <small>{t('فئات مقترحة للتجربة فقط','Suggested pilot age bands only')} · {revision}</small></div></>}
 <div className={stage?'':'libgrid'}>
 {!stage&&<nav>{groups.map((g,k)=><button data-domain={k} key={k} aria-pressed={group===k} onClick={()=>{domain(k);reset()}}><span>{g[i]}</span><Arrow size={16}/></button>)}</nav>}
 <section className="libcard">
 <div className="libtop"><b><BookOpen size={17}/> {task[1+i]}</b><small dir="ltr">{String(id+1).padStart(2,'0')} / {protocols.length}</small></div>
 <div className="libscene" dir="ltr">{hidden?<EyeOff size={48}/>:task[0].split(' ').map((x,k)=><button key={k} onClick={()=>trace(old=>[...old,x].slice(-8))}>{x}</button>)}</div>
 <h2>{task[3+i]}</h2>
 {group===4&&<button className="libprimary" onClick={()=>{hide(!hidden);trace([])}}>{hidden?t('إظهار الصور','Reveal pictures'):t('إخفاء الصور','Hide pictures')}</button>}
 {!!path.length&&<p dir="ltr" aria-live="polite">{path.join(' → ')} <button aria-label={t('مسح','Clear')} onClick={()=>trace([])}><RotateCcw size={15}/></button></p>}
 <button onClick={()=>{hide(false);trace([]);present(!stage)}}>{stage?t('العودة للمشرف','Return to supervisor'):t('عرض النشاط فقط','Present activity')}</button>
 {!stage&&<div className="libguide"><b>{t('إرشادات المشرف','Supervisor guide')}</b><p>{task[5+i]}</p>
 <small>{t('اسمح بالكلام أو الإشارة أو بطاقات التواصل. توقّف عند الطلب. لا تُحفظ النقرات.','Allow speech, signs or communication cards. Stop on request. Taps are not saved.')}</small></div>}
 </section>
 {!stage&&<section className="libcard">
 <b>{t('مراجعة المحتوى','Content review')}</b>
 {quality.map((q,k)=><label key={k}>{q[i]}<select value={entry.checks[k]} onChange={e=>update({checks:entry.checks.map((v,j)=>j===k?Number(e.target.value):v)})}>{choices.map((c,j)=><option key={j} value={j}>{c[i]}</option>)}</select></label>)}
 <div className="libguide"><b>{t('مثال افتراضي للملاحظة','Fictional observation')}</b><p>{cases[id%4][i]}</p></div>
 {(['a','b'] as const).map(k=><label key={k}>{t('الملاحظ','Observer')} {k.toUpperCase()}<select value={entry[k]} onChange={e=>update({[k]:Number(e.target.value)})}><option value={-1}>—</option>{ratings.map((r,j)=><option key={j} value={j}>{r[i]}</option>)}</select></label>)}
 {entry.a>=0&&entry.b>=0&&<b role="status">{entry.a===entry.b?t('تطابق الوصفان','Descriptions match'):t('اختلاف يحتاج إلى مناقشة','Discuss the disagreement')}</b>}
 </section>}</div>
 {!stage&&<><section className="libtop libcard" data-testid="summary">
 <b>{t('اكتملت المراجعة','Reviews complete')} <bdi>{completed.length}/21</bdi></b>
 <span>{t('تحتاج إلى تعديل','Revise')} {revise.length}</span>
 <span>{t('تطابق الأمثلة','Example agreement')} <bdi>{paired.length?matched.length+'/'+paired.length:'—'}</bdi></span>
 <button className="libprimary" onClick={download}><Download size={16}/> {t('تصدير المراجعة','Export review')}</button></section>
 <small>{storage?t('تُحفظ خيارات المراجعة في علامة التبويب الحالية فقط.','Review choices stay in this tab only.'):t('الحفظ غير متاح','Storage unavailable')} {t('التطابق وصفي ولا يُثبت الثبات.','Example agreement does not establish reliability.')}</small>
 <details><summary>{t('متطلبات التحقق السريري','Clinical validation requirements')}</summary>
 <p>{t('مراجعة مستقلة للمحتوى واللغة والإتاحة، ثم موافقات الجهة والأخلاقيات وموافقة الأسرة قبل أي دراسة. تُحدّد مسبقاً العينة ومعايير القبول وطرق قياس الاتفاق والثبات والصدق، وتُراجع النتائج لكل فئة ولغة قبل الاعتماد.','Require independent review of content, language and accessibility. Obtain institutional and ethics approvals and family consent before any study. Prespecify sampling, acceptance criteria, agreement, reliability and validity methods. Review each language and age group before sign-off.')}</p>
 <a href="https://www.nice.org.uk/guidance/cg128">NICE CG128</a> · <a href="https://www.cosmin.nl/">COSMIN</a></details></>}
 </main>
}