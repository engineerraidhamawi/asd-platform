import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {scope} from '@/lib/intake'

function access(req:NextRequest) {
  const userId = req.headers.get('x-user-id') ?? ''
  const role = req.headers.get('x-user-role') ?? ''
  return {userId,role,patient:scope(role,userId)}
}
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const patient = await db.patient.findFirst({
      where: { id, ...access(_req).patient },
      include: {
        createdBy: { select: { id: true, name: true } },
        sessions: {
          include: {
            
            assessments: {
              select: { type: true, completed: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }
    return NextResponse.json(access(_req).role==="patient"?{id:patient.id,name:patient.name,age:patient.age,sessions:[]}:patient);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch patient' }, { status: 500 });
  }
}