import {options} from './remote'
export const sampleAnswers=options.map((a,n)=>({value:a[[1,0,2,2,1,1,0,1,1,2,0,0][n]],attempts:n===3?2:1,seconds:n+3,help:n===3?'hint':'none'}))
export const samplePrior=sampleAnswers.map((a,j)=>({...a,seconds:j+5}))
export const fixedTargets=['🍎','📘','🙂','■','💧','⭐','🚗','🔵',null,'💧',null,null]
export const sampleFacts=sampleAnswers.flatMap((a,j)=>fixedTargets[j]?[{
 j,seconds:a.seconds,previous:samplePrior[j].seconds,choices:a.attempts,help:a.help,match:fixedTargets[j]===a.value
}]:[])
export function validPlans(value:unknown):value is number[]{
 return Array.isArray(value)&&value.length===sampleFacts.length&&sampleFacts.every((r,k)=>
 Number.isInteger(value[k])&&value[k]>=0&&value[k]<=(r.help==='none'?1:2))
}
