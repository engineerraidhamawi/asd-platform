import {execFileSync,spawn} from 'node:child_process'
import {readdirSync,symlinkSync,existsSync,mkdtempSync,writeFileSync,chownSync,readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {setTimeout as pause} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'
if(process.env.VERCEL_ENV !== 'preview') process.exit(0)
const tmp=mkdtempSync('/tmp/intake-')
const env={PATH:process.env.PATH,HOME:tmp,LANG:'C',NEXT_TELEMETRY_DISABLED:'1'}
execFileSync('npm',['install','--prefix',tmp,'--ignore-scripts','--no-audit','--no-fund','@embedded-postgres/linux-x64','@sparticuz/chromium@133.0.0','playwright-core@1.50.1'],{env,stdio:'inherit'})
const pg=await import((await import('node:module')).createRequire(tmp+'/index.js').resolve('@embedded-postgres/linux-x64'))
const lib=tmp+'/node_modules/@embedded-postgres/linux-x64/native/lib'
env.LD_LIBRARY_PATH=lib
for(const file of readdirSync(lib)){
  const match=file.match(/^(.*\.so\.\d+)\./)
  if(match && !existsSync(lib+'/'+match[1]))symlinkSync(file,lib+'/'+match[1])
}
console.log(readdirSync(lib).filter(s=>s.includes('libpq')))
const opts={env,cwd:tmp,stdio:'inherit'}
if(process.getuid()===0){
  opts.uid=opts.gid=65534
  chownSync(tmp,65534,65534)
}
const password=randomUUID()
writeFileSync(tmp+'/pw',password+'\n',{mode:0o600})
if(opts.uid)chownSync(tmp+'/pw',opts.uid,opts.gid)
execFileSync(pg.initdb,['-D',tmp+'/pg','--no-sync','-U','synthetic','--pwfile='+tmp+'/pw','-A','scram-sha-256','--locale=C','-E','UTF8'],opts)
const server=spawn(pg.postgres,['-D',tmp+'/pg','-h','127.0.0.1','-p','55321'],opts)
try {
  await pause(1500)
  const run={env:{...env,DATABASE_URL:'postgresql://synthetic:'+password+'@127.0.0.1:55321/intake_test',INTAKE_DEV:'1',SCHOOL_PILOT:'1',SCHOOL_DATA_KEY:(randomUUID()+randomUUID()).replaceAll('-','')},stdio:'inherit'}
  const original=readFileSync('prisma/schema.prisma','utf8').split('model LoginSession')[0].replace(/^.*(loginSessions|CareEntry|TrainingTask).*$/gm,'').replace(/^.*@@index.*$/gm,'')
  writeFileSync(tmp+'/original.prisma',original)
  execFileSync('node_modules/.bin/prisma',['db','push','--skip-generate','--schema',tmp+'/original.prisma'],run)
  for(let i=0;i<2;i++)execFileSync(process.execPath,['scripts/session-schema.mjs'],run)
  execFileSync(process.execPath,['tests/integration.mjs'],{...run,timeout:245000})
} finally {server.kill('SIGINT')}
