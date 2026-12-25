// Tab recovery is automatic; browser restart recovery is a short, explicit choice.
// The opaque key is never included in a shared invite or sent to another tab.
const key=room=>'manthan_meeting_'+room;
const tabAge=12*60*60*1000, browserAge=2*60*1000;
function parse(storage,room,maxAge){try{const value=JSON.parse(storage.getItem(key(room)));if(!value||!['guest','account'].includes(value.entry)||typeof value.name!=='string'||!value.name.trim()||value.name.length>60||!/^[0-9a-f-]{36}$/.test(value.guestKey)||!Number.isFinite(value.savedAt)||Date.now()-value.savedAt>maxAge)return null;if(value.entry==='account'){const user=JSON.parse(sessionStorage.getItem('manthan_user'));if(!sessionStorage.getItem('manthan_token')||!user?.username||user.username!==value.username)return null}return value}catch{return null}}
export function readMeetingSession(room){try{return parse(sessionStorage,room,tabAge)}catch{return null}}
export function readBrowserMeetingSession(room){try{return parse(localStorage,room,browserAge)}catch{return null}}
export function saveMeetingSession(room,value){const record={...value,savedAt:Date.now()};try{sessionStorage.setItem(key(room),JSON.stringify(record))}catch{/* Storage unavailable */}try{localStorage.setItem(key(room),JSON.stringify(record))}catch{/* Storage unavailable */}}
export function clearMeetingSession(room,guestKey){for(const storage of [()=>sessionStorage,()=>localStorage]){try{const store=storage(),record=JSON.parse(store.getItem(key(room)));if(!record||!guestKey||record.guestKey===guestKey)store.removeItem(key(room))}catch{/* Storage unavailable */}}}
