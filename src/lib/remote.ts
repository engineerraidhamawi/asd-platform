export type Role='doctor'|'patient'|'student'|'school'
export type Answer={value:string,seconds?:number,attempts?:number,help?:string}
export type Track={answers:Answer[],submitted?:string,supervised?:string}
export type State={patient:Track,student?:Track,school?:Track,consent?:string,closed?:string,reviewed?:boolean,draft?:{notes:string,plan:string,date:string},release?:{summary:string,activities:number[],date:string},practice?:number[],report?:{notes:string,plan:string,date:string}}
export type Row={id:string,revision:number,createdAt:string,label:string,state:State}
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
 for(const k of tracks){const part=copy[k];if(part&&!part.submitted)part.answers=part.answers.map(()=>({value:''}))}
 return copy
 }
 const result:State={patient:{answers:[]},consent:s.consent,closed:s.closed}
 if(role==='patient'){
   result.patient=s.patient
   if(s.report)result.reviewed=true
   if(s.report&&s.release&&s.consent&&!s.closed)result.release=s.release
   for(const k of ['student','school'] as const)if(s[k])result[k]={answers:[],submitted:s[k]?.submitted}
 }else if(s.consent&&!s.closed){
   const track=s[role]
   result[role]=track?.submitted?{answers:[],submitted:track.submitted}:track
   if(role==='student'&&s.report&&s.release)result.practice=s.release.activities
 }
 return result
}
export function ready(s:State){return !!s.consent&&!s.closed&&tracks.every(k=>!s[k]||s[k]?.submitted)}
export function change(old:State,role:Role,input:Record<string,unknown>,now:string):State|null{
 const s=structuredClone(old),op=input.op
 const valid=(v:unknown):v is string=>typeof v==='string'&&!!v.trim()&&v.length<=1500
 if(s.closed)return null
 if(s.report){
   if(role!=='doctor'||!s.consent)return null
   if(op==='unpublish'&&s.release){delete s.release;return s}
   if(op!=='publish'||s.release||input.confirmed!==true||!valid(input.summary))return null
   const ids=input.activities
   if(!Array.isArray(ids)||ids.length>12||new Set(ids).size!==ids.length||
      (ids.length&&!s.student?.submitted)||ids.some(n=>!Number.isInteger(n)||n<0||n>=options.length))return null
   return {...s,release:{summary:input.summary.trim(),activities:ids,date:now}}
 }
 if(op==='close'&&(role==='doctor'||role==='patient'))return {...s,closed:now}
 if(role==='doctor'){
   if((op==='draft'||op==='review')&&ready(s)&&valid(input.notes)&&valid(input.plan)){
     const record={notes:input.notes.trim(),plan:input.plan.trim(),date:now}
     if(op==='draft')return {...s,draft:record}
     delete s.draft
     return {...s,report:record}
   }
   return null
 }
 const track=s[role]
 if(!track||track.submitted)return null
 if(!s.consent)return role==='patient'&&op==='consent'&&input.agree===true?{...s,consent:now}:null
 if(role==='student'&&!track.supervised){
   if(op!=='supervise'||input.agree!==true)return null
   track.supervised=now;return s
 }
 const n=track.answers.length
 if(op==='submit'&&n===prompts[role].length){track.submitted=now;return s}
 if(op==='back'&&n){track.answers.pop();return s}
 if(op!=='answer'||input.index!==n||n>=prompts[role].length||!valid(input.value))return null
 if(role==='student'){
   const {value,seconds,attempts,help}=input
   if(![...options[n],'skip'].includes(value)||typeof seconds!=='number'||!Number.isSafeInteger(seconds)||seconds<0||seconds>86400||typeof attempts!=='number'||!Number.isInteger(attempts)||attempts<0||attempts>999||(!attempts&&value!=='skip')||typeof help!=='string'||!['none','hint','assisted'].includes(help))return null
   track.answers.push({value,seconds,attempts,help})
 }else track.answers.push({value:input.value.trim()})
 return s
}