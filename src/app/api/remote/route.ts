import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {change,visible,roles,type Role,type State} from '@/lib/remote'
const fail=(status=403)=>NextResponse.json({error:'Unavailable'},{status})
const key={doctor:'specialistId',student:'studentId',school:'schoolId',patient:'guardianId'} as const
const identity=(req:NextRequest)=>({id:req.headers.get('x-user-id')||'',role:req.headers.get('x-user-role') as Role})
function filter(id:string,role:Role){
 return {[key[role]]:id,patient:{createdById:{not:null}}}
}
type RecordRow={patient:{name:string,createdById:string|null,parentId:string|null},specialistId:string,guardianId:string,state:string}
function current(r:RecordRow){return r.patient.createdById===r.specialistId&&(!r.patient.parentId||r.patient.parentId===r.guardianId)}
const select={name:true,createdById:true,parentId:true}
export async function GET(req:NextRequest){
 const {id,role}=identity(req)
 if(!id||!roles.includes(role))return fail()
 const patientId=req.nextUrl.searchParams.get('patientId')
 const list=await db.remoteReview.findMany({where:{...filter(id,role),...(patientId&&role==='doctor'?{patientId}:{})},include:{patient:{select:{...select,entries:{where:{kind:{in:['appointment','cancel']}},select:{id:true,kind:true,day:true,level:true,ref:true}}}}},orderBy:{createdAt:'desc'}})
 const seen=new Set<string>()
 return NextResponse.json(list.filter(current).flatMap(r=>{
 const s:State=JSON.parse(r.state)
 if((role==='student'||role==='school')&&(!s.consent||s.closed))return []
 let appointments:string[]|undefined
 if((role==='doctor'||role==='patient')&&s.consent&&!s.closed&&r.patient.parentId===r.guardianId&&!seen.has(r.patientId)){
  seen.add(r.patientId)
  const canceled=new Set(r.patient.entries.filter(e=>e.kind==='cancel').map(e=>e.ref))
  appointments=r.patient.entries.filter(e=>e.kind==='appointment'&&!canceled.has(e.id))
   .map(e=>e.day+'T'+e.level+':00+03:00').filter(x=>Date.parse(x)>Date.now()).sort()
 }
 return [{profileKey:role==='doctor'?r.patientId:undefined,appointments,id:r.id,revision:r.revision,createdAt:r.createdAt,label:role==='doctor'||role==='patient'?r.patient.name:r.id.slice(-6),state:visible(s,role)}]
 }),{headers:{'Cache-Control':'private, no-store'}})
}
export async function POST(req:NextRequest){
 const {id,role}=identity(req)
 const b=await req.json().catch(()=>null)
 if(!b||!id||!roles.includes(role))return fail()
 return db.$transaction(async tx=>{
 if(b.op==='verify'){
  if(!['doctor','patient'].includes(role)||typeof b.code!=='string'||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(b.code))return fail()
  const records=await tx.remoteReview.findMany({where:{...filter(id,role),state:{contains:b.code}},include:{patient:{select}}})
  for(const record of records){
   if(!current(record))continue
   const s:State=JSON.parse(record.state)
   if(!s.consent||s.closed||!s.report)continue
   const e=s.editions?.find(x=>x.id===b.code)
   if(!e)continue
   if(e.kind==='clinical'&&(role!=='doctor'||s.editions?.filter(x=>x.kind==='clinical').at(-1)?.id!==b.code))continue
   if(e.kind==='family'&&(!s.release||s.familyEdition!==b.code))continue
   await tx.auditLog.create({data:{action:'REMOTE_VERIFY',target:record.id,userId:id}})
   return NextResponse.json({edition:e,reference:record.id.slice(-6)},{headers:{'Cache-Control':'private, no-store'}})
  }
  return fail()
 }
 let target:string
 if(b.op==='assign'){
 if(role!=='doctor'||b.verified!==true||typeof b.patientId!=='string')return fail()
 const child=await tx.patient.findFirst({where:{id:b.patientId,createdById:id},select})
 if(!child)return fail()
 const find=async(field:string,r:string)=>{
 const email=b[field]
 if(typeof email!=='string'||!email.trim()||email.length>254)return null
 return tx.user.findFirst({where:{role:r,email:email.trim()},select:{id:true}})
 }
 const guardian=await find('guardian','patient'),student=await find('student','student'),school=await find('school','school')
 if(!guardian||(child.parentId&&guardian.id!==child.parentId)||(b.student&&!student)||(b.school&&!school))return fail(422)
 const state:State={patient:{answers:[]}}
 if(student)state.student={answers:[]}
 if(school)state.school={answers:[]}
 const row=await tx.remoteReview.create({data:{patientId:b.patientId,specialistId:id,guardianId:guardian.id,studentId:student?.id,schoolId:school?.id,state:JSON.stringify(state)}})
 target=row.id
 }else{
 if(typeof b.id!=='string'||!Number.isSafeInteger(b.revision))return fail(422)
 const row=await tx.remoteReview.findFirst({where:{id:b.id,...filter(id,role)},include:{patient:{select}}})
 if(!row||!current(row))return fail()
 if(row.revision!==b.revision)return fail(409)
 const next=change(JSON.parse(row.state),role,b,new Date().toISOString())
 if(!next)return fail(422)
 const written=await tx.remoteReview.updateMany({where:{id:row.id,revision:row.revision,patient:{createdById:row.specialistId,parentId:row.patient.parentId}},data:{state:JSON.stringify(next),revision:{increment:1}}})
 if(!written.count)return fail(409)
 target=row.id
 }
 await tx.auditLog.create({data:{action:'REMOTE_'+b.op.toUpperCase(),target,userId:id}})
 return NextResponse.json({id:target})
 })
}