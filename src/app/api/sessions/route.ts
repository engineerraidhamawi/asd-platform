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
  const {sessionId,agreed} = await req.json()
  if (typeof sessionId !== 'string' || !consentAccepted(agreed)) return failure()
  const saved = await db.$transaction(async tx=>{
    const changed = await tx.session.updateMany({
      where:{id:sessionId,patient,status:'pending',consentedAt:null},
      data:{status:'assessing',consentedAt:new Date()}
    })
    if (changed.count) await tx.auditLog.create({data:{userId,action:'CONSENT_INTAKE_V1',target:sessionId}})
    return changed.count
  })
  return saved ? NextResponse.json({ok:true}) : failure()
}
