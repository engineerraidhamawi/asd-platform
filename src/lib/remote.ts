export type Role='doctor'|'patient'|'student'|'school'
export type Answer={value:string,seconds?:number,attempts?:number,help?:string}
export type Track={band?:string,quiet?:boolean,pending?:Answer,answers:Answer[],submitted?:string,supervised?:string}
export type Goal={
 title:string,exercise:number,weekly:number,trials:number,baseline:number,target:number,due:string,
 shared:boolean,closed:boolean,created:string,
 reviews:{at:string,value:number,note:string,next:string}[]
}
export type SharedGoal=Pick<Goal,'title'|'exercise'|'weekly'|'trials'|'target'|'due'>
export function riyadhDay(now:string){
 return new Date(Date.parse(now)+10800000).toISOString().slice(0,10)
}
const inRange=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=min&&x<=max
function dueDate(x:unknown,now:string):x is string{
 return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x&&x>=riyadhDay(now)
}
function updateGoals(s:State,b:Record<string,unknown>,now:string):State|null{
 const goals=s.goals??=[]
 const {title,exercise,weekly,trials,baseline,target,due,index,op,value,note}=b
 if(op==='goal'){
  if(goals.length>=50||typeof title!=='string'||!title.trim()||title.length>240||
    !inRange(exercise,0,options.length-1)||!inRange(weekly,1,7)||!inRange(trials,1,100)||
    !inRange(baseline,0,trials)||!inRange(target,baseline+1,trials)||!dueDate(due,now))return null
  goals.push({title:title.trim(),exercise,weekly,trials,baseline,target,due,created:now,shared:false,closed:false,reviews:[]})
  return s
 }
 if(!inRange(index,0,goals.length-1))return null
 const g=goals[index]
 if(g.closed)return null
 if(op==='shareGoal'){
  if(!s.release||g.shared||b.confirmed!==true||goals.some(x=>x.shared&&x.exercise===g.exercise))return null
  g.shared=true
 }else if(op==='hideGoal'&&g.shared)g.shared=false
 else if(op==='followup'){
  if(!inRange(value,0,g.trials)||typeof note!=='string'||!note.trim()||note.length>1000||g.reviews.length>=200||
    (b.finish!==true&&!dueDate(due,now)))return null
  const next=b.finish===true?'':String(due)
  g.reviews.push({at:now,value,note:note.trim(),next})
  g.shared=false
  if(next)g.due=next
  else g.closed=true
 }else return null
 return s
}
export type Channel='portal'|'whatsapp'|'email'
export type Notice={kind:'published'|'opened'|'acknowledged'|'withdrawn'|'preference',at:string,channel?:Channel}
export type Edition={id:string,version:number,kind:'clinical'|'family',at:string,body:string,plan?:string,activities:number[],goals:(SharedGoal&{baseline?:number,values?:number[],closed?:boolean})[]}
export function edition(s:State,kind:Edition['kind'],at:string):Edition{
 const family=kind==='family'
 return {id:crypto.randomUUID(),kind,at,version:1+(s.editions??[]).filter(e=>e.kind===kind).length,
 body:family?s.release!.summary:s.report!.notes,plan:family?undefined:s.report!.plan,
 activities:family?[...s.release!.activities]:[],
 goals:(s.goals??[]).filter(g=>!family||g.shared&&!g.closed).map(g=>({
 title:g.title,exercise:g.exercise,weekly:g.weekly,due:g.due,target:g.target,trials:g.trials,
 ...(!family?{baseline:g.baseline,values:g.reviews.map(r=>r.value),closed:g.closed}:{})
 }))}
}
function issue(s:State,kind:Edition['kind'],at:string){
 const e=edition(s,kind,at)
 s.editions=[...(s.editions??[]),e]
 if(kind==='family')s.familyEdition=e.id
 return s
}
export const modalities=[['التواصل','Communication'],['استجابة صوتية','Audio response'],['اختيار بصري','Visual selection'],['حركة','Movement']]
export type Evidence={at:string,activity:number,mode:number,seconds:number,note:string}
export type State={evidence?:Evidence[],editions?:Edition[],familyEdition?:string,channel?:Channel,opened?:string,ack?:string,history?:Notice[],goals?:Goal[],sharedGoals?:SharedGoal[],schedule?:{exercise:number,weekly:number}[],patient:Track,student?:Track,school?:Track,consent?:string,closed?:string,reviewed?:boolean,draft?:{notes:string,plan:string,date:string},release?:{summary:string,activities:number[],date:string},practice?:number[],report?:{notes:string,plan:string,date:string}}
export type Row={profileKey?:string,appointments?:string[],id:string,revision:number,createdAt:string,label:string,state:State}
export const roles:Role[]=['doctor','patient','student','school']
export const tracks=['patient','student','school'] as const
export const names={doctor:['الأخصائي','Specialist'],patient:['ولي الأمر','Guardian'],student:['الطالب','Student'],school:['المدرسة','School']}
export const prompts={
patient:[
 ['ما أبرز مراحل النمو التي تتذكرها؟','What developmental milestones do you recall?'],
 ['كيف يطلب الطفل ما يحتاجه؟','How does the child ask for what they need?'],
 ['صف تفاعله مع الآخرين أثناء اللعب.','Describe interactions during play.'],
 ['كيف يتعامل مع تغيير الروتين؟','How does the child respond to changes in routine?'],
 ['ما الأصوات أو الملامس التي يفضلها أو يتجنبها؟','Which sounds or textures are preferred or avoided?'],
 ['ما نقاط قوته وما الدعم الذي تراه مفيداً؟','What are the child’s strengths and what support helps?']],
school:[
 ['صف المشاركة في نشاط جماعي محدد.','Describe participation in a particular group activity.'],
 ['كيف يتواصل الطالب في الصف؟','How does the student communicate in class?'],
 ['ماذا لاحظت عند الانتقال بين الأنشطة؟','What did you observe during a transition?'],
 ['صف الدعم الذي ساعد الطالب ومتى استخدمته.','Describe a helpful support and when you used it.']],
student:[
 ['اختر الصورة المطابقة  🍎','Choose the matching picture  🍎'],
 ['اختر الكتاب','Select the book'],
 ['أي وجه يبدو سعيداً؟','Which face looks happy?'],
 ['ما الشكل التالي؟','Which shape comes next?'],
 ['ماذا تختار لتطلب الماء؟','What would you choose to ask for water?'],
 ['المس النجمة أو أشر إليها','Touch or point to the star'],
 ['تذكّر الصور. بعد إخفائها اختر الصورة الوسطى.','Remember the pictures. When hidden, choose the middle one.'],
 ['اختر الشكل الذي يشبه العينة في الشكل لا اللون.','Match the sample by shape, ignoring color.'],
 ['أشر إلى الصورة التي يشير إليها المشرف.','Point to the picture the adult is pointing to.'],
 ['ما الذي نحتاجه أولاً لغسل اليدين؟','What do we need first to wash our hands?'],
 ['اختر المكان الذي تفضله للاستراحة.','Choose where you would like to take a break.'],
 ['تتبّع المسار بإصبعك ثم اختر كيف كان النشاط.','Trace the path with your finger, then say how it felt.']]
}
export const domains=[
 ['المطابقة البصرية','Visual matching'],['فهم التعليمات','Following instructions'],['التعبير المصوّر','Illustrated expressions'],['التسلسل','Patterns'],['طلب الاحتياجات','Requesting'],['الانتباه البصري','Visual attention'],['الذاكرة','Memory'],['تغيير قاعدة التصنيف','Rule switching'],['الانتباه المشترك','Shared attention'],['مهارات الحياة اليومية','Daily living'],['التفضيلات الحسية','Sensory preferences'],['التآزر الحركي','Motor coordination']]
export const options=[['🍐','🍎','🍌'],['📘','🚗','🍃'],['😢','😐','🙂'],['▲','●','■'],['🥛','💧','🥣'],['🌙','⭐','☀️'],['🚗','🌻','🐟'],['🟥','🔵','🟩'],['🐱','🐰','🐶'],['🧸','🚲','💧'],['🌳','🏠','🎧'],['🙂','😐','🙁']]
export function visible(s:State,role:Role):State{
 if(role==='doctor'){
 const copy=structuredClone(s)
 if(copy.student)delete copy.student.pending
 for(const k of tracks){const part=copy[k];if(part&&!part.submitted)part.answers=part.answers.map(()=>({value:''}))}
 return copy
 }
 const result:State={patient:{answers:[]},consent:s.consent,closed:s.closed}
 const shared=s.consent&&!s.closed&&s.report&&s.release?s.goals?.filter(g=>g.shared&&!g.closed)??[]:[]
 if(role==='patient'){
   if(shared.length)result.sharedGoals=shared.map(({title,exercise,weekly,trials,target,due})=>({title,exercise,weekly,trials,target,due}))
   result.patient=s.patient
   if(s.consent&&!s.closed){
    result.channel=s.channel
    if(s.report&&s.release&&s.opened&&s.familyEdition){
     result.familyEdition=s.familyEdition
     result.editions=s.editions?.filter(e=>e.kind==='family'&&e.id===s.familyEdition)
    }
    if(s.release){result.opened=s.opened;result.ack=s.ack}
   }
   if(s.report)result.reviewed=true
   if(s.report&&s.release&&s.consent&&!s.closed)result.release=s.release
   for(const k of ['student','school'] as const)if(s[k])result[k]={answers:[],submitted:s[k]?.submitted}
 }else if(s.consent&&!s.closed){
   const track=s[role]
   result[role]=track?.submitted?{answers:[],submitted:track.submitted}:track
   if(role==='student'&&s.report&&s.release){
     result.practice=Array.from(new Set([...s.release.activities,...shared.map(g=>g.exercise)]))
     if(shared.length)result.schedule=shared.map(({exercise,weekly})=>({exercise,weekly}))
   }
 }
 return result
}
export function ready(s:State){return !!s.consent&&!s.closed&&tracks.every(k=>!s[k]||s[k]?.submitted)}
export function change(old:State,role:Role,input:Record<string,unknown>,now:string):State|null{
 const s=structuredClone(old),op=input.op
 const valid=(v:unknown):v is string=>typeof v==='string'&&!!v.trim()&&v.length<=1500
 if(s.closed)return null
 if(op==='evidence'){
  const {activity,mode,seconds,note}=input
  if(role!=='doctor'||!s.consent||!s.student?.submitted||!inRange(activity,0,options.length-1)||
    !inRange(mode,0,modalities.length-1)||!inRange(seconds,0,86400)||!valid(note)||note.length>400||
    (s.evidence?.length??0)>=100)return null
  s.evidence=[...(s.evidence??[]),{at:now,activity,mode,seconds,note:note.trim()}]
  return s
 }
 const log=(event:Notice)=>{s.history=[...(s.history??[]),event].slice(-60)}
 if(role==='patient'&&s.consent){
   if(op==='preference'){
    const c=input.channel
    if((c!=='portal'&&c!=='whatsapp'&&c!=='email')||c===(s.channel??'portal')||(c!=='portal'&&input.optIn!==true))return null
    s.channel=c;log({kind:'preference',at:now,channel:c});return s
   }
   if(s.report&&s.release&&input.releaseDate===s.release.date){
    if(op==='opened'&&!s.opened){s.opened=now;log({kind:'opened',at:now});return s}
    if(op==='acknowledge'&&s.opened&&!s.ack){s.ack=now;log({kind:'acknowledged',at:now});return s}
   }
 }
 if(s.report){
   if(role!=='doctor'||!s.consent)return null
   if(op==='unpublish'&&s.release){log({kind:"withdrawn",at:now});delete s.ack;delete s.opened;delete s.familyEdition;delete s.release;s.goals?.forEach(g=>{g.shared=false});return s}
   if(op==='issueClinical'&&input.confirmed===true){
    const last=s.editions?.filter(e=>e.kind==='clinical').at(-1)
    if(last&&JSON.stringify(last.goals)===JSON.stringify(edition(s,'clinical',now).goals))return null
    return issue(s,'clinical',now)
   }
   if(op==='goal'||op==='shareGoal'||op==='hideGoal'||op==='followup'){
    const wasShared=typeof input.index==='number'&&s.goals?.[input.index]?.shared
    if(!updateGoals(s,input,now))return null
    if(s.release&&(op==='shareGoal'||op==='hideGoal'||op==='followup'&&wasShared))return issue(s,'family',now)
    return s
   }
   if(op!=='publish'||s.release||input.confirmed!==true||!valid(input.summary))return null
   const ids=input.activities
   if(!Array.isArray(ids)||ids.length>12||new Set(ids).size!==ids.length||
      (ids.length&&!s.student?.submitted)||ids.some(n=>!Number.isInteger(n)||n<0||n>=options.length))return null
   log({kind:'published',at:now})
   return issue({...s,release:{summary:input.summary.trim(),activities:ids,date:now}},'family',now)
 }
 if(op==='close'&&(role==='doctor'||role==='patient'))return {...s,closed:now}
 if(role==='doctor'){
   if((op==='draft'||op==='review')&&ready(s)&&valid(input.notes)&&valid(input.plan)){
     const record={notes:input.notes.trim(),plan:input.plan.trim(),date:now}
     if(op==='draft')return {...s,draft:record}
     delete s.draft
     return issue({...s,report:record},'clinical',now)
   }
   return null
 }
 const track=s[role]
 if(!track||track.submitted)return null
 if(!s.consent)return role==='patient'&&op==='consent'&&input.agree===true?{...s,consent:now}:null
 if(role==='student'&&!track.supervised){
   if(op!=='supervise'||input.agree!==true)return null
   const band=input.band??'7-10'
   if(typeof band!=='string'||!['4-6','7-10','11+','custom'].includes(band))return null
   track.band=band;track.quiet=input.quiet===true;track.supervised=now;return s
 }
 const n=track.answers.length
 if(op==='submit'&&n===prompts[role].length){track.submitted=now;return s}
 if(op==='back'&&n){track.answers.pop();delete track.pending;return s}
 const saving=role==='student'&&op==='checkpoint'
 if(saving&&input.index===n&&n<options.length&&typeof input.quiet==='boolean')track.quiet=input.quiet
 if((op!=='answer'&&!saving)||input.index!==n||n>=prompts[role].length||!valid(input.value))return null
 if(role==='student'){
   const {value,seconds,attempts,help}=input
   if(![...options[n],saving?'empty':'skip'].includes(value)||typeof seconds!=='number'||!Number.isSafeInteger(seconds)||seconds<0||seconds>86400||typeof attempts!=='number'||!Number.isInteger(attempts)||attempts<0||attempts>999||(!attempts&&value!=='skip'&&value!=='empty')||typeof help!=='string'||!['none','hint','assisted'].includes(help))return null
   if(saving){track.pending={value,seconds,attempts,help};return s}
   delete track.pending
   track.answers.push({value,seconds,attempts,help})
 }else track.answers.push({value:input.value.trim()})
 return s
}