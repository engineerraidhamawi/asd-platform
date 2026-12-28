'use client'
import {useState,useEffect,useRef} from 'react'
type Pair=[string,string]
const domains:Pair[]=[['Asking for help','طلب المساعدة'],['Joining a shared activity','المشاركة في نشاط مشترك'],['Moving between activities','الانتقال بين الأنشطة'],['Taking a break from noise','أخذ استراحة من الضوضاء']]
const levels:Pair[]=[['Independently','بشكل مستقل'],['With support','مع دعم'],['Not observed','لم تُتح فرصة للملاحظة']]
const supports:Pair[]=[['Picture cue','إشارة مصوّرة'],['Extra time','وقت إضافي'],['Quiet space','مكان هادئ'],['Adult example','مثال من شخص بالغ']]
const tasks:Pair[]=[['Choose a break','اختر استراحة'],['Build a pattern','أكمل النمط'],['Plan a garden','خطط لزراعة نبتة']]
const prompts:Pair[]=[['What would you like to do after playing?','ماذا تحب أن تفعل بعد اللعب؟'],['What shape would you put next?','أي شكل تضع بعد ذلك؟'],['What would you do first to grow a plant?','ماذا تفعل أولاً لزراعة نبتة؟']]
const choices:Pair[][]=[[['Read','القراءة'],['Rest','الراحة'],['Draw','الرسم']],[['Circle','دائرة'],['Square','مربع'],['Triangle','مثلث']],[['Pick fruit','أقطف الثمار'],['Plant a seed','أزرع بذرة'],['Water','أسقي النبتة']]]
const icons=[['📖','☁️','✏️'],['●','■','▲'],['🍎','🌱','💧']]
const blank=()=>[-1,-1,-1,-1]

type Role='doctor'|'teacher'|'patient'|'admin'|'schoolAdmin'
type Round={site?:string,id:string,name?:string,age?:number,teacher?:string,expiresAt:string,state:string,submitted?:boolean,permissions?:{school:boolean,activities:boolean},responses?:Record<string,{answers:number[],at:string,context?:Context}>}
type Data={sites?:{name:string,id:string,teachers:number,enrolled:number,active:number}[],role:Role,patients:{id:string,name:string,age:number,notes?:string}[],rounds:Round[]}
const roles={schoolAdmin:['School manager','مدير المدرسة'],doctor:['Doctor','الطبيب'],patient:['Guardian','ولي الأمر'],teacher:['Teacher','المعلم'],admin:['Administrator','المسؤول']}
const sample=():Round=>({id:'NOOR-008',state:'pending',teacher:'Dana',expiresAt:new Date(Date.now()+2592000000).toISOString()})
export default function School({demo}:{demo:boolean}){
 const [i,lang]=useState(1),[data,set]=useState<Data>(),[role,switchTo]=useState<Role>('patient'),[r,update]=useState(sample),[msg,say]=useState(''),[busy,wait]=useState(false)
 const t=(e:string,a:string)=>i?a:e
 const current=demo?role:data?.role
 async function read(){
 const res=await fetch('/api/school',{cache:'no-store'})
 if(!res.ok)throw Error()
 set(await res.json())
 }
 useEffect(()=>{if(!demo)read().catch(()=>say('error'))},[demo])
 async function send(b:Record<string,unknown>){
 if(busy)return
 wait(true)
 try{
 if(demo){
 const op=String(b.op)
 if(op==='close')update({...r,state:'closed',responses:{}})
 else if(op==='consent')update({...r,state:'active',permissions:{school:!!b.school,activities:!!b.activities}})
 else update({...r,responses:{...r.responses,[op]:{at:new Date().toISOString(),context:b.context as Context,answers:b.answers as number[]}}})
 }else{
 const res=await fetch('/api/school',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
 if(!res.ok)throw Error()
 await read()
 }
 say('ok')
 }catch{say('error')}finally{wait(false)}
 }
 const rounds=demo?['admin','schoolAdmin'].includes(role)||role==='teacher'&&(!r.permissions?.school||r.state!=='active')?[]:[{...r,name:t('Nour','نور'),age:8,submitted:!!r.responses?.school}]:data?.rounds||[]
 return <main className="pilot" dir={i?'rtl':'ltr'} lang={i?'ar':'en'}><style>{css}</style><div className="wrap">
 <header><strong>ASD　 /　{t('School follow-up','المتابعة المدرسية')}</strong><button onClick={()=>lang(1-i)}>{i?'English':'العربية'}</button>{demo?<button onClick={()=>{update(sample());switchTo('patient');say('')}}>{t('Reset','إعادة ضبط')}</button>:<a href="/">{t('Dashboard','الرئيسية')}</a>}</header>
 {demo&&<><p>{t('Fictional example · Changes clear on refresh. Approve a scope, then switch roles.','مثال افتراضي يمحى عند تحديث الصفحة. اختر نطاق الموافقة ثم انتقل بين الأدوار.')}</p>
 <nav>{(Object.keys(roles) as Role[]).map(k=><button key={k} aria-pressed={role===k} onClick={()=>{switchTo(k);say('')}}>{roles[k][i]}</button>)}</nav></>}
 <p role="status">{msg==='error'?t('Unable to confirm. Check your access and refresh.','تعذر التأكيد. تحقق من صلاحياتك وحدّث الصفحة.'):msg==='ok'?t('Done','تم'):''}</p>
 <fieldset disabled={busy} key={current}>
 {current&&['doctor','admin','schoolAdmin'].includes(current)&&<section>
 {current!=='doctor'&&(demo?[{id:'demo',name:t('Garden School','مدرسة الحديقة'),teachers:1,enrolled:1,active:r.state==='active'&&r.permissions?.school?1:0}]:data?.sites)?.map(z=><article key={z.id}><strong>{z.name}</strong><p>{t('Teachers','المعلمون')} {z.teachers}　{t('Enrolled','المسجلون')} {z.enrolled}　{t('Authorized school rounds','المتابعات المصرّح بها')} {z.active}</p></article>)}
 {!demo&&current==='admin'&&<form onSubmit={e=>{e.preventDefault();const fields=new FormData(e.currentTarget);send({op:'enroll',id:fields.get('id'),site:fields.get('site'),verified:fields.has('verified')})}}>
 <h2>{t('Verify enrollment','توثيق التسجيل')}</h2><select required name="site" aria-label={t('School','المدرسة')}><option value="">—</option>{data?.sites?.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select>
 <input required name="id" placeholder={t('Full patient ID','معرّف الملف الكامل')}/><label><input required type="checkbox" name="verified"/>{t('I verified enrollment and guardian authority','تحققت من التسجيل وصلاحية ولي الأمر')}</label><button className="cta">{t('Enroll','تسجيل')}</button></form>}
 <h2>{current==='admin'?t('Create school and manager','إنشاء مدرسة وحساب المدير'):current==='schoolAdmin'?t('Create teacher account','إنشاء حساب معلم'):t('Invite a teacher for 30 days','طلب مشاركة معلم لمدة ٣٠ يومًا')}</h2>
 {demo?<p>{current==='admin'?t('School and guardian verified.','تم التحقق من المدرسة وولي الأمر.'):current==='schoolAdmin'?t('Dana has a teacher account.','لدى دانا حساب معلم.'):t('Nour (8 years) enjoys drawing and gardening. Dana is assigned.','نور (٨ سنوات) تحب الرسم والزراعة. تم تعيين دانا.')}</p>:<form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;send({...Object.fromEntries(new FormData(form)),op:current==='doctor'?'assign':current==='admin'?'site':'teacher'});form.reset()}}>
 {current!=='doctor'?<>{current==='admin'&&<input required name="site" placeholder={t('School','المدرسة')}/>}<input required name="name" placeholder={t('Account name','اسم الحساب')}/><input name="password" required type="password" autoComplete="new-password" minLength={12} placeholder={t('Password (12+ characters)','كلمة المرور (١٢ حرفًا فأكثر)')}/></>:<select name="id" required aria-label={t('Child','الطفل')}><option value="">{t('Linked child','الطفل المرتبط')}</option>{data?.patients.map(p=><option key={p.id} value={p.id}>{p.name} ({p.age}) · {p.id.slice(-6)}</option>)}</select>}
 <input type="email" required name="email" placeholder={current==='admin'?t('Manager email','بريد المدير'):t('Teacher email','بريد المعلم')}/><button className="cta">{current!=='doctor'?t('Create','إنشاء'):t('Request consent','طلب الموافقة')}</button></form>}
 {current==='doctor'&&data?.patients.map(p=><details key={p.id}><summary>{p.name} ({p.age})</summary>{p.notes||t('No history recorded','لا توجد ملاحظات سابقة')}</details>)}</section>}
 {current&&!['schoolAdmin','admin'].includes(current)&&!rounds.length&&<section>{t('No available assignments','لا توجد مهام متاحة')}</section>}
 {current&&rounds.map(v=><Case key={v.id+v.state} v={v} role={current} i={i} send={send}/>)}
 </fieldset></div></main>
}
function Case({v,role,i,send}:{v:Round,role:Role,i:number,send:(b:Record<string,unknown>)=>void}){
 const t=(e:string,a:string)=>i?a:e
 const [a,pick]=useState(blank),[closing,close]=useState(false)
 const parent=role==='patient',teacher=role==='teacher',op=teacher?'school':parent?'home':'clinic',s=v.responses||{}
 const options=[...levels,...supports],id=v.id
 return <section><header><h2>{!teacher&&v.name+' ('+Number(v.age).toLocaleString(i?'ar-EG':'en')+t(' years',' سنوات')+') '}<small dir="ltr">#{id.slice(0,8)}</small></h2>
 <small>{t('Until','حتى')} {new Date(v.expiresAt).toLocaleString(i?'ar-EG':'en-GB')}</small></header>
 {!teacher&&<p>{t('Teacher','المعلم')} · {v.teacher} · {v.site||t('Garden School','مدرسة الحديقة')}</p>}
 {v.state==='pending'&&(parent?<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);send({op:'consent',id,school:f.has('school'),activities:f.has('activities'),confirmed:true})}}>
 <p>{t('Your doctor can compare observations to plan support. The teacher sees only a reference and a blank form. You may withdraw anytime. Access ends but records are retained.','يقارن الطبيب الملاحظات لتخطيط الدعم. يرى المعلم رمزًا ونموذجًا فارغًا فقط. يمكنك سحب الموافقة في أي وقت. ينتهي الوصول وتبقى السجلات محفوظة.')}</p>
 <label><input type="checkbox" required/>{t('I am the guardian and agree to share home observations with the doctor','أنا ولي الأمر وأوافق على مشاركة ملاحظات المنزل مع الطبيب')}</label>
 <label><input type="checkbox" name="school"/>{t('Allow teacher observations for the doctor','السماح للمعلم بتقديم ملاحظات للطبيب')}</label>
 <label><input type="checkbox" name="activities"/>{t('Allow supervised activities and share choices with the doctor','السماح بأنشطة بإشرافي ومشاركة الاختيارات مع الطبيب')}</label>
 <button className="cta">{t('Confirm consent','تأكيد الموافقة')}</button></form>:<p>{t('Awaiting guardian','بانتظار ولي الأمر')}</p>)}
 {v.state==='closed'?<p>{t('Closed','مغلق')}</p>:v.state==='active'&&<>
 {role==='doctor'&&<><h2>{t('Observations by setting','الملاحظات حسب البيئة')}</h2><table><thead><tr>{[t('Skill','المهارة'),t('Home','المنزل'),t('School','المدرسة'),t('Clinic','العيادة')].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{domains.map((d,j)=><tr key={j}><th>{d[i]}</th>{['home','school','clinic'].map(k=><td key={k}>{k==='school'&&!v.permissions?.school?t('No consent','دون موافقة'):s[k]?options[s[k].answers[j]][i]:t('Pending','بانتظار الرد')}</td>)}</tr>)}</tbody></table></>}
 {s[op]||v.submitted?<p>{t('Observation submitted','تم إرسال الملاحظات')}</p>:<><h2>{t('What did you observe?','ماذا لاحظت؟')}</h2>{domains.map((d,j)=><label key={j}>{d[i]}<select value={a[j]} onChange={e=>pick(a.map((x,k)=>j===k?Number(e.target.value):x))}><option value="-1">—</option>{options.map((o,k)=><option key={k} value={k}>{k>2?levels[1][i]+' / ':''}{o[i]}</option>)}</select></label>)}<button className="cta" disabled={a.includes(-1)} onClick={()=>send({op,id,answers:a})}>{t('Submit once','إرسال لمرة واحدة')}</button></>}

 {!teacher&&v.permissions?.activities&&<article><h2>{t('Guided activities','أنشطة بإشراف ولي الأمر')}</h2>
 {s.child?<>{s.child.answers.map((x,j)=><p key={j}>{tasks[j][i]} — {choices[j][x]?.[i]||t('Skipped','تخطّي')} {s.child.context&&x!==3&&<small> ({s.child.context.seconds[j]} {t('s','ث')})</small>}</p>)}
 {s.child.context&&<p>{t('Attention observed by guardian','ملاحظة ولي الأمر حول الانتباه')} · {attention[s.child.context.focus][i]} · {s.child.context.simple?t('Short pattern','نمط قصير'):t('Extended pattern','نمط ممتد')}</p>}</>:!parent?t('Pending','بانتظار المشاركة'):<Activities i={i} age={v.age||8} submit={(answers,context)=>send({id,op:'child',assent:true,answers,context})}/>}
 </article>}</>}
 {!teacher&&v.state!=='closed'&&<footer>{closing?<><button onClick={()=>send({id,op:'close'})}>{t('Confirm closure','تأكيد الإغلاق')}</button><button onClick={()=>close(false)}>{t('Cancel','إلغاء')}</button></>:<button onClick={()=>close(true)}>{parent?v.state==='pending'?t('Decline','رفض'):t('Withdraw','سحب الموافقة'):t('Close','إغلاق')}</button>}</footer>}
 </section>
}
type Context={seconds:number[],simple:boolean,focus:number}
const attention:Pair[]=[['Not recorded','لم يُسجّل'],['Stayed with activity','استمر في النشاط'],['Returned after a break','عاد بعد استراحة'],['Asked for help','طلب المساعدة']]
function Activities({age,i,submit}:{age:number,i:number,submit:(a:number[],context:Context)=>void}){
 const t=(e:string,a:string)=>i?a:e
 const [play,start]=useState(false),[paused,pause]=useState(false),[quiet,mute]=useState(false),[simple,simplify]=useState(age<9)
 const [a,set]=useState<number[]>([]),[focus,observe]=useState(0),[notice,notify]=useState(false)
 const times=useRef<number[]>([]),elapsed=useRef(0),since=useRef(0)
 const n=a.length,active=play&&!paused&&n<3
 const pattern=simple?'● ■ ● ?':'● ■ ▲ ● ■ ?'
 const prompt=n===0&&age>=12?t('What break would you choose after class?','أي استراحة تختار بعد الحصة؟'):prompts[n]?.[i]
 useEffect(()=>{
 if(!active)return
 since.current=performance.now()
 return ()=>{window.speechSynthesis?.cancel()}
 },[n,active,i,simple])
 function toggle(){
 if(!paused)elapsed.current+=performance.now()-since.current
 pause(!paused)
 }
 useEffect(()=>{
 function hidden(){if(document.hidden&&active)toggle()}
 document.addEventListener('visibilitychange',hidden)
 return ()=>document.removeEventListener('visibilitychange',hidden)
 },[active])
 function answer(x:number){
 times.current.push(Math.min(3600,Math.round((elapsed.current+performance.now()-since.current)/1000)))
 elapsed.current=0
 if(n===0&&x===3)simplify(true)
 notify(false)
 set([...a,x])
 }
 function speak(){
 const api=window.speechSynthesis,voice=api?.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(i?'ar':'en'))
 if(!voice){notify(true);return}
 api.cancel()
 const words=[prompt,n===1?(simple?[0,1,0]:[0,1,2,0,1]).map(x=>choices[1][x][i]).join(', '):'',...choices[n].map(o=>o[i])]
 const speech=new SpeechSynthesisUtterance(words.join('. '))
 speech.voice=voice;speech.lang=voice.lang;speech.rate=.85;speech.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))notify(true)}
 notify(false);api.speak(speech)
 }
 return <div className={quiet?'calm activity':'activity'}>
 {!play?<><p>{t('Share choices, active seconds per task and an optional observation. No score. Stop anytime.','ستتم مشاركة الاختيارات ومدة التفاعل بالثواني وملاحظة اختيارية. لا توجد درجات. يمكن التوقف متى شئت.')}</p>
 <button className="cta" onClick={()=>start(true)}>{t('Child agrees to start','وافق الطفل على البدء')}</button></>:<>
 {active&&<><small>{n+1} / 3</small><h2 aria-live="polite">{prompt}</h2>
 {n===1&&<><h2 dir="ltr">{pattern}</h2>{!simple&&<button onClick={()=>{elapsed.current+=performance.now()-since.current;simplify(true)}}>{t('Simpler pattern','نمط أبسط')}</button>}</>}
 <div className="pictures">{choices[n].map((o,j)=><button key={n+'-'+j} onClick={()=>answer(j)}><span aria-hidden>{icons[n][j]}</span>{o[i]}</button>)}</div>
 <button onClick={()=>answer(3)}>{t('Skip','تخطّي')}</button>
 {!quiet&&<button onClick={speak}>{t('Read aloud','استمع للتعليمات')}</button>}
 {notice&&<p role="status">{t('No local voice available. Please read the prompt together.','الصوت المحلي غير متاح. يرجى قراءة السؤال معًا.')}</p>}
 <button onClick={toggle}>{t('Pause','استراحة')}</button></>}
 {paused&&<button onClick={toggle}>{t('Resume','متابعة')}</button>}
 {n===3&&<><label>{t('Guardian observation','ملاحظة ولي الأمر')}<select value={focus} onChange={e=>observe(Number(e.target.value))}>{attention.map((x,j)=><option key={j} value={j}>{x[i]}</option>)}</select></label>
 {a.map((x,j)=><p key={j}>{tasks[j][i]} · {choices[j][x]?.[i]||t('Skipped','تخطّي')}</p>)}
 <button className="cta" onClick={()=>submit(a,{seconds:times.current,focus,simple})}>{t('Share choices','مشاركة الاختيارات')}</button></>}
 <button onClick={()=>{set([]);times.current=[];elapsed.current=0;start(false);pause(false);observe(0);simplify(age<9);notify(false)}}>{t('Stop and discard','توقف وإلغاء')}</button></>}
 <button aria-pressed={quiet} onClick={()=>{window.speechSynthesis?.cancel();mute(!quiet)}}>{t('Quiet mode','وضع هادئ')}</button>
 </div>
}
const css=`
.pilot .pictures{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-block:12px}.pilot .pictures button{padding:9px 2px;font-size:16px}.pilot .pictures span{display:block;font-size:34px}.pilot .calm{background:#f4f5f6;padding:12px;filter:grayscale(1)}.pilot .activity button{min-height:44px}
.pilot{background:#eff5f8;color:#123148;min-height:100vh;padding:16px;font:15px/1.65 "DIN Next LT Arabic",Arial,sans-serif}
.pilot .wrap{max-width:900px;margin:auto}.pilot header,.pilot label{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.pilot header{justify-content:space-between}.pilot strong{margin-inline-end:auto}.pilot .wrap>header{background:#102d43;color:white;border-radius:14px;padding:10px 16px}
.pilot section,.pilot article{background:white;padding:18px;margin:12px 0;border:1px solid #d8e4ea;border-radius:14px}
.pilot article{background:#ecfaf6}.pilot h2{font-weight:700;font-size:18px;margin:6px 0}.pilot p,.pilot nav,.pilot footer,.pilot label{margin:10px 0}
.pilot fieldset{min-width:0;border:none;padding:0}.pilot button,.pilot select,.pilot input:not([type=checkbox]){border:1px solid #bccfd7;background:white;color:#164056;max-width:100%;padding:7px 12px;margin:3px;border-radius:8px}
.pilot select{margin-inline-start:auto}.pilot button{cursor:pointer}.pilot button:disabled{opacity:.55}.pilot button.cta,.pilot button[aria-pressed=true]{background:#006d65;color:white;border-color:#006d65}
.pilot table{width:100%;table-layout:fixed;font-size:14px}.pilot td,.pilot th{text-align:start;border-bottom:1px solid #dae6ec;padding:6px;overflow-wrap:anywhere}.pilot th{background:#edf6f8}.pilot small{color:#486278;font-size:13px}
@media(max-width:540px){.pilot{padding:8px}.pilot section{padding:10px}.pilot label select{width:100%}.pilot td,.pilot th{padding:3px;font-size:12px}}
`
