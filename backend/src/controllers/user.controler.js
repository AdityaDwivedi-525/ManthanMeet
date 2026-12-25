import {Router} from 'express';
import {User} from '../models/user.model.js';
import {Meeting} from '../models/meeting.model.js';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import {createIceProvider,STUN_ONLY} from './iceProvider.js';
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
const fail=(res,status,message)=>res.status(status).json({message});
const validUser=x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]{3,40}$/.test(x);
const validPassword=x=>typeof x==='string'&&Buffer.byteLength(x,'utf8')>=8&&Buffer.byteLength(x,'utf8')<=72;
const validRoom=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{6,64}$/.test(x);
export const mongoStore={
 findUser:username=>User.findOne({username}),
 createUser:data=>User.create(data),
 setToken:(user,token,expiry)=>User.updateOne({_id:user._id},{$set:{token,tokenExpiresAt:expiry}}),
 findSession:token=>User.findOne({token,tokenExpiresAt:{$gt:new Date()}}),
 endSession:token=>User.updateOne({token},{$unset:{token:'',tokenExpiresAt:''}}),
 history:username=>Meeting.find({user_id:username}).select('meetingCode date').sort({date:-1}).limit(100),
 addHistory:(username,meetingCode)=>Meeting.create({user_id:username,meetingCode})
};
export function createUserRouter(store,{iceFor=createIceProvider()}={}){
 const router=Router(),limits=new Map();
 const rate=(kind,max,ms)=>(req,res,next)=>{const now=Date.now(),key=kind+':'+req.ip;for(const [k,v] of limits)if(v.end<=now)limits.delete(k);if(limits.size>10000)return fail(res,429,'Try again later');let a=limits.get(key);if(!a)a={n:0,end:now+ms};a.n++;limits.set(key,a);if(a.n>max)return fail(res,429,'Too many requests. Try again later.');next()};
 const wrap=fn=>async(req,res)=>{try{await fn(req,res)}catch(e){if(e?.code===11000)return fail(res,409,'Username already exists');return fail(res,500,'Request failed. Try again.')}};
 const session=async req=>{const t=req.get('Authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];if(!t)return null;const hash=digest(t),user=await store.findSession(hash);return user?{user,hash}:null};
 router.post('/register',rate('register',10,3600000),wrap(async(req,res)=>{
  const {name,username,password}=req.body||{};
  if(typeof name!=='string'||!name.trim()||name.trim().length>80||!validUser(username)||!validPassword(password))return fail(res,400,'Name, username (3–40 characters), and password (8–72 bytes) are required.');
  if(await store.findUser(username))return fail(res,409,'Username already exists');
  await store.createUser({name:name.trim(),username,password:await bcrypt.hash(password,12)});res.status(201).json({message:'Account created. Sign in to continue.'});
 }));
 router.post('/login',rate('login',15,600000),wrap(async(req,res)=>{
  const {username,password}=req.body||{};if(!validUser(username)||typeof password!=='string'||Buffer.byteLength(password)>72)return fail(res,401,'Invalid username or password');
  const user=await store.findUser(username);if(!user||!await bcrypt.compare(password,user.password))return fail(res,401,'Invalid username or password');
  const token=crypto.randomBytes(32).toString('hex');await store.setToken(user,digest(token),new Date(Date.now()+8*3600000));res.json({token,name:user.name,username:user.username});
 }));
 router.get('/me',wrap(async(req,res)=>{const s=await session(req);if(!s)return fail(res,401,'Sign in required');res.json({name:s.user.name,username:s.user.username})}));
 router.post('/ice',rate('ice',30,600000),wrap(async(req,res)=>{const s=await session(req);if(!s)return fail(res,401,'Sign in to request relay credentials');try{res.json(await iceFor(s.user.username))}catch{res.json({iceServers:STUN_ONLY,relay:false,reason:'Relay temporarily unavailable'})}}));
 router.post('/logout',wrap(async(req,res)=>{const s=await session(req);if(s)await store.endSession(s.hash);res.json({ok:true})}));
 router.get('/get_all_activity',wrap(async(req,res)=>{const s=await session(req);if(!s)return fail(res,401,'Sign in required');res.json(await store.history(s.user.username))}));
 router.post('/add_to_activity',wrap(async(req,res)=>{const s=await session(req);if(!s)return fail(res,401,'Sign in required');const {meeting_code}=req.body||{};if(!validRoom(meeting_code))return fail(res,400,'Invalid meeting code');await store.addHistory(s.user.username,meeting_code);res.status(201).json({message:'Added to meeting history'})}));
 return router;
}
