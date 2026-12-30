'use client'
import {useEffect,useRef,useState} from 'react'
import {Pause,Play,Leaf,Check,Volume2} from 'lucide-react'
import {type Track,prompts,domains} from '@/lib/remote'
import Activity from './Activity'
import './student.css'
type Props={part:Track,i:number,send:(a:Record<string,unknown>)=>void,demo:boolean}
const pace:Record<string,number>={'4-6':2,'7-10':3,'11+':4,custom:12}
const symbols=['🌻','🐟','🚲','🍎']
function Warmup({i,quiet,start}:{i:number,quiet:boolean,start:number}){
 const t=(a:string,b:string)=>i?b:a
 const [size,adjust]=useState(start),[round,advance]=useState(0),[message,notify]=useState('')
 const target=(round*3+1)%size
 const labels=[['زهرة','سمكة','دراجة','تفاحة'],['flower','fish','bicycle','apple']]
 useEffect(()=>()=>{window.speechSynthesis?.cancel()},[quiet,i])
 function hear(){
  const engine=window.speechSynthesis
  const voice=engine?.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(i?'en':'ar'))
  if(!voice)return notify(t('اقرأ اسم الصورة مع المشرف.','Ask the adult to read the picture name.'))
  engine.cancel()
  const u=new SpeechSynthesisUtterance(labels[i][target]);u.lang=voice.lang;u.voice=voice;engine.speak(u)
 }
 return <div data-testid="warmup"><p>{t('اختر الصورة المطابقة. هذا تدريب فقط.','Find the matching picture. Practice only.')}</p>
 <strong style={{fontSize:52}}>{symbols[target]}</strong>
 {!quiet&&<button className="tyquiet" onClick={hear}><Volume2 size={18}/>{t('استمع','Listen')}</button>}
 <div className="twarm">{symbols.slice(0,size).map((x,k)=><button key={k} aria-label={labels[i][k]} onClick={()=>{
 window.speechSynthesis?.cancel()
 const ok=k===target
 notify(ok?t('أحسنت! جرّب صورة أخرى.','Nice work! Try another picture.'):t('نجرّب معاً صورة أخرى.','Let’s try another picture together.'))
 adjust(Math.min(4,Math.max(2,size+(ok?1:-1))));advance(round+1)
 }}>{x}</button>)}</div><p role="status">{message}</p></div>
}
export default function StudentSession(props:Props){
 const {part,i,send}=props
 const n=part.answers.length,t=(a:string,b:string)=>i?b:a
 const [band,age]=useState(part.band??'7-10'),[quiet,mute]=useState(!!part.quiet),[practice,warm]=useState(false)
 const interval=pace[band]??3
 return <section className={'tysession'+(quiet?' calm':'')} data-testid="student-session">
 {!part.supervised?<><h3>{t('لنستعد معاً','Let’s get ready')}</h3>
 <label>{t('للمشرف · اختر الفئة العمرية لتنظيم الاستراحات','Adult supervisor · choose an age range for breaks')}
 <select value={band} onChange={e=>{age(e.target.value);warm(false)}}>{Object.keys(pace).map(k=><option key={k} value={k}>{k==='custom'?t('حسب الحاجة','As needed'):k}</option>)}</select></label>
 <small>{band==='custom'?t('استراحة في أي وقت','Pause at any time'):t('تذكير بالاستراحة بعد كل '+interval+' أنشطة','Break reminder every '+interval+' activities')}</small>
 <div><button className="tyquiet" aria-pressed={quiet} onClick={()=>mute(!quiet)}><Leaf size={17}/>{t('وضع هادئ','Quiet mode')} {quiet?'✓':''}</button>
 <button className="tyquiet" onClick={()=>warm(!practice)}>{practice?t('إنهاء التدريب','End practice'):t('تدريب اختياري','Optional practice')}</button></div>
 {practice&&<Warmup key={band} i={i} quiet={quiet} start={band==='4-6'?2:band==='11+'?4:3}/>}
 <button onClick={()=>send({op:'supervise',agree:true,band,quiet})}>{t('أنا المشرف البالغ والطفل مستعد للمشاركة','I am supervising and the child agrees to participate')}</button></>:
 n===prompts.student.length?<><h3>{t('انتهت الأنشطة','Activities complete')}</h3>
 <p>{t('تمت الإجابة','Answered')} {part.answers.filter(a=>a.value!=='skip').length} · {t('تخطّي','Skipped')} {part.answers.filter(a=>a.value==='skip').length}</p>
 <button onClick={()=>send({op:'submit'})}>{t('تأكيد وإرسال للأخصائي','Confirm and send to specialist')}</button></>:
 <Step key={n} {...props} interval={interval} quiet={quiet} mute={mute}/>}
 {part.supervised&&n>0&&<button className="tyquiet" onClick={()=>{if(confirm(t('إعادة النشاط السابق وحذف الاختيار الحالي؟','Redo the previous activity and discard the current selection?')))send({op:'back'})}}>{t('إعادة النشاط السابق','Redo previous activity')}</button>}
 </section>
}
function Step({part,i,send,demo,interval,quiet,mute}:Props&{interval:number,quiet:boolean,mute:(v:boolean)=>void}){
 const n=part.answers.length,t=(a:string,b:string)=>i?b:a
 const saved=part.pending
 const value=saved?.value==='empty'?'':saved?.value??''
 const help=saved?.help??'none',tries=saved?.attempts??0
 const [paused,pause]=useState(!!saved||n>0&&n%interval===0)
 const total=useRef((saved?.seconds??0)*1000),since=useRef<number|null>(null)
 function freeze(){
  if(since.current!==null){total.current+=performance.now()-since.current;since.current=null}
 }
 useEffect(()=>{
  if(!paused&&!document.hidden)since.current=performance.now()
  const visibility=()=>{if(document.hidden){freeze();pause(true)}}
  document.addEventListener('visibilitychange',visibility)
  return ()=>{freeze();document.removeEventListener('visibilitychange',visibility)}
 },[paused])
 function record(op:string,fields:Record<string,unknown>={}){
  const seconds=Math.min(86400,Math.round((total.current+(since.current===null?0:performance.now()-since.current))/1000))
  send({op,index:n,seconds,attempts:tries,value:value||'empty',help,quiet,...fields})
 }
 return <>
 <div className="tstep"><b>{t('النشاط','Activity')} <bdi>{n+1} / {prompts.student.length}</bdi></b>
 <small role="status">{saved||n?(demo?t('تجربة','Demo'):t('تم الحفظ','Saved')):''}</small></div>
 <progress aria-label={t('التقدم','Progress')} max={prompts.student.length} value={n}/>
 {paused?<div className="tbreak"><Leaf size={38}/><h3>{t('خذ وقتك','Take your time')}</h3>
 <p>{domains[n][i]} · {t('تابع مع المشرف عندما تكون مستعداً','Resume with your adult when ready')}</p>
 <button onClick={()=>pause(false)}><Play size={16}/>{t('متابعة','Resume')}</button></div>:<>
 <h3>{prompts.student[n][i]}</h3>
 <Activity n={n} i={i} quiet={quiet} value={value} select={x=>record('checkpoint',{value:x,attempts:Math.min(tries+1,999)})}/>
 <div className="tstep"><label>{t('للمشرف · المساعدة','Adult · Assistance')} <select value={help} onChange={e=>record('checkpoint',{help:e.target.value})}><option value="none">{t('مستقل','Independent')}</option><option value="hint">{t('تلميح','Hint')}</option><option value="assisted">{t('مساعدة','Assisted')}</option></select></label>
 <button className="tyquiet" aria-pressed={quiet} onClick={()=>{mute(!quiet);record('checkpoint',{quiet:!quiet})}}><Leaf size={16}/>{t('وضع هادئ','Quiet mode')}</button></div>
 <div className="tstep"><button className="tyquiet" onClick={()=>{freeze();pause(true);record('checkpoint')}}><Pause size={16}/>{t('استراحة','Pause')}</button>
 <button className="tyquiet" onClick={()=>record('answer',{value:'skip'})}>{t('تخطّي','Skip')}</button>
 <button disabled={!value} onClick={()=>record('answer')}><Check size={18}/>{t('التالي','Next')}</button></div></>}
 </>
}