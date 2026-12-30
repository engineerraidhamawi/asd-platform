'use client'
import {useEffect,useRef,useState} from 'react'
import {Volume2,RotateCcw} from 'lucide-react'
import {prompts,options,domains} from '@/lib/remote'
export default function Activity({i,n,value,select,quiet=false,trace}:{trace?:(event:"start"|"end"|"cancel")=>void,quiet?:boolean,i:number,n:number,value:string,select:(x:string)=>void}){
 const t=(a:string,b:string)=>i?b:a
 const [hidden,hide]=useState(false),[notice,say]=useState('')
 const canvas=useRef<HTMLCanvasElement>(null)
 const utterance=useRef<SpeechSynthesisUtterance|null>(null)
 useEffect(()=>()=>{if(utterance.current)window.speechSynthesis?.cancel()},[quiet,i])
 function speak(){
 const voice=window.speechSynthesis
 if(!voice)return say(t('الصوت غير متاح','Speech unavailable'))
 const chosen=voice.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(i?'en':'ar'))
 if(!chosen)return say(t('لا يوجد صوت عربي محلي. اقرأ السؤال بصوتك.','No local English voice. Read the prompt aloud.'))
 voice.cancel()
 const text=new SpeechSynthesisUtterance(prompts.student[n][i]);text.voice=chosen;text.lang=chosen.lang;text.rate=.85
 utterance.current=text;text.onerror=()=>say(t('اقرأ التعليمات بصوتك','Read the prompt aloud'));voice.speak(text)
 }
 return <div className="tyactivity">
 <div className="tyline"><small>{domains[n][i]}</small>{!quiet&&<button type="button" className="tyquiet" onClick={speak}><Volume2 size={16} style={{display:'inline'}}/> {t('استمع','Listen')}</button>}</div>
 {notice&&<p role="status">{notice}</p>}
 {n===3&&<div className="typattern" dir="ltr">● ■ ● ?</div>}
 {n===6&&!hidden&&<div><div className="typattern" dir="ltr">🐟 🚗 🌻</div><button onClick={()=>hide(true)}>{t('إخفاء الصور','Hide pictures')}</button></div>}
 {n===7&&<div className="typattern">🔴</div>}
 {n===8&&<p>{t('للمشرف: أشر إلى الأرنب دون تسميته.','Adult: point to the rabbit without naming it.')}</p>}
 {n===11&&<div style={{position:'relative',background:'#eef9f8',borderRadius:18}}>
 <svg viewBox="0 0 480 125" width="100%" aria-hidden="true"><path d="M28 66 Q120 -33 240 65 T450 65" fill="none" stroke="#719aab" strokeWidth="6" strokeDasharray="9 9"/><circle cx="28" cy="66" r="13" fill="#08786b"/><circle cx="450" cy="65" r="13" fill="#d48622"/></svg>
 <canvas aria-label={t('مسار تجريبي لا يُحفظ','Practice path, not stored')} ref={canvas} width="960" height="250" style={{position:'absolute',inset:0,width:'100%',height:'100%',touchAction:'none'}}
 onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))trace?.('end')}}
 onPointerCancel={()=>trace?.('cancel')}
 onPointerDown={e=>{trace?.('start');const el=e.currentTarget,ctx=el.getContext('2d')!;el.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(e.nativeEvent.offsetX*960/el.clientWidth,e.nativeEvent.offsetY*250/el.clientHeight)}}
 onPointerMove={e=>{const el=e.currentTarget;if(!el.hasPointerCapture(e.pointerId))return;const ctx=el.getContext('2d')!;ctx.lineWidth=9;ctx.lineCap='round';ctx.strokeStyle='#08786b';ctx.lineTo(e.nativeEvent.offsetX*960/el.clientWidth,e.nativeEvent.offsetY*250/el.clientHeight);ctx.stroke()}}/>
 <button type="button" style={{position:'relative'}} className="tyquiet" onClick={()=>canvas.current?.getContext('2d')?.clearRect(0,0,960,250)}><RotateCcw size={14} style={{display:'inline'}}/> {t('مسح المسار','Clear path')}</button>
 <small>{t('الرسم للتدريب فقط ولا يُحفظ','Practice only. Drawing is not stored.')}</small></div>}
 {(n!==6||hidden)&&<div className="tygrid">{options[n].map(x=><button type="button" key={x} className="tychoice" aria-pressed={x===value} onClick={()=>select(x)}>{x}</button>)}</div>}
 </div>
}