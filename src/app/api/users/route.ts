import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { logAction } from '@/lib/audit';

// PATCH /api/users — update user (e.g., reset password)
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, email, role, password } = body;
    if (!id) return NextResponse.json({ error: 'User ID required' }, { status: 400 });

    const data: any = {};
    if (name) data.name = name;
    if (email) data.email = email;
    if(role&&!['doctor','admin','patient','student','monitor'].includes(role))return NextResponse.json({error:'Invalid role'},{status:400})
    if (role) data.role = role;
    if (password) {
      const bcrypt = await import('bcryptjs')
      data.password = await bcrypt.hash(password,12)
    }

    const user = await db.$transaction(async tx=>{
      const updated=await tx.user.update({where:{id},data})
      if (password || role) await tx.loginSession.deleteMany({where:{userId:id}})
      return updated
    })
    logAction('USER_UPDATED', id, 'Account fields updated', req.headers.get('x-user-id') || undefined);

    const { password: _, ...safe } = user;
    return NextResponse.json(safe);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

// GET /api/users — list all users
export async function GET() {
  try {
    const users = await db.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { patients: true, auditLogs: true } } },
    });
    const safeUsers = users.map(({ password: _, ...user }) => user);
    return NextResponse.json(safeUsers);
  } catch (error) {
    console.error('Users API error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

// DELETE /api/users?id=xxx — delete a user
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const adminId = req.headers.get('x-user-id');

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { id },
      include: { patients: { include: { sessions: true } } },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if(process.env.SCHOOL_PILOT==='1' && (await db.$queryRaw<unknown[]>`SELECT manager AS id FROM "SchoolSite" WHERE manager=${id} UNION ALL SELECT teacher FROM "SchoolStaff" WHERE teacher=${id} UNION ALL SELECT child FROM "SchoolEnrollment" WHERE ${id} IN (doctor,guardian) UNION ALL SELECT r.id FROM "SchoolRound" r JOIN "Patient" p ON r."patientId"=p.id WHERE ${id} IN (r."parentId",r."doctorId",r."teacherId",p."createdById",p."parentId") LIMIT 1`).length)return NextResponse.json({error:'Linked school history'},{status:409})
    if(await db.careEntry.count({where:{OR:[{authorId:id},{patient:{createdById:id}},{patient:{parentId:id}}]}}))return NextResponse.json({error:'Linked care history'},{status:409})
    for (const patient of user.patients) {
      for (const session of patient.sessions) {
        await db.assessment.deleteMany({ where: { sessionId: session.id } });
        await db.result.deleteMany({ where: { sessionId: session.id } });
      }
      await db.session.deleteMany({ where: { patientId: patient.id } });
    }
    await db.patient.deleteMany({ where: { createdById: id } });
    await db.auditLog.deleteMany({ where: { userId: id } });
    await db.user.delete({ where: { id } });

    logAction('USER_DELETED', id, `Deleted user: ${user.name} (${user.email})`, adminId || undefined);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}