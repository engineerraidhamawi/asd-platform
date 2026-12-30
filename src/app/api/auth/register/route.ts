import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { logAction } from '@/lib/audit';

const VALID_ROLES = ['admin', 'doctor', 'monitor', 'patient','student','school'];

export async function POST(request: NextRequest) {
  try {
    const actor=request.headers.get('x-user-id')
    if(!actor||request.headers.get('x-user-role')!=='admin')return NextResponse.json({error:'Forbidden'},{status:403})
    const body = await request.json();
    const { name, email, password, role } = body;

    if (typeof name!=='string'||!name.trim()||typeof email!=='string'||!email.trim()||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72||!role) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 });
    }

    if (role && !VALID_ROLES.includes(role)) {
      return NextResponse.json({ error: 'Invalid role. Must be one of: ' + VALID_ROLES.join(', ') }, { status: 400 });
    }

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const hashedPassword = bcrypt.hashSync(password, 12);

    const user = await db.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || 'doctor',
      },
    });

    logAction('USER_CREATED', user.id, 'New ' + (role || 'doctor') + ' user: ' + name + ' (' + email + ')', actor);

    const { password: _, ...userWithoutPassword } = user;
    return NextResponse.json({ user: userWithoutPassword }, { status: 201 });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}