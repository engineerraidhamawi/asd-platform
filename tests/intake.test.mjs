import {test} from 'node:test'
import assert from 'node:assert/strict'
import {summarize,scope,consentAccepted,accountOnlyRoute,specialistOwner} from '../src/lib/intake.ts'
import {STEPS} from '../src/lib/questions.ts'

const answers = Object.fromEntries(STEPS.flatMap(s=>s.questions.map((_,i)=>[s.key+'_'+i,s.scaleValues[0]])))
test('every offered answer is accepted and counted',()=>{
  for(const s of STEPS) for(const value of s.scaleValues) {
    const data = {...answers,[s.key+'_0']:value}
    const summary = summarize(data)
    const section = summary.sections.find(x=>x.part===s.key)
    assert.equal(section.frequencies[value],value===s.scaleValues[0]?s.questions.length:1)
    assert.equal('riskScore' in summary,false)
    assert.deepEqual(summary,summarize(data))
  }
})
test('missing, extra and malformed responses fail',()=>{
  const {mchat_0,...rest}=answers
  for (const data of [null,[],rest,{...answers,other:1},{...rest,other:1},...['1',null,1.5,-1,3].map(v=>({...rest,mchat_0:v})),{...answers,srs_0:0},{...answers,rbsr_0:4}])
    assert.equal(summarize(data),null)
})
test('consent requires five explicit confirmations',()=>{
  for(const value of [null,[],[true],Array(5).fill(1),[true,true,true,true,false]]) assert.equal(consentAccepted(value),false)
  assert.ok(consentAccepted(Array(5).fill(true)))
})
test('record ownership follows the authenticated role',()=>{
  assert.deepEqual(scope('doctor','d'),{createdById:'d'})
  assert.deepEqual(scope('patient','p'),{parentId:'p'})
  assert.throws(()=>scope('admin','a'))
  assert.throws(()=>scope('admin',''))
  assert.throws(()=>scope('guest','g'))
})

test('administrator is limited to account operations',()=>{
  for(const path of ['/api/care','/api/patients','/api/patients/123','/api/results','/api/assessments','/api/stats','/api/sessions','/api/reports'])
    for(const verb of ['GET','PATCH','POST','PUT','DELETE'])assert.equal(accountOnlyRoute(verb,path),false)
  for(const [verb,path] of [['GET','/api/users'],['PATCH','/api/users'],['POST','/api/auth/register'],['PATCH','/api/users/profile'],['GET','/api/auth/me']])
    assert.equal(accountOnlyRoute(verb,path),true)
})
test('clinical ownership fails closed for non-specialists and suspended accounts',()=>{
 for(const r of ['admin','monitor','student','suspended:doctor',''])assert.throws(()=>scope(r,'u'))
 for(const r of ['admin','patient','monitor','student','suspended:doctor',null])assert.equal(specialistOwner(r,'u'),null)
 assert.equal(specialistOwner('doctor',null),null)
 assert.equal(specialistOwner('doctor','u'),'u')
})
