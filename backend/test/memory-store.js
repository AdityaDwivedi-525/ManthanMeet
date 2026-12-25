export function memoryStore(){
 const users=new Map(),meetings=[];
 return {findUser:async u=>users.get(u)||null,createUser:async data=>{if(users.has(data.username))throw Object.assign(Error('duplicate'),{code:11000});const u={...data,_id:data.username};users.set(data.username,u);return u},setToken:async(user,t,e)=>{user.token=t;user.tokenExpiresAt=e},findSession:async t=>[...users.values()].find(u=>u.token===t&&u.tokenExpiresAt>new Date())||null,endSession:async t=>{const u=[...users.values()].find(u=>u.token===t);if(u){delete u.token;delete u.tokenExpiresAt}},history:async u=>meetings.filter(m=>m.user_id===u).reverse().slice(0,100),addHistory:async(u,c)=>meetings.push({user_id:u,meetingCode:c,date:new Date()})}
}
