import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {scope} from '@/lib/intake'

function access(req:NextRequest) {
  const userId = req.headers.get('x-user-id') ?? ''
  const role = req.headers.get('x-user-role') ?? ''
  return {userId,role,patient:scope(role,userId)}
}
import {consentAccepted} from '@/lib/intake'
const failure = () => NextResponse.json({error:'Invalid session request'}, {status:400})

export async function POST(req:NextRequest) {
  const {patient,userId} = access(req)
  const {patientId} = await req.json()
  if (typeof patientId !== 'string' || !await db.patient.findFirst({where:{id:patientId,...patient},select:{id:true}})) return failure()
  const session = await db.$transaction(async tx=>{
    const row = await tx.session.create({data:{patientId,status:'pending'}})
    await tx.auditLog.create({data:{userId,action:'SESSION_CREATED',target:row.id}})
    return row
  })
  return NextResponse.json(session,{status:201})
}

export async function PATCH(req:NextRequest) {
  const {patient,userId} = access(req)
  const {sessionId,agreed,autosave} = await req.json()
  if (typeof sessionId !== 'string' || !consentAccepted(agreed)) return failure()
  const saved = await db.$transaction(async tx=>{
    const changed = await tx.session.updateMany({
      where:{id:sessionId,patient,status:'pending',consentedAt:null},
      data:{status:'assessing',consentedAt:new Date()}
    })
    if (changed.count) await tx.auditLog.create({data:{userId,action:autosave===true?'CONSENT_DRAFT_V1':'CONSENT_INTAKE_V1',target:sessionId}})
    return changed.count
  })
  return saved ? NextResponse.json({ok:true}) : failure()
}

export async function GET(req:NextRequest) {
  const {patient,role,userId}=access(req)
  if(role!=='doctor')return NextResponse.json({error:'Forbidden'},{status:403})
  const params=req.nextUrl.searchParams
  const mode=params.get('mode') || 'queue'
  const page=Number(params.get('page') || 0)
  if(!['queue','history','reports','open'].includes(mode)|| !Number.isSafeInteger(page)||page<0||page>100000)return failure()
  const filter=params.get('filter')
  const size=mode==='queue'?8:15
  const reviewed=mode==='reports'?await db.auditLog.findMany({where:{userId,action:'RESPONSES_REVIEWED'},select:{target:true}}):[]
  const ids=reviewed.map(r=>r.target).filter((id):id is string=>!!id)
  const rows=await db.session.findMany({
    where:{patient,...(mode==='history'?{}:mode==='reports'?{status:'completed',...(filter==='review'?{id:{notIn:ids}}:{}),assessments:{some:{type:'questionnaire',rawData:{contains:'"intake-v1"'}}}}:{status:filter==='pending'?'pending':filter==='incomplete'?{notIn:['completed','pending']}:{not:'completed'}})},
    orderBy:[{updatedAt:'desc'},{id:'desc'}],skip:page*size,take:size+1,
    select:{id:true,status:true,updatedAt:true,patientId:true}
  })
  const approvals=await db.auditLog.findMany({
    where:{userId,action:{in:['CONSENT_INTAKE_V1','CONSENT_DRAFT_V1']},target:{in:rows.filter(r=>r.status==='assessing').map(r=>r.id)}},
    select:{target:true}
  })
  const allowed=new Set(approvals.map(a=>a.target))
  return NextResponse.json({more:rows.length>size,rows:rows.slice(0,size).map(row=>({...row,reviewed:ids.includes(row.id),resumable:row.status==='assessing'&&allowed.has(row.id)}))})
}

export async function PUT(req:NextRequest){
  const {patient,role,userId}=access(req)
  const {sessionId}=await req.json()
  if(role!=='doctor'||typeof sessionId!=='string')return failure()
  const row=await db.session.findFirst({where:{id:sessionId,patient,status:'completed',assessments:{some:{type:'questionnaire',rawData:{contains:'"intake-v1"'}}}},select:{id:true}})
  if(!row)return failure()
  const id='review-'+sessionId+'-'+userId
  await db.auditLog.upsert({where:{id},create:{id,userId,target:sessionId,action:'RESPONSES_REVIEWED'},update:{action:'RESPONSES_REVIEWED'}})
  return NextResponse.json({ok:true})
}
