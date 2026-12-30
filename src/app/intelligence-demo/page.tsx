'use client'
import {useState} from 'react'
import Intelligence from '@/components/asd/Intelligence'
import {sampleAnswers} from '@/lib/fictionalSession'
import {change,type Row} from '@/lib/remote'

function cases(i:number):Row[]{
 const t=(a:string,b:string)=>i?b:a
 const dates=['2026-09-03','2026-10-08','2026-11-12','2026-12-17']
 return dates.map((day,j)=>{
  const date=day+'T09:00:00Z'
  const answers=sampleAnswers.map((a,k)=>({...a,help:k<4-j?'hint':'none',value:k<3-j?['🍌','🚗','😐'][k]:a.value}))
  const notes=[t('استخدمت نور بطاقة لطلب الماء بعد تلميح.','Nour used a card to request water after a cue.'),t('اختارت البطاقة عند عرض خيارين.','Selected the card from two options.'),t('طلبت الماء في ثلاث من خمس فرص.','Requested water in three of five opportunities.'),t('طلبت نور الماء بالبطاقة دون تلميح في أربع من خمس فرص.','Nour requested water with a card without a cue in four of five opportunities.')]
  const state:Row['state']={consent:date,student:{answers,submitted:date,supervised:date},patient:{answers:[{value:t('تستخدم البطاقات في المنزل.','Uses cards at home.')}],submitted:date},school:{answers:[{value:t('تشارك في نشاط الرسم.','Joins drawing activities.')}],submitted:date},
   report:{notes:notes[j],date,plan:t('متابعة طلب الاحتياجات في مواقف مختلفة.','Observe requests in different settings.')},
   evidence:[{at:date,mode:j,activity:[4,1,5,11][j],seconds:[12,24,19,36][j],note:[notes[0],t('استجابت بعد تكرار التعليمات.','Responded after instructions were repeated.'),t('اختارت النجمة.','Selected the star.'),t('توقفت ثم أكملت المسار.','Paused and then completed the path.')][j]}]}
  if(j===0)state.goals=[{title:t('طلب الماء دون تلميح','Request water independently'),baseline:1,trials:5,target:4,exercise:4,created:date,weekly:3,due:'2026-12-28',closed:false,shared:false,reviews:dates.slice(1).map((d,k)=>({at:d+'T10:00:00Z',value:k+2,note:notes[k+1],next:d}))}]
  if(j===3)state.goals=[{title:t('اتباع تعليمة من خطوتين','Follow a two-step instruction'),baseline:2,trials:5,target:4,exercise:1,created:date,weekly:2,due:'2027-01-14',closed:false,shared:false,reviews:[]}]
  return {id:'TY-00'+(j+1),profileKey:'demo-01',label:t('نور (٨ سنوات)','Nour (8 years)'),revision:0,createdAt:date,state}
 })
}
export default function Demo(){
 const [i,lang]=useState(0),[mask,hide]=useState(false),[extra,add]=useState<NonNullable<Row['state']['evidence']>>([])
 const t=(a:string,b:string)=>i?b:a
 const rows=cases(i),row=rows[3]
 row.state.evidence=[...row.state.evidence!,...extra]
 return <main dir={i?'ltr':'rtl'} className="min-h-screen bg-slate-50 text-slate-800 p-3 md:p-6">
 <div className="mx-auto max-w-5xl"><div className="flex items-center flex-wrap gap-4">
 <img src="/tayfa-logo.svg" alt="Tayfa" width="96"/><h1 className="grow text-xl font-bold">{t('لوحة التحليل السريري','Clinical intelligence')}</h1>
 <button onClick={()=>hide(!mask)}>{mask?t('إظهار الأسماء','Show names'):t('إخفاء الأسماء','Hide names')}</button>
 <button onClick={()=>lang(1-i)}>{t('English','العربية')}</button></div>
 <p className="text-sm my-2">{t('أربع جلسات افتراضية. لا تدخل بيانات حقيقية. تُمسح الإضافات عند التحديث.','Four fictional sessions. Use sample data only. Refresh clears additions.')}</p>
 <Intelligence i={i} row={row} rows={rows} mask={mask} send={action=>{
 const result=change(row.state,'doctor',action,new Date().toISOString())
 if(result?.evidence)add(result.evidence.slice(1))
 }}/>
 <div className="flex flex-wrap gap-5 text-teal-800 underline"><a href="/specialist-demo">{t('لوحة الأخصائي','Specialist dashboard')}</a><a href="/studio">{t('استوديو المحاكاة','Simulation studio')}</a></div>
 </div></main>
}