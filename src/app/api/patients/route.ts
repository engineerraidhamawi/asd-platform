import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {scope,specialistOwner} from '@/lib/intake'

function access(req:NextRequest) {
  const userId = req.headers.get('x-user-id') ?? ''
  const role = req.headers.get('x-user-role') ?? ''
  return {userId,role,patient:scope(role,userId)}
}
import {logAction} from '@/lib/audit'

export async function GET(req:NextRequest) {
  const {patient,role} = access(req)
  const q = req.nextUrl.searchParams.get('q')?.trim()
  const page = Number(req.nextUrl.searchParams.get('page') || 0)
  if (!Number.isInteger(page) || page<0 || page>100000) return NextResponse.json([], {status:400})
  const rows = await db.patient.findMany({
    where:{...patient,...(q ? {name:{contains:q,mode:'insensitive' as const}} : {})},
    orderBy:[{createdAt:'desc'},{id:'desc'}],skip:page*25,take:26,
    include:{
      createdBy:{select:{id:true,name:true}},
      sessions:{select:{id:true,status:true,createdAt:true,assessments:{select:{type:true,completed:true}}}, orderBy:{createdAt:'desc'}}
    }
  })
  return NextResponse.json(rows.slice(0,25).map(row=>role==="patient"?{id:row.id,name:row.name,age:row.age,sessions:[]}:row),{headers:{'x-more':String(rows.length>25)}})
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, age, gender, notes } = body;
    const userId=specialistOwner(req.headers.get('x-user-role'),req.headers.get('x-user-id'))
    if(!userId)return NextResponse.json({error:'Forbidden'},{status:403})
    const createdById=userId
    const parentId=null

    const patient = await db.patient.create({
      data: {
        name,
        age: parseInt(age),
        gender: gender || "male",
        notes: notes || "",
        createdById: createdById || null,
        parentId: parentId || null,
      },
      include: { createdBy: { select: { name: true } } },
    });

    logAction("PATIENT_CREATED", patient.id, "New patient: " + name + ", age " + age + ", " + gender, userId);

    return NextResponse.json(patient, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create patient" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, age, gender, notes } = body;
    const callerId=specialistOwner(req.headers.get('x-user-role'),req.headers.get('x-user-id'))
    if(!callerId)return NextResponse.json({error:'Forbidden'},{status:403})
    if(typeof id!=='string'||!id)return NextResponse.json({error:'Patient ID required'},{status:400})
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (age !== undefined) updateData.age = parseInt(age);
    if (gender !== undefined) updateData.gender = gender;
    if (notes !== undefined) updateData.notes = notes;

    const patient = await db.patient.update({
      where: { id, createdById:callerId },
      data: updateData,
      include: { createdBy: { select: { name: true } } },
    });

    logAction("PATIENT_UPDATED", id, "Updated patient: " + (name || patient.name), callerId || undefined);

    return NextResponse.json(patient);
  } catch (error) {
    if((error as {code?:string})?.code==="P2025")return NextResponse.json({error:"Unavailable"},{status:404})
    return NextResponse.json({ error: "Failed to update patient" }, { status: 500 });
  }
}


export async function DELETE(){return NextResponse.json({error:'Forbidden'},{status:403})}
