'use client'
import {useEffect,useRef,useState} from 'react'
import {Mic,Video,Pause,Play,Square,Flag,Trash2,LockKeyhole,ShieldCheck,ArrowUpRight} from 'lucide-react'
import {domains,prompts,options} from '@/lib/remote'
import Activity from '@/components/asd/Activity'
import '@/components/asd/remote.css'
import './studio.css'

type Mark={time:number,n:number,text:string}
type Clip={bytes:ArrayBuffer,iv:Uint8Array<ArrayBuffer>,type:string,marks:Mark[],at:number,video:boolean}
const clock=(s:number)=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':')
export default function Studio(){
 const [ar,toggle]=useState(true),i=ar?0:1,t=(a:string,b:string)=>ar?a:b
 const [n,setN]=useState(0),[choice,setChoice]=useState(''),[mode,setMode]=useState(true),[agree,consent]=useState(false)
 const [phase,set]=useState<'idle'|'starting'|'live'|'paused'|'saving'>('idle')
 const [clips,save]=useState<Clip[]>([]),[url,play]=useState(''),[current,pick]=useState<Clip>(),[time,tick]=useState(0),[error,say]=useState('')
 const canvas=useRef<HTMLCanvasElement>(null),player=useRef<HTMLVideoElement>(null),rec=useRef<MediaRecorder|null>(null)
 const cleanup=useRef(()=>{}),key=useRef<CryptoKey|null>(null),title=useRef(''),frame=useRef(''),marks=useRef<Mark[]>([]),[events,show]=useState<Mark[]>([])
 const active=phase==='live',idle=phase==='idle',paused=phase==='paused'
 const cursor=useRef(0),started=useRef(0),alive=useRef(true),generation=useRef(0)
 title.current=domains[n][i];frame.current=choice||options[n][0]
 useEffect(()=>{alive.current=true;const stop=()=>{generation.current++;cleanup.current();key.current=null;save([]);play('');pick(undefined);set('idle');consent(false);show([]);tick(0)}
 window.addEventListener('pagehide',stop)
 return ()=>{alive.current=false;generation.current++;cleanup.current();window.removeEventListener('pagehide',stop)}},[])
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
 const elapsed=()=>Math.min(60,cursor.current+(rec.current?.state==='recording'?(performance.now()-started.current)/1000:0))
 function mark(text:string,index=n){
 if(!active)return
 marks.current=[...marks.current,{time:elapsed(),n:index,text}].slice(-100)
 show(marks.current)
 }
 function end(){
 const r=rec.current
 if(!r||r.state==='inactive')return
 cursor.current=elapsed();tick(cursor.current);set('saving');r.stop()
 }
 async function view(c:Clip){
 if(!key.current)return
 const token=++generation.current
 try{
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:c.iv},key.current,c.bytes)
 if(token!==generation.current)return
 play(URL.createObjectURL(new Blob([raw],{type:c.type})));pick(c);show(c.marks)
 }catch{say(t('تعذّر فتح المقطع','Playback unavailable'))}
 }
 async function begin(){
 if(!idle||!agree||clips.length>=5)return
 const token=++generation.current
 set('starting');say('');pick(undefined);play('');show([]);tick(0)
 const stream=new MediaStream()
 let audio:AudioContext|undefined,timer=0
 const release=()=>{clearInterval(timer);stream.getTracks().forEach(x=>x.stop());if(audio&&audio.state!=='closed')void audio.close();rec.current=null}
 cleanup.current=release
 try{
 const c=canvas.current!,ctx=c.getContext('2d')!
 audio=new AudioContext()
 const dest=audio.createMediaStreamDestination(),osc=audio.createOscillator(),gain=audio.createGain()
 gain.gain.value=.025;osc.frequency.value=330;osc.connect(gain);gain.connect(dest);osc.start()
 stream.addTrack(dest.stream.getAudioTracks()[0])
 if(mode)stream.addTrack(c.captureStream(12).getVideoTracks()[0])
 await audio.resume()
 if(!key.current)key.current=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 if(token!==generation.current){release();return}
 const r=new MediaRecorder(stream,{videoBitsPerSecond:650000,audioBitsPerSecond:48000})
 rec.current=r;const parts:Blob[]=[]
 r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 r.onerror=()=>{generation.current++;release();set('idle');say(t('تعذر التسجيل','Recording failed'))}
 r.onstop=async()=>{
 if(!alive.current||token!==generation.current)return
 release()
 try{
 const type=parts[0]?.type||r.mimeType,raw=await new Blob(parts).arrayBuffer()
 if(!raw.byteLength||!key.current)throw Error()
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key.current,raw)
 if(token!==generation.current)return
 const clip={bytes,iv,type,marks:marks.current,at:Date.now(),video:mode}
 save(prev=>[clip,...prev]);await view(clip)
 }catch{say(t('تعذر حفظ العينة','Unable to save sample'))}
 finally{if(alive.current)set('idle')}
 }
 cursor.current=0;marks.current=[{time:0,n,text:title.current}];show(marks.current)
 started.current=performance.now();r.start();set('live')
 timer=window.setInterval(()=>{
 if(r.state!=='recording')return
 const sec=elapsed();tick(sec)
 ctx.fillStyle='#102f45';ctx.fillRect(0,0,720,360)
 ctx.textAlign='center';ctx.fillStyle='#98eee1';ctx.font='bold 20px Arial'
 ctx.fillText('TAYFA   /   SIMULATION     '+clock(sec),360,45)
 ctx.font='104px Arial';ctx.fillText(frame.current,360,182)
 ctx.font='bold 27px Arial';ctx.fillStyle='white';ctx.fillText(title.current,360,246)
 ctx.fillStyle='#56dbbf';ctx.fillRect(100,300,520*sec/60,6)
 if(sec>=60)end()
 },85)
 }catch{release();set('idle');say(t('استخدم متصفحاً حديثاً يدعم التسجيل والتشفير.','Use a browser with media recording and encryption support.'))}
 }
 function changePause(){
 const r=rec.current;if(!r)return
 if(active){cursor.current=elapsed();r.pause();set('paused')}
 else if(paused){started.current=performance.now();r.resume();set('live')}
 }
 function choose(k:number){if(paused||(!idle&&!active))return;setN(k);setChoice('');mark(domains[k][i],k)}
 return <main className="studio" dir={ar?'rtl':'ltr'}>
 <header><img src="/tayfa-reverse.svg" width="104" alt="TAYFA"/><b>{t('استوديو طيفا','Tayfa Studio')}</b>
 <button onClick={()=>toggle(!ar)}>{ar?'EN':'عربي'}</button>
 <a href="/remote-demo">{t('التقييم عن بُعد','Remote review')} <ArrowUpRight size={16}/></a></header>
 <div className="stnote"><ShieldCheck size={20}/>{t('محاكاة فقط · نسجّل رسومات النشاط ونغمة اختبار. الكاميرا والميكروفون والرفع السحابي معطّلة.','Simulation only · Records activity graphics and a test tone. Camera, microphone and uploads are disabled.')}</div>
 <div className="studioGrid">
 <section className="stpanel"><h2>{t('مكتبة الأنشطة','Activity library')} <small>12</small></h2>
 <div className="stmenu">{domains.map((d,k)=><button key={k} aria-pressed={k===n} disabled={paused} onClick={()=>choose(k)}><small>{String(k+1).padStart(2,'0')}</small>{d[i]}</button>)}</div></section>
 <div><section className="tyr"><fieldset disabled={paused||phase==='saving'}><h3>{prompts.student[n][i]}</h3>
 <Activity key={n} n={n} i={i} value={choice} select={x=>{setChoice(x);mark(x)}}/>
 <div className="tyline"><button className="tyquiet" disabled={!n} onClick={()=>choose(n-1)}>{t('السابق','Previous')}</button>
 <bdi>{n+1} / 12</bdi><button onClick={()=>choose((n+1)%12)}>{t('التالي','Next')}</button></div>
 </fieldset></section>
 <section className="stpanel"><h2>{t('خط الملاحظات الزمني','Observation timeline')} <small>{events.length}</small></h2>
 <div className="stmarks">{!events.length&&<p>{t('ابدأ التسجيل ثم اختر صورة أو أضف علامة.','Start recording, then select an image or add a marker.')}</p>}
 {events.map((m,k)=><button key={k} disabled={!url} onClick={()=>{const v=player.current;if(v){v.currentTime=m.time;void v.play().catch(()=>say(t('اضغط تشغيل','Press play')))}}}><bdi>{clock(m.time)}</bdi> · {domains[m.n][i]} · {m.text}</button>)}</div></section></div>
 <div><section className="stpanel"><h2>{t('غرفة التسجيل','Recording room')} <bdi>{clock(time)} / 01:00</bdi></h2>
 <div className="stpreview">
 <canvas width="720" height="360" ref={canvas} hidden={!mode||idle}/>
 {url&&<video controls playsInline ref={player} src={url} data-testid="clip" style={{height:current?.video?'auto':60}}/>}
 {!url&&(idle||!mode)&&<div>{mode?<Video/>:<Mic/>}{t('عينة تجريبية','Synthetic sample')}</div>}</div>
 <div className="stcontrols"><button aria-pressed={mode} disabled={!idle} onClick={()=>setMode(true)}><Video size={16}/>{t('صوت وصورة','Video + audio')}</button>
 <button aria-pressed={!mode} disabled={!idle} onClick={()=>setMode(false)}><Mic size={16}/>{t('صوت','Audio')}</button></div>
 {idle&&<label><input type="checkbox" checked={agree} onChange={e=>consent(e.target.checked)}/> {t('أوافق على إنشاء عينة تجريبية في هذه الصفحة','Create a synthetic sample on this page')}</label>}
 <div className="stcontrols">{idle?<button className="stprimary" disabled={!agree||clips.length>=5} onClick={begin}><span className="stdot"/>{t('بدء التسجيل','Record sample')}</button>:<>
 <button disabled={!active&&!paused} onClick={changePause}>{paused?<Play size={16}/>:<Pause size={16}/>}{paused?t('متابعة','Resume'):t('وقفة','Pause')}</button>
 <button disabled={!active} onClick={()=>mark(t('للمراجعة','Review'))}><Flag size={16}/>{t('علامة','Mark')}</button>
 <button disabled={!active&&!paused} onClick={end}><Square size={14}/>{t('إنهاء','Stop')}</button></>}</div>
 {error&&<p role="alert">{error}</p>}</section>
 <section className="stpanel"><h2>{t('مقاطع الجلسة','Session clips')} <small>{clips.length} / 5</small></h2>
 <p><LockKeyhole size={15}/> {t('مشفّرة في الذاكرة فقط. تُمسح عند مغادرة الصفحة أو تحديثها.','Encrypted in memory. Leaving or refreshing clears the clips.')}</p>
 {clips.map((c,k)=><div key={c.at} className="stcontrols"><button disabled={!idle} onClick={()=>view(c)}>{c.video?<Video size={15}/>:<Mic size={15}/>} {new Date(c.at).toLocaleTimeString()} · {c.marks.length}</button>
 <button disabled={!idle} aria-label={t('حذف العينة','Delete sample')} onClick={()=>{generation.current++;save(clips.filter(x=>x!==c));if(current===c){play('');pick(undefined);show([]);tick(0)}}}><Trash2 size={16}/></button></div>)}</section></div>
 </div></main>
}