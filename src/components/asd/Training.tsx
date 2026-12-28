'use client'
import {useEffect,useState} from 'react'
import {useAppStore} from '@/store/useAppStore'
import {useLanguage} from '@/hooks/useLanguage'
import {GraduationCap} from 'lucide-react'

type Task={id:string,lesson:number,attempts:number,score:number|null,feedback:string,passedAt:string|null,learner:{name:string},tutor:{name:string}}
type Person={name:string,email:string,id:string,role:string}
export function Training(){
  const {user}=useAppStore()
  const {lang,dir}=useLanguage()
  const t=(a:string,e:string)=>lang==='ar'?a:e
  const student=user?.role==='student'
  const [data,set]=useState<{tasks:Task[],people:Person[]}>({tasks:[],people:[]})
  const [busy,wait]=useState(true),[message,say]=useState('')
  const lessons=[
    [t('التوثيق الموضوعي','Objective documentation'),t('خلال عشر دقائق من اللعب أشار سامي إلى الكرة مرتين.','During ten minutes of play, Sami pointed at a ball twice.'),
      [t('ماذا تسجل؟','What would you record?'),t('يحب الكرة دائماً','He always likes balls'),t('أشار مرتين خلال عشر دقائق','Two pointing gestures in ten minutes')],
      [t('ماذا عن الكلام؟','What about speech?'),t('لا توجد معلومات','No information provided'),t('لا يتكلم','He does not speak')]],
    [t('مصادر المعلومات','Evidence sources'),t('ذكر والد نور أنها طلبت الماء في المنزل. لم يرَ المشرف ذلك.','Noor’s father says she requested water at home. The supervisor did not see it.'),
      [t('ما المصدر؟','What is the source?'),t('إفادة الأسرة','Family report'),t('الملاحظة المباشرة','Direct observation')],
      [t('كيف طلبت الماء؟','How did she ask?'),t('بالكلام','Spoken words'),t('لم يُذكر','Unspecified')]],
    [t('مقارنة الزيارات','Comparing visits'),t('أكملت ليان مهمتين من أربع ثم ثلاثاً من ست.','Layan completed two of four tasks on one visit and three of six on the next.'),
      [t('النسبة في الزيارة الثانية؟','Second visit completion rate?'),'75%','50%'],
      [t('كيف تغيرت النسبة؟','How did the rate change?'),t('ارتفعت','Increased'),t('بقيت ثابتة','Unchanged')]]
  ] as const
  async function refresh(){
    const r=await fetch('/api/training',{cache:'no-store'})
    if(!r.ok)throw Error()
    set(await r.json())
  }
  const error=t('تعذر إتمام الطلب. أعد المحاولة.','Request failed. Please retry.')
  useEffect(()=>{refresh().catch(()=>say(error)).finally(()=>wait(false))},[])
  async function save(body:object){
    wait(true);say('')
    try{
      const r=await fetch('/api/training',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      if(r.status===409){say(t('تحقق من التكليف الحالي','Check existing assignment'));return}
      if(!r.ok)throw Error()
      await refresh()
      say(t('تم الحفظ','Saved'))
    }catch{say(error)}finally{wait(false)}
  }
  const {tasks,people}=data
  const passed=tasks.filter(x=>x.passedAt).length
  const button="bg-teal-700 text-white rounded-lg px-4 py-2 disabled:opacity-50"
  const card="rounded-xl border border-slate-200 bg-white text-slate-900 p-4 space-y-3"
  return <div dir={dir} className="academy mx-auto max-w-5xl space-y-3 text-sm">
    <header className="bg-slate-900 text-white rounded-xl p-4 flex gap-3 items-center">
      <GraduationCap className="text-teal-300 shrink-0"/>
      <div className="flex-1"><h1 className="text-lg font-bold">{t('أكاديمية التدريب','Training academy')}</h1>
      <p className="text-slate-200">{t('حالات افتراضية فقط. لا تدخل بيانات حقيقية.','Fictional cases only. Keep real patient information out of training.')}</p></div>
      <button disabled={busy} onClick={()=>{say('');refresh().catch(()=>say(error))}}>{t('تحديث','Refresh')}</button>
    </header>
    <a className="block rounded-xl border border-teal-200 p-3 font-semibold text-teal-800 bg-teal-50" href="/school-demo" target="_blank" rel="noopener noreferrer">{t('تجربة المدرسة والأسرة · حالة افتراضية','School & family tour · Fictional case')} ↗</a>
    <p role="status">{busy?'…':message}</p>
    {user?.role==='admin'&&<form className={card} onSubmit={e=>{e.preventDefault();save(Object.fromEntries(new FormData(e.currentTarget)))}}>
      <h2 className="font-bold">{t('تكليف الطالب بثلاث حالات','Assign three cases')}</h2>
      {['student','doctor'].map(role=><label className="block" key={role}>{role==='student'?t('الطالب','Student'):t('المشرف','Supervisor')}
        <select className="block w-full border rounded-lg p-2" required name={role==='student'?'learnerId':'tutorId'} defaultValue=""><option value="" disabled>—</option>
        {people.filter(p=>p.role===role).map(p=><option key={p.id} value={p.id}>{p.name} · {p.email}</option>)}</select></label>)}
      <button disabled={busy} className={button}>{t('تكليف','Assign')}</button></form>}
    {student&&<div className={card}>{t('الحالات المجتازة','Cases passed')} · {passed} / 3
      <progress className="block w-full accent-teal-600" max={3} value={passed}/>
      {passed===3&&<section className="award text-center border-2 border-teal-600 p-6 space-y-3">
        <h2 className="text-xl font-bold"><img className="mx-auto mb-3" src="/tayfa-logo.svg" width="126" alt="طيفا TAYFA"/>{t('شهادة إتمام التدريب','Certificate of completion')}</h2>
        <strong>{user?.name}</strong><p>{t('أتم ثلاث حالات تدريبية افتراضية. هذه الشهادة ليست اعتماداً مهنياً.','Completed three simulated cases. This certificate carries no professional accreditation.')}</p>
        <time>{tasks.map(v=>v.passedAt||'').sort().pop()?.slice(0,10)}</time>
        <button className={button+' block mx-auto print:hidden'} onClick={()=>window.print()}>{t('طباعة الشهادة','Print certificate')}</button>
        <style>{'@media print{body:has(.award) *{visibility:hidden}.award,.award *{visibility:visible!important}.award{position:fixed;inset:10%;height:fit-content;background:white}}'}</style>
      </section>}</div>}
    {!busy&&!tasks.length&&<p>{t('لا توجد تكليفات حالياً','No assignments yet')}</p>}
    <div className="grid gap-3 lg:grid-cols-3">{tasks.map(item=>{
      const [title,story,q1,q2]=lessons[item.lesson]
      return <article key={item.id} className={card}>
        <small>{student?item.tutor.name:item.learner.name+' · '+item.tutor.name}</small>
        <h2 className="font-bold text-teal-800">{item.lesson+1} · {title}</h2><p>{story}</p>
        <p className="bg-slate-100 rounded-lg p-2">{t('المحاولات','Attempts')} {item.attempts} · {item.score===null?'—':item.score+'%'} {item.passedAt?'✓':''}</p>
        {student&&!item.passedAt&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);save({id:item.id,answers:[Number(d.get('0')),Number(d.get('1'))]})}}>
          {[q1,q2].map(([q,a,b],i)=><fieldset key={q}><legend className="font-semibold">{q}</legend>
          {[a,b].map((v,j)=><label key={j} className="block py-1"><input type="radio" required name={String(i)} value={j}/> {v}</label>)}</fieldset>)}
          <button disabled={busy} className={button}>{item.attempts?t('إعادة المحاولة','Retry'):t('تسليم','Submit')}</button></form>}
        {item.feedback&&<blockquote className="rounded-lg bg-teal-50 p-2 break-words">{item.feedback}</blockquote>}
        {user?.role==='doctor'&&<form onSubmit={e=>{e.preventDefault();save({id:item.id,feedback:new FormData(e.currentTarget).get('feedback')})}}>
          <textarea required maxLength={800} className="border rounded p-2 w-full" name="feedback" defaultValue={item.feedback} aria-label={t('ملاحظات المشرف','Supervisor feedback')}/>
          <button disabled={busy} className={button}>{t('مشاركة الملاحظات','Share feedback')}</button></form>}
      </article>
    })}</div></div>
}