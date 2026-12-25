import axios from 'axios';
import {useState,useCallback,useMemo} from 'react';
import {useNavigate} from 'react-router-dom';
import server from '../environment.jsx';
import {AuthContext} from './auth-context.js';
import {validRoom} from '../utils/room.js';
const client=axios.create({baseURL:server+'/api/v1/users',timeout:12000});
const headers=()=>({Authorization:'Bearer '+(sessionStorage.getItem('manthan_token')||'')});
export function AuthProvider({children}){
 const [userData,setUserData]=useState(()=>{try{return JSON.parse(sessionStorage.getItem('manthan_user'))}catch{return null}});
 const router=useNavigate();
 const handleRegister=useCallback(async(name,username,password)=>(await client.post('/register',{name,username,password})).data.message,[]);
 const handleLogin=useCallback(async(username,password,room)=>{const r=await client.post('/login',{username,password});sessionStorage.setItem('manthan_token',r.data.token);const user={username:r.data.username,name:r.data.name};sessionStorage.setItem('manthan_user',JSON.stringify(user));setUserData(user);if(validRoom(room)){try{await client.post('/add_to_activity',{meeting_code:room},{headers:headers()})}catch{/* Account is authenticated even if history could not be saved. */}router('/meet/'+encodeURIComponent(room),{replace:true,state:{entry:'account'}})}else router('/home');},[router]);
 const signOut=useCallback(async()=>{try{await client.post('/logout',{},{headers:headers()})}finally{sessionStorage.removeItem('manthan_token');sessionStorage.removeItem('manthan_user');localStorage.removeItem('token');setUserData(null);router('/auth',{replace:true})}},[router]);
 const verifySession=useCallback(async()=>{const r=await client.get('/me',{headers:headers()});return r.data},[]);
 const getHistoryOfUser=useCallback(async()=>(await client.get('/get_all_activity',{headers:headers()})).data,[]);
 const addToUserHistory=useCallback(async meetingCode=>client.post('/add_to_activity',{meeting_code:meetingCode},{headers:headers()}),[]);
 const data=useMemo(()=>({userData,setUserData,handleRegister,handleLogin,signOut,verifySession,getHistoryOfUser,addToUserHistory}),[userData,handleRegister,handleLogin,signOut,verifySession,getHistoryOfUser,addToUserHistory]);
 return <AuthContext.Provider value={data}>{children}</AuthContext.Provider>
}
