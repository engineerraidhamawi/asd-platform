import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {scope} from '@/lib/intake'

function access(req:NextRequest) {
  const userId = req.headers.get('x-user-id') ?? ''
  const role = req.headers.get('x-user-role') ?? ''
  return {userId,role,patient:role==='monitor' ? {} : scope(role,userId)}
}
export async function GET(req:NextRequest) {
  const {patient} = access(req)
  const [patientCount,genders,sessionCount,completedSessions,types] = await Promise.all([
    db.patient.count({where:patient}),
    db.patient.groupBy({by:['gender'],where:patient,_count:{_all:true}}),
    db.session.count({where:{patient}}),
    db.session.count({where:{patient,status:'completed'}}),
    db.assessment.groupBy({by:['type'],where:{completed:true,session:{patient}},_count:{_all:true}}),
  ])
  const genderDist = {male:0,female:0,...Object.fromEntries(genders.map(g=>[g.gender,g._count._all]))}
  const assessByType = Object.fromEntries(types.map(g=>[g.type,g._count._all]))
  return NextResponse.json({userCount:1,patientCount,genderDist,sessionCount,completedSessions,assessByType,recentLogs:[],recentResults:[],riskDist:{},subtypeDist:{}})
}
