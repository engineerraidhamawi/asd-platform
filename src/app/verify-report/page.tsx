'use client'
import {useEffect,useState} from 'react'
import {Sheet} from '@/components/asd/Reports'
import type {Edition} from '@/lib/remote'
export default function Verify(){
 const [result,set]=useState<{edition:Edition,reference:string}>(),[status,say]=useState(0),[i,lang]=useState(0)
 const t=(a:string,b:string)=>i?b:a
 useEffect(()=>{
  let active=true
  async function check(){
   const code=location.hash.slice(1)
   if(!code){say(403);return}
   try{
    const r=await fetch('/api/remote',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({op:'verify',code})})
    const data=r.ok?await r.json():null
    if(active){set(data);say(r.status)}
   }catch{if(active)say(503)}
  }
  const reload=()=>location.reload()
  const clear=()=>{active=false;set(undefined)}
  const restore=(event:PageTransitionEvent)=>{if(event.persisted)reload()}
  window.addEventListener('hashchange',reload);window.addEventListener('pagehide',clear);window.addEventListener('pageshow',restore)
  check()
  return ()=>{active=false;window.removeEventListener('hashchange',reload);window.removeEventListener('pagehide',clear);window.removeEventListener('pageshow',restore)}
 },[])
 return <main className="p-5 mx-auto max-w-3xl" dir={i?'ltr':'rtl'}>
 <button className="underline" onClick={()=>lang(1-i)}>{i?'العربية':'English'}</button>
 <h1 className="font-bold text-xl my-4">{t('التحقق من التقرير','Report verification')}</h1>
 {result?<><p>{t('الإصدار الحالي وقت التحقق','Current edition at time of verification')}</p><Sheet e={result.edition} reference={result.reference} i={i}/></>:status===401?<><a href="/" target="_blank" rel="noopener" className="underline">{t('سجل الدخول في نافذة أخرى ثم أعد التحقق','Sign in in another tab, then retry')}</a></>:<p>{!status?t('جارٍ التحقق','Checking…'):status===503?t('خدمة التحقق غير متاحة','Verification unavailable'):t('الإصدار غير متاح لهذا الحساب','Edition unavailable for this account')}</p>}
 <button className="my-4 underline" onClick={()=>location.reload()}>{t('إعادة التحقق','Verify again')}</button></main>
}