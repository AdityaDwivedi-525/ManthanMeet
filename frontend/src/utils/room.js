export const validRoom=value=>/^[A-Za-z0-9_-]{6,64}$/.test(value||'');
export const newRoom=()=>crypto.randomUUID().replaceAll('-','').slice(0,20);
