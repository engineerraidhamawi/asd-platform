'use client'
import {useEffect,useState} from 'react'
import {type State,change} from '@/lib/remote'
import StudentSession from '@/components/asd/StudentSession'
import '@/components/asd/remote.css'
const key='tayfa-synthetic-practice-v1'
const initial:State={patient:{answers:[]},student:{answers:[]},consent:'demo'}
export default function StudentDemo(){
 const [ar,toggle]=useState(true),[s,set]=useState<State>(),[generation,reset]=useState(0),[temp,warn]=useState(false)
 const t=(a:string,b:string)=>ar?a:b
 useEffect(()=>{try{const raw=sessionStorage.getItem(key);set(raw?JSON.parse(raw):initial)}catch{warn(true);set(initial)}},[])
 function update(next:State){
  set(next)
  try{sessionStorage.setItem(key,JSON.stringify(next))}catch{warn(true)}
 }
 return <main className="min-h-screen bg-slate-50 text-slate-800 p-3" dir={ar?'rtl':'ltr'}><div className="mx-auto max-w-3xl">
 <header className="flex items-center flex-wrap gap-4 bg-slate-900 rounded-xl text-white p-4"><img src="/tayfa-reverse.svg" alt="Tayfa" width="100"/><strong className="grow">{t('رحلة الطالب','Student activities')}</strong>
 <button onClick={()=>toggle(!ar)}>{ar?'English':'العربية'}</button>
 <button onClick={()=>{if(confirm(t('بدء تجربة جديدة؟','Restart demo?'))){update(initial);reset(g=>g+1)}}}>{t('إعادة','Reset')}</button></header>
 <p className="my-3 text-sm">{t('تجربة افتراضية فقط. لا تُرسل أي إجابات إلى الأخصائي.','Fictional practice only. Nothing is sent to a specialist.')} {temp?t('التخزين غير متاح','Storage unavailable'):t('يمكن المتابعة في علامة التبويب نفسها.','Resume in this tab.')}</p>
 {s?.student&&<div className="tyr" style={{padding:8}}>{s.student.submitted?<h2 className="text-center p-8">{t('أحسنت! انتهت التجربة.','Well done! Demo complete.')}</h2>:<StudentSession key={generation} part={s.student} i={ar?0:1} demo send={a=>{const next=change(s,'student',a,new Date().toISOString());if(next)update(next)}}/>}</div>}
 <a className="text-teal-800 underline" href="/remote-demo">{t('التقييم عن بُعد','Remote assessment tour')}</a>
 </div></main>
}