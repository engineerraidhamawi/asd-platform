import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {scope} from '@/lib/intake'

const fail=(status=400)=>NextResponse.json({error:'Care record unavailable'},{status})
const identity=(req:NextRequest)=>({role:req.headers.get('x-user-role')||'',userId:req.headers.get('x-user-id')||''})
const clean=(s:unknown)=>typeof s==='string'?s.trim():''
const family=['observation','priority','message','done']
const clinical=['publication','strength','note','goal','skill','achievement','appointment','activity','message','cancel']
const categories=['communication','social','daily','motor']
const levels=['assisted','practice','independent']

export async function GET(req:NextRequest){
  const {role,userId}=identity(req)
  const patientId=req.nextUrl.searchParams.get('patientId')
  if(!patientId||!userId||!['doctor','patient'].includes(role))return fail(403)
  const row=await db.patient.findFirst({where:{id:patientId,...scope(role,userId)},select:{
    parentId:true,createdById:true,
    entries:{where:role==='patient'?{kind:{not:'note'}}:{},orderBy:[{createdAt:'desc'},{id:'desc'}],
      select:{id:true,kind:true,body:true,category:true,level:true,day:true,ref:true,createdAt:true,source:true}}
  }})
  if(!row)return fail(404)
  return NextResponse.json({connected:!!row.parentId&&!!row.createdById,entries:row.entries},{headers:{'Cache-Control':'private, no-store'}})
}

export async function POST(req:NextRequest){
  const {role,userId}=identity(req)
  const b=await req.json().catch(()=>null)
  const patientId=clean(b?.patientId),kind=clean(b?.kind),body=clean(b?.body),day=clean(b?.day)
  const category=clean(b?.category),level=clean(b?.level),ref=clean(b?.ref)
  if(!userId||!(role==='doctor'?clinical:role==='patient'?family:[]).includes(kind))return fail(403)
  if(!patientId||body.length>2000||category.length>32||level.length>24||ref.length>100)return fail()
  if(!['done','cancel','skill'].includes(kind)&&!body)return fail()
  if(kind==='skill'&&(!categories.includes(category)||!levels.includes(level)))return fail()
  if(kind==='goal'&&!['planned','practice','achieved'].includes(level))return fail()
  if(kind==='observation'&&!['communication','sleep','play','other'].includes(category))return fail()
  if(['appointment','activity','skill','achievement'].includes(kind)&&!day)return fail()
  if(day&&(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day))return fail()
  if(kind==='appointment'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(level))return fail()
  if(kind==='activity'&&(!/^\d{1,3}$/.test(level)||Number(level)<1||Number(level)>240))return fail()
  if((kind==='done'||kind==='cancel')&&!ref)return fail()
  const id=await db.$transaction(async tx=>{
    const patient=await tx.patient.findFirst({where:{id:patientId,...scope(role,userId)},select:{parentId:true,createdById:true}})
    if(!patient||kind==='message'&&(!patient.parentId||!patient.createdById))return null
    if(ref){
      const target=await tx.careEntry.findFirst({where:{id:ref,patientId},select:{kind:true}})
      if(!target||!(kind==='done'&&target.kind==='activity'||kind==='cancel'&&['activity','appointment'].includes(target.kind)||kind==='goal'&&target.kind==='goal'))return null
    }
    const item=await tx.careEntry.create({data:{patientId,authorId:userId,source:role,kind,body,category,level,day,ref}})
    await tx.auditLog.create({data:{action:'CARE_'+kind.toUpperCase(),userId,target:patientId}})
    return item.id
  })
  return id?NextResponse.json({id},{status:201}):fail(404)
}

// Never infer guardianship from a name, email or an existing appointment.
export async function PATCH(req:NextRequest){
  const {role,userId}=identity(req)
  if(role!=='admin'||!userId)return fail(403)
  const b=await req.json().catch(()=>null)
  const patientId=clean(b?.patientId),parentId=clean(b?.parentId),createdById=clean(b?.doctorId)
  if(!patientId||!parentId||!createdById||b?.verified!==true)return fail()
  const linked=await db.$transaction(async tx=>{
    const count=await tx.user.count({where:{OR:[{id:createdById,role:'doctor'},{id:parentId,role:'patient'}]}})
    if(count!==2)return false
    const result=await tx.patient.updateMany({where:{id:patientId,AND:[
      {OR:[{parentId:null},{parentId}]},{OR:[{createdById:null},{createdById},{createdById:userId}]}]},data:{createdById,parentId}})
    if(!result.count)return false
    await tx.auditLog.create({data:{action:'CARE_LINK_VERIFIED',target:patientId,userId,details:JSON.stringify({parentId,createdById})}})
    return true
  })
  return linked?NextResponse.json({ok:true}):fail(409)
}
