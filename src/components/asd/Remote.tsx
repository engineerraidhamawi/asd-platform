'use client'
import {useEffect,useState,useRef} from 'react'
import {Center,Receipt} from './Communications'
import Workboard from './Workboard'
import Plan from './Plan'
import Insights from "./Insights"
import Activity from "./Activity"
import {domains,names,tracks,options,prompts,change,ready,visible,type Role,type Row,type State,type Answer} from '@/lib/remote'
import './remote.css'
type Action=Record<string,unknown>
const helpText:Record<string,string[]>={none:['مستقل','Independent'],hint:['تلميح','Prompt'],assisted:['مساعدة','Assisted']}
export default function Remote({role,ar,patientId,mask=false,demo,board=false,samples}:{board?:boolean,samples?:{rows:Row[],update:(id:string,s:State)=>void},role:Role,ar:boolean,patientId?:string,mask?:boolean,demo?:{prior?:Answer[],row:Row,update:(s:State)=>void}}){
 const t=(a:string,b:string)=>ar?a:b,i=ar?0:1,doc=role==='doctor'
 const [rows,set]=useState<Row[]>([]),[busy,wait]=useState(false),[error,say]=useState(''),[active,pick]=useState(''),[show,open]=useState(!!demo||!!patientId||!doc)
 const seq=useRef(0)
 const url='/api/remote'+(patientId?'?patientId='+encodeURIComponent(patientId):'')
 const read=async()=>{
  if(demo)return
  const n=++seq.current
  try{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error()
   const data=await r.json();if(n===seq.current){set(data);if(board)pick(old=>data.some((x:Row)=>x.id===old&&!x.state.closed)?old:"")}
  }catch{if(n!==seq.current)return;if(board){set([]);pick('')}say(t('تعذر التحديث، أعد المحاولة','Refresh failed. Retry.'))}
 }
 useEffect(()=>{if(demo||samples)return;read();const h=setInterval(()=>{if(!document.hidden)read()},20000);return()=>{seq.current++;clearInterval(h)}},[url,role])
 const list=samples?samples.rows:demo?[{...demo.row,state:visible(demo.row.state,role)}]:rows
 const send=async(a:Action,r?:Row)=>{
 if(busy)return
 wait(true);say('')
 try{
 if(samples&&r){const next=change(r.state,role,a,new Date().toISOString());if(next)samples.update(r.id,next);else say(t('راجع القيم المدخلة','Check the entered values'));return}
 if(demo){
 const result=change(demo.row.state,role,a,new Date().toISOString())
 if(result)demo.update(result);else say(t('هذه الخطوة غير متاحة','Step unavailable'))
 return
 }
 const res=await fetch('/api/remote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...a,patientId,id:r?.id,revision:r?.revision})})
 if(!res.ok){say(res.status===409?t('حدث تغيير في الملف. راجع آخر تحديث وأعد المحاولة.','Record changed. Check the latest entry and retry.'):t('تعذر الحفظ. تحقق من الحسابات والصلاحيات.','Could not save. Check accounts and permissions.'));await read();return}
 const j=await res.json();await read();pick(j.id);return true
 }catch{say(t('تعذر تأكيد الحفظ. حدّث القائمة.','Save unconfirmed. Refresh the list.'))}finally{wait(false)}
 }
 const previous=(r:Row)=>patientId?list.find(x=>x.createdAt<r.createdAt&&x.state.report):undefined
 const count=list.filter(r=>!r.state.closed&&(role==='patient'&&r.state.release?!r.state.ack:!r.state.report&&(doc?ready(r.state):!r.state[role as 'patient']?.submitted))).length
 return <>{board&&doc&&<Workboard rows={list} ar={ar} mask={mask} active={active} pick={id=>{pick(id);open(!!id)}}/>}
 {board&&doc&&<Center i={i} rows={list} mask={mask} pick={id=>{pick(id);open(true)}}/>}
 {board&&error&&!active&&<p role="alert">{error}</p>}
 {(!board||active)&&<section className="tyr" dir={ar?'rtl':'ltr'}>
 {!board&&<button type="button" className="tyhead" aria-expanded={show} onClick={()=>open(!show)}>
 <strong>{t('التقييم عن بُعد','Remote assessment')}</strong><span>{doc?t('للمراجعة','Ready for review'):t('مهام','Tasks')} · {count}</span><b>{show?'−':'+'}</b></button>}
 {show&&<fieldset disabled={busy}>
 {doc&&<a href="/studio" target="_blank" rel="noopener" style={{color:'#086e69',fontWeight:700}}>{t('فتح الاستوديو التجريبي ↗','Open studio simulation ↗')}</a>}
 <p>{t('ملاحظات للمراجعة المهنية فقط. لا تشخيص أو درجة خطورة.','For specialist review only. No diagnosis or risk score.')}</p>
 {error&&<p role="alert">{error}</p>}
 {doc&&patientId&&!demo&&<details><summary>{t('إسناد تقييم جديد','Assign new assessment')}</summary>
 <form onSubmit={e=>{e.preventDefault();const f=e.currentTarget;send({...Object.fromEntries(new FormData(f)),op:'assign',verified:true}).then(ok=>{if(ok){f.reset();f.closest('details')?.removeAttribute('open')}})}}>
 <p>{t('استخدم بريد الحساب المسجل. لا يُرسل بريد إلكتروني. تظهر المهمة بعد الدخول.','Enter registered account emails. Tasks appear after sign-in. No email is sent.')}</p>
 {tracks.map(k=><label key={k}>{names[k][i]} {k==='patient'?'*':t('(اختياري)','(optional)')}<input type="email" name={k==='patient'?'guardian':k} required={k==='patient'} autoComplete="off"/></label>)}
 <label><input required type="checkbox"/> {t('تحققت من هوية ولي الأمر وصحة ربط الحسابات بهذا الطفل.','I verified guardianship and the account assignments for this child.')}</label>
 <button>{t('إسناد','Assign')}</button></form></details>}
 {!demo&&!samples&&<div className="tyline"><small>{doc&&!patientId?t('للإسناد افتح ملف الطفل من المرضى','Assign from the child’s patient record'):t('تُحفظ كل خطوة عند المتابعة','Each step saves on Next')}</small><button onClick={()=>{say('');read()}}>{t('تحديث','Refresh')}</button></div>}
 {!list.length&&<p>{t('لا توجد مهام متاحة حالياً','No tasks available')}</p>}
 {list.filter(x=>!board||x.id===active).map(r=>{
 const s=r.state,expanded=!!demo||active===r.id
 const sendRow=(a:Action)=>send(a,r)
 return <article key={r.id}>
 <button className="tyline" onClick={()=>pick(expanded?'':r.id)} aria-expanded={expanded}>
 <strong>{mask?r.id.slice(-6):r.label} {doc&&!mask&&<bdi> · {r.id.slice(-6)}</bdi>} · {new Date(r.createdAt).toLocaleDateString(ar?'ar':'en')}</strong>
 <span>{s.closed?t('مغلق','Closed'):s.ack?t('تم الاستلام','Acknowledged'):s.release?t('تقرير الأسرة متاح','Family report available'):s.practice?.length?t('تمارين جديدة','Practice available'):s.report||s.reviewed?t('تمت المراجعة','Reviewed'):!s.consent?t('بانتظار الموافقة','Awaiting consent'):doc&&ready(s)?t('جاهز للمراجعة','Ready for review'):!doc&&s[role as 'patient']?.submitted?t('تم الإرسال','Submitted'):t('قيد المتابعة','In progress')} {expanded?'−':'+'}</span></button>
 {expanded&&!s.closed&&<>
 {(doc||role==='patient')&&<div className="tygrid">{tracks.map(k=>{
 const part=s[k];if(!part)return null
 const fraction=part.submitted?100:Math.floor(100*part.answers.length/prompts[k].length)
 return <div key={k}>{names[k][i]} · {part.submitted?t('مرسل','Sent'):doc||k==='patient'?fraction+'%':t('انتظار','Pending')}
 {(doc||k==='patient')&&<progress value={fraction} max="100"/>}</div>
 })}</div>}
 {role==='patient'&&!s.consent&&<form onSubmit={e=>{e.preventDefault();sendRow({op:'consent',agree:true})}}>
 <p>{t('المشاركة اختيارية. تُحفظ الإجابات في ملف الطفل ويطّلع الأخصائي على الإجابات المرسلة. قد تُسجّل مدة النشاط والمحاولات والمساعدة. يمكنك إيقاف المشاركة قبل اعتماد التقرير.','Participation is optional. Responses are saved in the child’s record. The specialist reviews submitted responses. Activity time, attempts and assistance may be recorded. You can withdraw before review.')}</p>
 <label><input type="checkbox" required/>{t(' أنا ولي الأمر المخوّل وأوافق على المسارات الموضحة أعلاه.',' I am authorized and consent to the tracks shown above.')}</label>
 <button>{t('موافقة وبدء','Agree and begin')}</button></form>}
 {(role==='patient'||role==='student')&&<Plan s={s} i={i}/>}
 {(doc||role==='patient')&&<Receipt key={r.id+(s.channel??'portal')} row={r} i={i} send={doc?undefined:sendRow}/>}
 {role==='patient'&&s.release&&s.opened&&<FamilyRelease s={s} i={i}/>}
 {role==='student'&&s.practice&&<Practice ids={s.practice} i={i}/>}
 {role==='doctor'?<Review row={mask?{...r,label:r.id.slice(-6)}:r} i={i} send={sendRow} prior={demo?.prior} previous={previous(r)}/>:s.consent&&s[role]&&!s[role]?.submitted&&<Respond key={role+r.id+s[role]?.answers.length+!!s[role]?.supervised} role={role} state={s} i={i} send={sendRow}/>}
 {(doc||role==='patient')&&!s.report&&!s.reviewed&&<button className="tyquiet" onClick={()=>{if(confirm(t('إيقاف المشاركة وإغلاق التقييم؟ تبقى السجلات محفوظة.','Close this assessment? Existing records are retained.')))sendRow({op:'close'})}}>{t('إيقاف المشاركة','End participation')}</button>}
 </>}
 </article>
 })}
 </fieldset>}
 </section>}</>
}

function Respond({role,state,i,send}:{role:'student'|'patient'|'school',state:State,i:number,send:(a:Action)=>void}){
 const part=state[role]!,n=part.answers.length,t=(a:string,b:string)=>i?b:a
 const [choice,choose]=useState(''),[tries,inc]=useState(0),[help,setHelp]=useState('none'),[paused,pause]=useState(false)
 const start=useRef(Date.now()),elapsed=useRef(0)
 const child=role==='student'
 if(child&&!part.supervised)return <button onClick={()=>send({op:'supervise',agree:true})}>{t('أنا المشرف البالغ والطفل مستعد للمشاركة','I am supervising and the child agrees to participate')}</button>
 if(paused)return <button onClick={()=>{start.current=Date.now();pause(false)}}>{t('متابعة','Resume')}</button>
 const answer=(value:string)=>send({op:'answer',index:n,value,...(child?{seconds:Math.min(86400,Math.max(0,Math.round((elapsed.current+Date.now()-start.current)/1000))),attempts:tries,help}:{})})
 return <div>
 {n===prompts[role].length?<><Answers role={role} data={part.answers} i={i}/><button onClick={()=>send({op:'submit'})}>{t('تأكيد وإرسال للأخصائي','Confirm and send to specialist')}</button></>:<>
 <small dir="ltr">{n+1} / {prompts[role].length}</small>
 <h3>{prompts[role][n][i]}</h3>
 {child?<><Activity n={n} i={i} value={choice} select={x=>{choose(x);inc(v=>Math.min(v+1,999))}}/>
 <label>{t('المساعدة','Assistance')}<select value={help} onChange={e=>setHelp(e.target.value)}>{Object.entries(helpText).map(([v,l])=><option key={v} value={v}>{l[i]}</option>)}</select></label>
 <button disabled={!choice} onClick={()=>answer(choice)}>{t('التالي','Next')}</button>
 <button className="tyquiet" onClick={()=>answer('skip')}>{t('تخطّي','Skip')}</button>
 <button className="tyquiet" onClick={()=>{elapsed.current+=Date.now()-start.current;pause(true)}}>{t('استراحة','Pause')}</button></>:<>
 <textarea maxLength={1500} aria-label={prompts[role][n][i]} value={choice} onChange={e=>choose(e.target.value)}/>
 <button disabled={!choice.trim()} onClick={()=>answer(choice)}>{t('حفظ ومتابعة','Save and continue')}</button>
 <button className="tyquiet" onClick={()=>answer(t('لم ألاحظ','Not observed'))}>{t('لم ألاحظ','Not observed')}</button></>}
 </>}
 {!!n&&<button className="tyquiet" onClick={()=>{if(confirm(t('حذف آخر إجابة لإعادتها؟','Remove the last response to repeat it?')))send({op:'back'})}}>{t('إعادة السؤال السابق','Repeat previous question')}</button>}
 </div>
}
function Answers({role,i,data}:{role:'student'|'school'|'patient',i:number,data:Answer[]}){
 return <div>{data.map((a,n)=><div className="tyanswer" key={n}><small>{prompts[role][n][i]}{role==='student'&&n===3&&<bdi dir="ltr"> ● ■ ● ?</bdi>}</small><strong>{a.value==='skip'&&role==='student'?(i?'Skipped':'تخطّي'):a.value}</strong>
 {a.help&&<small>{a.seconds} {i?'s':'ث'} · {a.attempts} {i?'selections':'اختيارات'} · {helpText[a.help][i]}</small>}</div>)}</div>
}
function Practice({ids,i}:{ids:number[],i:number}){
 const [active,pick]=useState<number|null>(null),[choice,choose]=useState('')
 const t=(a:string,b:string)=>i?b:a
 if(!ids.length)return null
 return <section data-testid="practice">
 <h3>{t('تمارين الأخصائي','Assigned practice')}</h3>
 <small>{t('تدرّب مع المشرف. لا تُحفظ إجابات التدريب.','Practice with an adult. Practice responses are not saved.')}</small>
 <div className="tyline">{ids.map(n=><button type="button" key={n} aria-pressed={active===n} onClick={()=>{pick(n===active?null:n);choose('')}}>{domains[n][i]}</button>)}</div>
 {active!==null&&ids.includes(active)&&<div><h3>{prompts.student[active][i]}</h3><Activity key={active} n={active} i={i} value={choice} select={choose}/></div>}
 </section>
}

function FamilyRelease({s,i,send}:{s:State,i:number,send?:(a:Action)=>void}){
 const t=(a:string,b:string)=>i?b:a
 if(s.release)return <section data-testid="family-release">
 <h3>{t('تقرير الأسرة المعتمد','Approved family report')}</h3>
 <small>{new Date(s.release.date).toLocaleDateString()}</small>
 <p dir="auto" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{s.release.summary}</p>
 {send?<><p>{s.release.activities.map(n=>domains[n][i]).join(' · ')}</p><button className="tyquiet" onClick={()=>{if(confirm(t('إلغاء إتاحة التقرير والتمارين؟','Remove access to this summary and practice?')))send({op:'unpublish'})}}>{t('إلغاء النشر','Unpublish')}</button></>:<Practice ids={Array.from(new Set([...s.release.activities,...(s.sharedGoals??[]).map(g=>g.exercise)]))} i={i}/>}
 </section>
 if(!send)return null
 return <form data-testid="publish" onSubmit={e=>{
 e.preventDefault()
 const data=new FormData(e.currentTarget)
 send({op:'publish',summary:data.get('summary'),activities:data.getAll('practice').map(Number),confirmed:data.has('confirmed')})
 }}>
 <h3>{t('مشاركة منفصلة مع الأسرة','Share separately with family')}</h3>
 <p>{t('التقرير المهني خاص. اكتب للأسرة ملخصاً مستقلاً بلغة واضحة. يرى الطالب التمارين المحددة فقط.','The specialist report stays private. Write a separate plain-language summary. Students see only selected exercises.')}</p>
 <label>{t('ملخص الأسرة','Family summary')}<textarea name="summary" required maxLength={1500} dir="auto"/></label>
 {s.student?.submitted&&<fieldset><legend>{t('تمارين اختيارية','Optional practice')}</legend><div className="tygrid">{domains.map((d,n)=><label key={n}><input type="checkbox" name="practice" value={n}/> {d[i]}</label>)}</div></fieldset>}
 <label><input required name="confirmed" type="checkbox"/> {t('راجعت المستلمين والمحتوى وأوافق على النشر','I checked the recipients and content and approve release')}</label>
 <button>{t('نشر للأسرة وإسناد التمارين','Publish and assign practice')}</button>
 </form>
}

function Review({row,i,send,previous,prior}:{prior?:Answer[],row:Row,i:number,previous?:Row,send:(a:Action)=>void}){
 const edit=useRef<HTMLFormElement>(null)
 const s=row.state,t=(a:string,b:string)=>i?b:a
 return <><div className="tyreview">
 {s.consent&&<small>{t('موافقة ولي الأمر','Guardian consent')} · {new Date(s.consent).toLocaleString()}</small>}
 {s.consent&&!s.closed&&s.student?.submitted&&<Insights i={i} answers={s.student.answers} sample={!!prior} prior={prior??(previous?.state.report&&previous.state.student?.submitted?previous.state.student.answers:undefined)} insert={s.report||!ready(s)?undefined:(notes,plan)=>{const f=edit.current;if(!f)return;for(const [key,value] of Object.entries({notes,plan})){const field=f.elements.namedItem(key) as HTMLTextAreaElement;if(!field.value.trim())field.value=value}f.querySelector("textarea")?.focus()}}/>}
 {tracks.map(k=>s[k]?.submitted&&<div key={k}><h3>{names[k][i]} · {new Date(s[k]!.submitted!).toLocaleDateString()}</h3><Answers role={k} i={i} data={s[k]!.answers}/></div>)}
 {previous?.state.report&&<details><summary>{t('مقارنة مع التقييم السابق','Compare previous review')} · {new Date(previous.createdAt).toLocaleDateString()}</summary>
 <p>{previous.state.report.notes}</p><p>{previous.state.report.plan}</p>
 {tracks.map(k=>previous.state[k]?.submitted&&<div key={k}><h3>{names[k][i]}</h3><Answers role={k} i={i} data={previous.state[k]!.answers}/></div>)}</details>}
 {s.report?<><h3>{t('ملاحظات الأخصائي','Specialist observations')}</h3><p>{s.report.notes}</p><h3>{t('خطة الدعم والمتابعة','Support and follow-up')}</h3><p>{s.report.plan}</p>
 <small>{new Date(s.report.date).toLocaleString()} · {row.id.slice(-6)}</small>
 <button onClick={e=>{
 const print=document.createElement('iframe');print.style.cssText='position:fixed;left:-200vw;width:800px';document.body.append(print)
 const d=print.contentDocument!;d.documentElement.dir=i?'ltr':'rtl';d.body.style.cssText='white-space:pre-wrap;font:16px/1.6 Arial;overflow-wrap:anywhere'
 const h=d.createElement('h1');h.textContent='طيفا | TAYFA · '+t('ملخص ملاحظات غير تشخيصي','Non-diagnostic review')+' · '+row.label
 const copy=e.currentTarget.parentElement!.cloneNode(true) as HTMLElement;copy.querySelector('.tyins')?.remove();copy.querySelector('button')?.remove();copy.querySelector('details')?.remove();copy.querySelectorAll<HTMLElement>('strong,small').forEach(x=>x.style.display='block')
 d.body.append(h,copy);print.contentWindow!.print();setTimeout(()=>print.remove(),60000)
 }}>{t('طباعة التقرير','Print report')}</button></>:ready(s)&&<form ref={edit} onSubmit={e=>{e.preventDefault();send({op:(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='review'?'review':'draft',...Object.fromEntries(new FormData(e.currentTarget))})}}>
 <label>{t('ملاحظات الأخصائي','Specialist observations')}<textarea defaultValue={s.draft?.notes} required name="notes" maxLength={1500}/></label>
 <label>{t('خطة الدعم والمتابعة','Support and follow-up')}<textarea defaultValue={s.draft?.plan} required name="plan" maxLength={1500}/></label>
 {s.draft&&<small role="status">{t('آخر حفظ خاص','Last private save')} · {new Date(s.draft.date).toLocaleString()}</small>}
 <button value="draft" className="tyquiet">{t('حفظ مسودة خاصة','Save private draft')}</button>
 <button value="review">{t('اعتماد التقرير وإغلاق التعديل','Finalize and lock report')}</button></form>}
 </div>{s.report&&<><Plan s={s} i={i} send={send}/><FamilyRelease s={s} i={i} send={send}/></>}</>
}