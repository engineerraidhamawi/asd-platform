import assert from 'node:assert/strict'
import {mediaWindow} from './retention.mjs'
const collectedAt=Date.UTC(2026,0,1), end=Date.UTC(2026,3,1)
const check=(now,opts={})=>mediaWindow({now,collectedAt,consentActive:true,assignedSpecialist:true,...opts})
assert.equal(check(collectedAt).expiresAt,collectedAt+60000)
assert.equal(check(end-1).expiresAt,end)
assert.equal(check(end).allow,false)
assert.equal(check(end+1).expiresAt,null)
assert.equal(check(end-1,{consentActive:false}).allow,false)
assert.equal(check(end-1,{assignedSpecialist:false}).allow,false)
assert.throws(()=>check(collectedAt-1))
assert.throws(()=>check(end,{collectedAt:null}))
