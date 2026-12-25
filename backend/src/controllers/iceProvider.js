import crypto from 'node:crypto';
export const STUN_ONLY=Object.freeze([{urls:'stun:stun.l.google.com:19302'}]);
export function createIceProvider({keyId,secret,fetchImpl=fetch,maxPerDay=50,now=Date.now}={}){
 const configured=typeof keyId==='string'&&/^[0-9a-f]{32}$/i.test(keyId)&&typeof secret==='string'&&secret.length>=32;
 const cache=new Map(),limit=Math.min(1000,Math.max(1,Number(maxPerDay)||50));
 let day='',issued=0;
 return async function iceFor(userId){
  if(!configured)return {iceServers:STUN_ONLY,relay:false};
  const id=String(userId),time=now(),date=new Date(time).toISOString().slice(0,10);
  if(day!==date){day=date;issued=0;for(const [k,v] of cache)if(v.expires<=time)cache.delete(k)}
  const previous=cache.get(id);if(previous&&previous.expires>time)return previous.data;
  if(issued>=limit)return {iceServers:STUN_ONLY,relay:false,reason:'Relay allocation limit reached'};
  issued++;
  const response=await fetchImpl('https://rtc.live.cloudflare.com/v1/turn/keys/'+keyId+'/credentials/generate-ice-servers',{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({ttl:7200,customIdentifier:'mm-'+crypto.createHash('sha256').update(id).digest('hex').slice(0,16)}),signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Error('Relay credentials unavailable');
  const data=await response.json();
  if(!Array.isArray(data.iceServers)||data.iceServers.length>8)throw Error('Invalid relay configuration');
  const safe=data.iceServers.map(s=>{
   const urls=(Array.isArray(s.urls)?s.urls:[s.urls]).filter(u=>typeof u==='string'&&/^(stun:stun\.cloudflare\.com|turns?:turn\.cloudflare\.com)(:\d{1,5})?(\?transport=(udp|tcp))?$/.test(u));
   if(!urls.length)throw Error('Invalid relay server');
   const entry={urls};if(urls.some(u=>u.startsWith('turn'))){if(typeof s.username!=='string'||typeof s.credential!=='string'||s.username.length>256||s.credential.length>512)throw Error('Invalid relay credentials');entry.username=s.username;entry.credential=s.credential}
   return entry;
  });
  const result={iceServers:safe,relay:safe.some(s=>s.username)};
  cache.set(id,{expires:time+90*60000,data:result});return result;
 };
}
