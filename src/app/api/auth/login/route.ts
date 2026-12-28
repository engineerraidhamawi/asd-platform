import {issue} from '@/lib/session'
import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { logAction } from '@/lib/audit';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { email } });
    if (!user || user.role.startsWith('suspended:')) {
      logAction('LOGIN_FAILED', email, 'User not found');
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    let passwordValid = false;
    if (user.password.startsWith('$2')) {
      passwordValid = await bcrypt.compare(password, user.password);
    } else {
      const hashedInput = createHash('sha256').update(password + 'asd-salt-2024').digest('hex');
      if (hashedInput === user.password) {
        passwordValid = true;
        const newHash = await bcrypt.hash(password, 12);
        db.user.update({ where: { id: user.id }, data: { password: newHash } }).catch(() => {});
      }
    }

    if (!passwordValid) {
      logAction('LOGIN_FAILED', user.id, 'Wrong password for ' + email, user.id);
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    logAction('LOGIN_SUCCESS', user.id, 'User ' + user.name + ' (' + user.role + ') logged in', user.id);

    const { password: _, ...userWithoutPassword } = user;
    return await issue(NextResponse.json({ user: userWithoutPassword }), user.id);
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}