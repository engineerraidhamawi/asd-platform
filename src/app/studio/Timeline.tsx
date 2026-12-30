'use client'
import {useState,type RefObject} from 'react'
import {domains} from '@/lib/remote'
import {Flag,Trash2,Download} from 'lucide-react'
import './multimodal.css'

export const kinds={
 task:['عرض النشاط','Task shown'],cue:['إشارة صوتية تجريبية','Test tone'],
 choice:['اختيار','Selection'],speech:['كلام · رصد يدوي','Speech · manual'],
 gesture:['إشارة · رصد يدوي','Gesture · manual'],card:['بطاقة · رصد يدوي','Card · manual'],
 start:['بدء المسار','Trace start'],end:['نهاية المسار','Trace end'],cancel:['توقّف المسار','Trace interrupted'],
 flag:['علامة للمراجعة','Review flag'],pause:['استراحة','Break'],
}
export type Kind=keyof typeof kinds
export type Mark={time:number,n:number,kind:Kind,text:string}
export type Note={time:number,tag:number}
const tags=[['إعادة التعليمات','Instruction repeated'],['تواصل لفظي','Spoken response'],['تواصل غير لفظي','Nonverbal response'],['مساعدة حركية','Motor assistance'],['مقاطعة','Interruption'],['مراجعة إضافية','Further review']]
const fmt=(n:number)=>n.toFixed(2)+' s'
export function intervals(events:Mark[]){
 let task:Mark|undefined,cue:Mark|undefined,start:Mark|undefined
 return events.map(m=>{
  let from:Mark|undefined
  if(m.kind==='task'){task=m;cue=undefined;start=undefined}
  if(m.kind==='cue')cue=m
  if(m.kind==='pause'){task=undefined;cue=undefined;start=undefined}
  if(m.kind==='choice'){from=task;task=undefined}
  if(['speech','gesture','card'].includes(m.kind)){from=cue;cue=undefined}
  if(m.kind==='start')start=m
  if(m.kind==='end'){from=start;start=undefined}
  if(m.kind==='cancel')start=undefined
  return {...m,delay:from&&from.n===m.n?Math.max(0,m.time-from.time):undefined}
 })
}
type Props={i:number,events:Mark[],length:number,position:number,video:RefObject<HTMLVideoElement|null>,notes:Note[],update:(notes:Note[])=>void,playable:boolean}
export default function Timeline({i,events,length,position,video,notes,update,playable}:Props){
 const t=(a:string,b:string)=>i?b:a
 const [tag,select]=useState(0)
 const elapsed=intervals(events)
 const rows=elapsed.map(m=>({time:m.time,label:domains[m.n][i]+' · '+kinds[m.kind][i]+(m.text?' '+m.text:''),delay:m.delay,index:-1}))
 notes.forEach((n,index)=>rows.push({time:n.time,label:tags[n.tag][i],delay:undefined,index}))
 rows.sort((a,b)=>a.time-b.time)
 const current=rows.filter(r=>r.time<=position+.001).at(-1)
 function seek(time:number){
  if(!video.current||!playable)return
  video.current.pause()
  video.current.currentTime=Math.min(length,time)
 }
 function exportJson(){
  const blob=new Blob([JSON.stringify({version:1,synthetic:true,durationSeconds:length,events:elapsed,annotations:notes.map(x=>({seconds:x.time,tag:tags[x.tag][1]}))},null,2)],{type:'application/json'})
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Tayfa-simulation.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 return <section className="stpanel mmtimeline" data-testid="timeline">
 <h2>{t('المراجعة المتزامنة','Synchronized review')}<bdi dir="ltr">{fmt(position)}</bdi></h2>
 {!events.length?<p>{t('ابدأ عينة ثم اختر صورة أو سجّل استجابة أو تتبّع المسار.','Start a sample, then select an image, mark a response or trace a path.')}</p>:<>
 <div className="mmmetrics">{(['choice','cue','end'] as const).map((kind,j)=>{
 const last=elapsed.filter(m=>m.delay!==undefined&&(kind==='cue'?['speech','card','gesture'].includes(m.kind):m.kind===kind)).at(-1)
 return <div key={kind}>{[t('أول اختيار','First selection'),t('بعد النغمة','After tone'),t('مدة التتبّع','Trace duration')][j]}<strong dir="ltr">{last?.delay===undefined?'—':fmt(last.delay)}</strong></div>})}</div>
 <p>{t('آخر مدة مكتملة لكل نوع. الزمن بين عرض النشاط وأول اختيار لا يقيس الانتباه. الاستجابات للنغمة يحدّدها المشرف.','Latest complete intervals. Time to first selection is not an attention measure. An adult marks responses to the tone.')}</p>
 <div className="mmstrip" dir="ltr">{rows.map((r,j)=><i key={j} style={{left:100*r.time/Math.max(.01,length)+'%',background:r.index>=0?'#bc6518':'#0c8276'}}/>)}<b style={{left:100*Math.min(1,position/Math.max(.01,length))+'%'}}/></div>
 {playable&&<><input aria-label={t('موضع التشغيل','Playhead')} type="range" dir="ltr" min={0} max={length} step={.01} value={Math.min(position,length)} onChange={e=>seek(Number(e.target.value))}/>
 <div className="stcontrols">
 <select aria-label={t('تصنيف الملاحظة','Observation tag')} value={tag} onChange={e=>select(Number(e.target.value))}>{tags.map((x,k)=><option key={k} value={k}>{x[i]}</option>)}</select>
 <button data-testid="annotate" disabled={notes.length>=60} onClick={()=>{const v=video.current;if(v){v.pause();update([...notes,{time:Math.min(length,v.currentTime),tag}])}}}><Flag size={15}/>{t('إضافة ملاحظة','Annotate')}</button>
 <button onClick={exportJson}><Download size={15}/>{t('تصدير السجل','Export log')}</button></div></>}
 <div className="stmarks">{rows.map((r,j)=><div className="mmrow" key={j}>
 <button disabled={!playable} aria-current={current===r?'time':undefined} onClick={()=>seek(r.time)}><bdi dir="ltr">{fmt(r.time)}</bdi>{r.label}{r.delay!==undefined&&<span dir="ltr">+{fmt(r.delay)}</span>}</button>
 {r.index>=0&&<button aria-label={t('حذف الملاحظة','Remove annotation')} onClick={()=>update(notes.filter((_,k)=>k!==r.index))}><Trash2 size={16}/></button>}</div>)}</div>
 {events.length>=100&&<p>{t('بلغ السجل حد ١٠٠ حدث.','Event log reached its limit of 100.')}</p>}</>}
 </section>
}