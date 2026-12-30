'use client'
import {useState,useEffect} from 'react'
import {useLanguage} from '@/hooks/useLanguage'
import {useAppStore} from '@/store/useAppStore'
type Account={id:string,name:string,email:string,role:string}
const roles:Record<string,string>={doctor:'أخصائي',patient:'ولي أمر',student:'طالب',school:'مدرسة',monitor:'مراقب',admin:'مسؤول'}
export function AdminUsersView(){
 const {lang}=useLanguage(),me=useAppStore(s=>s.user)
 const t=(e:string,a:string)=>lang==='ar'?a:e
 const [rows,set]=useState<Account[]>([]),[q,search]=useState(''),[busy,wait]=useState(false),[msg,say]=useState('')
 async function read(){
 const r=await fetch('/api/users',{cache:'no-store'})
 if(!r.ok)throw Error()
 set(await r.json())
 }
 useEffect(()=>{read().catch(()=>say('error'))},[])
 async function save(body:object,form?:HTMLFormElement){
 wait(true)
 try{
 const r=await fetch(form?'/api/auth/register':'/api/users',{method:form?'POST':'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw Error()
 form?.reset();await read();say('ok')
 }catch{say('error')}finally{wait(false)}
 }
 return <fieldset disabled={busy} className="min-w-0 text-sm space-y-3 [&_input]:border [&_input]:p-2 [&_input]:rounded-lg [&_button]:p-2 [&_button]:rounded-lg">
 <details className="bg-white border rounded-xl p-3"><summary className="cursor-pointer font-bold text-teal-800">+ {t('Create account','إنشاء حساب')}</summary>
 <form className="grid gap-2 mt-3 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();save(Object.fromEntries(new FormData(e.currentTarget)),e.currentTarget)}}>
 <input required name="name" placeholder={t('Full name','الاسم الكامل')}/><input required type="email" name="email" placeholder={t('Email','البريد الإلكتروني')}/>
 <input required type="password" autoComplete="new-password" minLength={12} name="password" placeholder={t('Password (12+ characters)','كلمة المرور (١٢ حرفًا فأكثر)')}/>
 <select required name="role" aria-label={t('Role','الدور')}><option value="">{t('Choose role','اختر الدور')}</option>{Object.keys(roles).map(k=><option key={k} value={k}>{t(k==='doctor'?'Specialist':k,roles[k])}</option>)}</select>
 <button className="bg-teal-800 text-white">{t('Create','إنشاء')}</button></form></details>
 <input className="w-full bg-white" value={q} onChange={e=>search(e.target.value)} placeholder={t('Find an account','بحث عن حساب')}/>
 <p role="status">{msg==='error'?t('Operation failed. Check the account details.','تعذرت العملية. تحقق من بيانات الحساب.'):msg?t('Saved','تم الحفظ'):''}</p>
 <div className="overflow-auto bg-white border rounded-xl"><table className="w-full text-start [&_td]:p-2 [&_th]:p-3 [&_th]:text-start"><thead className="bg-slate-100"><tr><th>{t('Account','الحساب')}</th><th>{t('Role','الدور')}</th><th>{t('Access','الوصول')}</th></tr></thead>
 <tbody>{rows.filter(u=>(u.name+' '+u.email).toLowerCase().includes(q.toLowerCase())).map(u=>{
 const off=u.role.startsWith('suspended:'),role=u.role.replace(/^suspended:/,'')
 return <tr className="border-t" key={u.id}><td><b>{u.name}</b><div dir="ltr" className="text-slate-600 text-xs break-all">{u.email}</div></td><td>{t(role==='doctor'?'Specialist':role,roles[role]||role)}{off&&<p>{t('Suspended','موقوف')}</p>}</td>
 <td>{u.id===me?.id?t('You','أنت'):<><button onClick={()=>{const name=prompt(t('Account name','اسم الحساب'),u.name);if(name?.trim())save({id:u.id,name})}}>{t('Rename','تعديل الاسم')}</button><button className={off?'text-teal-800 bg-teal-50':'text-red-800 bg-red-50'} onClick={()=>{if(confirm((off?t('Restore access for ','إعادة تفعيل '):t('Suspend access and end sessions for ','إيقاف الحساب وإنهاء جلسات '))+u.email+'؟'))save({id:u.id,suspended:!off})}}>{off?t('Restore','تفعيل'):t('Suspend','إيقاف')}</button></>}</td></tr>
 })}</tbody></table></div></fieldset>
}