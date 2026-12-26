import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
const fail=(status=403)=>NextResponse.json({error:'Training unavailable'},{status})
const who=(r:NextRequest)=>({role:r.headers.get('x-user-role'),uid:r.headers.get('x-user-id')})
const keys=[[1,0],[0,1],[1,1]]
export async function GET(r:NextRequest){
  const {role,uid}=who(r)
  if(!uid||!role||!['admin','doctor','student'].includes(role))return fail()
  const people=role==='admin'?await db.user.findMany({where:{role:{in:['doctor','student']}},select:{id:true,name:true,email:true,role:true}}):[]
  const tasks=await db.trainingTask.findMany({
    where:role==='student'?{learnerId:uid}:role==='doctor'?{tutorId:uid}:{},
    select:{id:true,lesson:true,attempts:true,score:true,feedback:true,passedAt:true,learner:{select:{name:true}},tutor:{select:{name:true}}},
    orderBy:{lesson:'asc'}
  })
  return NextResponse.json({tasks,people})
}
export async function POST(r:NextRequest){
  const {role,uid}=who(r)
  if(!uid)return fail()
  const b=await r.json().catch(()=>null)
  if(role==='admin'){
    const {learnerId,tutorId}=b||{}
    if(typeof learnerId!=='string'||typeof tutorId!=='string')return fail(400)
    const count=await db.user.count({where:{OR:[{id:learnerId,role:'student'},{id:tutorId,role:'doctor'}]}})
    if(count!==2)return fail(400)
    const result=await db.trainingTask.createMany({data:keys.map((_,lesson)=>({learnerId,tutorId,lesson})),skipDuplicates:true})
    return result.count?NextResponse.json(result):fail(409)
  }
  if(typeof b?.id!=='string')return fail()
  const id=b.id
  if(role==='doctor'){
    if(typeof b.feedback!=='string'||!b.feedback.trim()||b.feedback.length>800)return fail(400)
    const res=await db.trainingTask.updateMany({where:{id,tutorId:uid},data:{feedback:b.feedback.trim()}})
    return res.count?NextResponse.json({ok:true}):fail()
  }
  if(role!=='student')return fail()
  const task=await db.trainingTask.findFirst({where:{id,learnerId:uid,passedAt:null}})
  if(!task)return fail()
  const answers=b.answers
  if(!Array.isArray(answers)||answers.length!==2||answers.some(a=>a!==0&&a!==1))return fail(400)
  const score=keys[task.lesson].filter((v,i)=>answers[i]===v).length*50
  const saved=await db.trainingTask.updateMany({where:{id,learnerId:uid,attempts:task.attempts,passedAt:null},data:{attempts:{increment:1},score,passedAt:score===100?new Date():null}})
  return saved.count?NextResponse.json({score}):fail(409)
}