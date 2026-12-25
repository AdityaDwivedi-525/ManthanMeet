import {Server} from 'socket.io';
const validRoom=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{6,64}$/.test(x);
export function connectToSocket(server,origins=[]){
 const io=new Server(server,{cors:{origin:(origin,callback)=>callback(null,!origin||origins.includes(origin)),methods:['GET','POST']},allowRequest:(req,callback)=>callback(null,!req.headers.origin||origins.includes(req.headers.origin)),maxHttpBufferSize:128*1024});
 const rooms=new Map();
 const reconnectGraceMs=120000;
 const participants=room=>[...room.members].map(([id,name])=>({id,name,host:id===room.hostId}));
 const roomState=(key,room)=>io.to(key).emit("room-state",{hostId:room.hostId,participants:participants(room)});
 const waitingState=room=>{if(room.hostId)io.to(room.hostId).emit('waiting-room',[...room.pending].map(([id,p])=>({id,name:p.name,requestedAt:p.requestedAt})))};
 const result=room=>({ok:true,participants:participants(room),messages:room.messages,hostId:room.hostId});
 const discardWaiting=(socket,notify=true)=>{const key=socket.data.waitingRoom;if(!key)return;socket.data.waitingRoom=undefined;const room=rooms.get(key),pending=room?.pending.get(socket.id);if(pending){clearTimeout(pending.timer);room.pending.delete(socket.id);if(notify)waitingState(room)}};
 const denyWaiting=(key,room,id,message)=>{const pending=room.pending.get(id);if(!pending)return;clearTimeout(pending.timer);room.pending.delete(id);const target=io.sockets.sockets.get(id);if(target?.data.waitingRoom===key){target.data.waitingRoom=undefined;target.emit('admission-denied',{message})}};
 const closeRoom=(key,room)=>{clearTimeout(room.idleTimer);for(const id of room.pending.keys())denyWaiting(key,room,id,'The host ended this meeting.');if(rooms.get(key)===room)rooms.delete(key)};
 const exit=(socket,unexpected=false)=>{discardWaiting(socket);const key=socket.data.room;if(!key)return;const room=rooms.get(key);socket.data.room=undefined;socket.leave(key);if(!room)return;room.members.delete(socket.id);if(!unexpected)room.admitted.delete(socket.data.guestKey);io.to(key).emit('user-left',socket.id);if(!room.members.size){if(!unexpected){closeRoom(key,room);return}room.hostId=null;clearTimeout(room.idleTimer);room.idleTimer=setTimeout(()=>{if(!room.members.size)closeRoom(key,room)},reconnectGraceMs);room.idleTimer.unref?.()}else{if(room.hostId===socket.id)room.hostId=room.members.keys().next().value;roomState(key,room);waitingState(room)}};
 const enter=(socket,key,room,name,guestKey,respond)=>{discardWaiting(socket,false);clearTimeout(room.idleTimer);room.idleTimer=null;if(!room.hostId)room.hostId=socket.id;socket.join(key);socket.data.room=key;socket.data.guestKey=guestKey;room.members.set(socket.id,name);if(room.admitted.size<200)room.admitted.add(guestKey);respond(result(room));socket.to(key).emit('user-joined',{id:socket.id,name});roomState(key,room);waitingState(room)};
 io.on('connection',socket=>{
  const reject=(ack,message)=>{if(typeof ack==='function')ack({ok:false,message})};
  const budget=(kind,max,period)=>{const t=Date.now();let x=socket.data[kind];if(!x||t-x.at>=period)x=socket.data[kind]={at:t,count:0};return ++x.count<=max};
  socket.on('join-call',(data,ack)=>{
   if(typeof ack!=='function')return;
   if(!budget('joinBudget',8,10000))return reject(ack,'Too many join attempts');
   if(!validRoom(data?.room)||typeof data.name!=='string'||!data.name.trim()||data.name.trim().length>60)return reject(ack,'Invalid room code or name');
   const key=data.room,name=data.name.trim(),existing=rooms.get(key),guestKey=data.guestKey;
   if(typeof guestKey!=='string'||!/^[0-9a-f-]{36}$/.test(guestKey))return reject(ack,'Invalid session; reload and try again');
   if(existing?.blocked.has(guestKey))return reject(ack,'The host removed or declined you from this meeting');
   if(socket.data.room===key&&existing?.members.has(socket.id))return ack(result(existing));
   if(socket.data.waitingRoom===key&&existing?.pending.has(socket.id))return ack({ok:true,waiting:true});
   if(existing?.members.size>=8)return reject(ack,'Meeting is full (8 participants)');
   if(existing&&[...existing.members.keys()].some(id=>io.sockets.sockets.get(id)?.data.guestKey===guestKey))return ack({ok:false,retryable:true,message:'This meeting session is already active'});
   if(!existing&&data.create!==true)return reject(ack,'The host has not started this meeting. Ask for a current invite.');
   exit(socket);let room=rooms.get(key);
   if(!room){room={members:new Map(),messages:[],hostId:socket.id,blocked:new Set(),admitted:new Set(),pending:new Map()};rooms.set(key,room);return enter(socket,key,room,name,guestKey,ack)}
   if(room.admitted.has(guestKey))return enter(socket,key,room,name,guestKey,ack);
   if(room.pending.size>=16)return reject(ack,'The waiting room is full. Try again later.');
   socket.data.waitingRoom=key;
   const timer=setTimeout(()=>{if(room.pending.has(socket.id)){denyWaiting(key,room,socket.id,'The admission request expired. Ask the host and try again.');waitingState(room)}},120000);
   timer.unref?.();room.pending.set(socket.id,{name,guestKey,requestedAt:Date.now(),timer});
   ack({ok:true,waiting:true});waitingState(room);
  });
  socket.on('admission-decision',(decision,ack)=>{
   const key=socket.data.room,room=rooms.get(key);
   if(!room||room.hostId!==socket.id)return reject(ack,'Only the meeting host can decide admissions');
   if(!budget('admissionBudget',30,10000))return reject(ack,'Too many admission decisions');
   if(typeof decision?.id!=='string'||typeof decision.admit!=='boolean')return reject(ack,'Invalid admission decision');
   const pending=room.pending.get(decision.id),target=io.sockets.sockets.get(decision.id);
   if(!pending||!target||target.data.waitingRoom!==key)return reject(ack,'This request is no longer waiting');
   if(!decision.admit){if(room.blocked.size<200)room.blocked.add(pending.guestKey);denyWaiting(key,room,decision.id,'The host declined your request.');waitingState(room);if(typeof ack==='function')ack({ok:true});return}
   if(room.members.size>=8)return reject(ack,'Meeting is full (8 participants)');
   enter(target,key,room,pending.name,pending.guestKey,info=>target.emit('admitted',info));
   if(typeof ack==='function')ack({ok:true});
  });
  socket.on('signal',(toId,payload,ack)=>{
   const room=rooms.get(socket.data.room);if(!room?.members.has(socket.id)||!room.members.has(toId)||socket.id===toId)return reject(ack,'Participant is not in your meeting');
   if(!budget('signalingBudget',300,10000))return reject(ack,'Too many signaling events');
   if(!payload||typeof payload!=='object'||Array.isArray(payload))return reject(ack,'Invalid signal');
   let valid=false;if(payload.sdp&&['offer','answer'].includes(payload.sdp.type)&&typeof payload.sdp.sdp==='string'&&payload.sdp.sdp.length<=100000)valid=true;
   if(payload.ice&&typeof payload.ice.candidate==='string'&&payload.ice.candidate.length<=4096)valid=true;
   if(!valid)return reject(ack,'Invalid signal');
   io.to(toId).emit('signal',socket.id,payload);if(typeof ack==='function')ack({ok:true});
  });
  socket.on('chat-message',(data,ack)=>{
   const room=rooms.get(socket.data.room);if(!room?.members.has(socket.id))return reject(ack,'Join a meeting first');
   if(!budget('chatBudget',12,10000))return reject(ack,'Too many messages');
   if(typeof data!=='string'||!data.trim()||data.trim().length>1000)return reject(ack,'Enter a message up to 1000 characters');
   const message={id:crypto.randomUUID(),data:data.trim(),sender:room.members.get(socket.id),senderId:socket.id,at:new Date().toISOString()};room.messages.push(message);if(room.messages.length>100)room.messages.shift();
   io.to(socket.data.room).emit('chat-message',message);if(typeof ack==='function')ack({ok:true});
  });
  socket.on('remove-participant',(id,ack)=>{
   const key=socket.data.room,room=rooms.get(key);
   if(!room||room.hostId!==socket.id)return reject(ack,'Only the meeting host can remove a participant');
   if(!room.members.has(id)||id===socket.id)return reject(ack,'Choose another participant in your meeting');
   const target=io.sockets.sockets.get(id);if(!target||target.data.room!==key)return reject(ack,'Participant is not connected');
   if(room.blocked.size>=200)return reject(ack,'This room has reached its moderation limit');
   room.blocked.add(target.data.guestKey);target.emit('removed-from-room',{message:'The meeting host removed you.'});exit(target);target.disconnect(true);
   if(typeof ack==='function')ack({ok:true});
  });
  socket.on('leave-call',ack=>{exit(socket);if(typeof ack==='function')ack({ok:true})});socket.on('disconnect',()=>exit(socket,true));
 });
 return io;
}
