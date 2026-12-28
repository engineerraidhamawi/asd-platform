import {execFileSync} from 'node:child_process'
import {randomBytes,randomUUID,createCipheriv,createDecipheriv} from 'node:crypto'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'asd-restore-'))
const env={...process.env}
for(const k of Object.keys(env))if(k.startsWith('PG'))delete env[k]
Object.assign(env,{PGHOST:'127.0.0.1',PGPORT:String(50000+Math.floor(Math.random()*14000)),PGUSER:'fixture',PGPASSWORD:randomUUID(),PGDATABASE:'postgres'})
const run=(bin,...args)=>execFileSync(bin,args,{timeout:35000,env,cwd:dir,encoding:'utf8',stdio:['ignore',bin==='pg_ctl'?'ignore':'pipe',bin==='pg_ctl'?'ignore':'inherit']})
const sql=(db,stmt)=>run('psql','-X','-v','ON_ERROR_STOP=1','-At','-d',db,'-c',stmt).trim()
let started=false
try{
 writeFileSync(join(dir,'pw'),env.PGPASSWORD+'\n',{mode:0o600})
 run('initdb','-D','data','-U','fixture','--pwfile=pw','-A','scram-sha-256','--locale=C','-E','UTF8')
 run('pg_ctl','-D','data','-l','server.log','-o','-h 127.0.0.1 -p '+env.PGPORT,'-w','start')
 started=true
 run('createdb','source_demo')
 run('createdb','restored_demo')
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
 cipher.setAAD(Buffer.from('round:school'))
 const data=Buffer.concat([iv,cipher.update('{"answers":[1,0,2,4]}'),cipher.final(),cipher.getAuthTag()]).toString('base64')
 sql('source_demo',`CREATE TABLE "User"(id TEXT PRIMARY KEY); CREATE TABLE "Patient"(id TEXT PRIMARY KEY);
 ${readFileSync('prisma/school.sql','utf8')}
 INSERT INTO "User" VALUES ('manager'),('teacher'),('doctor'),('guardian');
 INSERT INTO "Patient" VALUES ('child');
 INSERT INTO "SchoolSite" VALUES ('s','Example','manager');
 INSERT INTO "SchoolStaff" VALUES ('teacher','s');
 INSERT INTO "SchoolEnrollment" VALUES ('child','s','guardian','doctor');
 INSERT INTO "SchoolRound"(id,"patientId","doctorId","parentId","teacherId","expiresAt",responses) VALUES ('round','child','doctor','guardian','teacher',now()+interval '1 day','{"school":"${data}"}');`)
 run('pg_dump','-Fc','-f','school.dump','source_demo')
 run('pg_restore','--exit-on-error','--single-transaction','-d','restored_demo','school.dump')
 const b=Buffer.from(sql('restored_demo',`SELECT responses->>'school' FROM "SchoolRound" r JOIN "SchoolStaff" m ON m.teacher=r."teacherId" JOIN "SchoolEnrollment" e ON e.child=r."patientId" AND e.site=m.site JOIN "SchoolSite" s ON s.id=e.site`),'base64')
 const dec=createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
 dec.setAAD(Buffer.from('round:school'))
 dec.setAuthTag(b.subarray(-16))
 assert.deepEqual(JSON.parse(Buffer.concat([dec.update(b.subarray(12,-16)),dec.final()]).toString()).answers,[1,0,2,4])
 console.log('Synthetic school dump, restore, joins and decryption passed')
}finally{
 if(started)run('pg_ctl','-D','data','-m','fast','-w','stop')
 if(dir.startsWith(join(tmpdir(),'asd-restore-')))rmSync(dir,{recursive:true,force:true,maxRetries:3})
}
