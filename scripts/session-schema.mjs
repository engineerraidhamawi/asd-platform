import {PrismaClient} from '@prisma/client'
import {readFileSync} from 'node:fs'
const synthetic = process.env.INTAKE_DEV==='1' && new URL(process.env.DATABASE_URL).hostname==='127.0.0.1'
if (!synthetic && process.env.VERCEL_ENV!=='production') process.exit(0)
const db=new PrismaClient({log:[]})
try {
  const sql=readFileSync('prisma/upgrade-intake.sql','utf8')+'\n'+readFileSync('prisma/care.sql','utf8')+'\n'+readFileSync('prisma/training.sql','utf8')+'\n'+readFileSync('prisma/remote.sql','utf8')
  await db.$transaction(async tx=>{
    await tx.$executeRawUnsafe("SET LOCAL lock_timeout = '5s'")
    const rows=await tx.$queryRawUnsafe("SELECT table_name FROM information_schema.tables WHERE table_schema=current_schema()")
    const names=new Set(rows.map(r=>r.table_name))
    for (const table of ['User','Patient','Session','Assessment','AuditLog','Question','Result']) {
      if (!names.has(table)) throw Error('schema mismatch')
    }
    for (const stmt of sql.split(';').map(s=>s.trim()).filter(Boolean)){
      if(stmt==='BEGIN'||stmt==='COMMIT')continue
      if(!/^CREATE (TABLE|INDEX) /.test(stmt))throw Error('unexpected migration statement')
      await tx.$executeRawUnsafe(stmt.replace(/^CREATE (TABLE|INDEX) /,'CREATE $1 IF NOT EXISTS '))
    }
    await tx.$queryRawUnsafe('SELECT id,"patientId","authorId",kind,source,body,category,level,day,ref,"createdAt" FROM "CareEntry" LIMIT 0')
    await tx.$queryRawUnsafe('SELECT id,"learnerId","tutorId",lesson,attempts,score,feedback,"passedAt" FROM "TrainingTask" LIMIT 0')
    await tx.$queryRawUnsafe('SELECT digest, "userId", "expiresAt" FROM "LoginSession" LIMIT 0')
    await tx.$queryRawUnsafe('SELECT id,"patientId","specialistId","guardianId","studentId","schoolId",revision,state,"createdAt" FROM "RemoteReview" LIMIT 0')
  },{timeout:30000})
  console.log('ASD session schema verified')
} catch (e) {
  console.error('ASD schema check failed',e.code || 'schema unavailable',e.meta?.code || '')
  process.exitCode=1
} finally {await db.$disconnect()}
