import test from 'node:test';
import assert from 'node:assert/strict';
import {createIceProvider} from '../src/controllers/iceProvider.js';
test('relay disabled by default; authenticated short-lived credentials cached and daily limit enforced',async()=>{
 const disabled=createIceProvider();assert.equal((await disabled('guest')).relay,false);
 let count=0;const now=()=>1700000000000;
 const provider=createIceProvider({keyId:'0'.repeat(32),secret:'s'.repeat(40),maxPerDay:1,now,fetchImpl:async(url,options)=>{
   count++;assert.match(url,/rtc\.live\.cloudflare\.com\/v1\/turn\/keys/);assert.equal(JSON.parse(options.body).ttl,7200);
   return Response.json({iceServers:[{urls:['stun:stun.cloudflare.com:3478']},{urls:['turn:turn.cloudflare.com:3478?transport=udp'],username:'ephemeral-test',credential:'test-only'}]},{status:201});
 }});
 const a=await provider('user-a');assert.equal(a.relay,true);assert.equal(a.iceServers[1].username,'ephemeral-test');assert.equal(JSON.stringify(a).includes('s'.repeat(40)),false);
 assert.equal((await provider('user-a')).relay,true);assert.equal(count,1);assert.equal((await provider('user-b')).relay,false);assert.equal(count,1);
});
test('reject unexpected relay destinations',async()=>{const provider=createIceProvider({keyId:'1'.repeat(32),secret:'s'.repeat(40),fetchImpl:async()=>Response.json({iceServers:[{urls:'turn:malicious.invalid:3478',username:'x',credential:'y'}]})});await assert.rejects(()=>provider('demo'),/Invalid relay server/)});
