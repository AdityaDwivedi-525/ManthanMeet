import {useContext,useState,useEffect} from 'react';
import {useNavigate,Link} from 'react-router-dom';
import {AuthContext} from '../contexts/auth-context.js';

import {newRoom,validRoom} from '../utils/room.js';
import Brand from '../components/Brand.jsx';
import MeetingPreview from '../components/MeetingPreview.jsx';
import VideocamIcon from '@mui/icons-material/Videocam';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import Toast from '../components/Toast.jsx';
import HistoryIcon from '@mui/icons-material/History';
import LogoutIcon from '@mui/icons-material/Logout';
export default function HomeComponent(){
 const {userData,verifySession,addToUserHistory,signOut}=useContext(AuthContext),navigate=useNavigate();
 const [code,setCode]=useState(''),[generated,setGenerated]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{verifySession().catch(e=>{if(e.response?.status===401)signOut();else setError('Unable to verify session. Try again.')})},[verifySession,signOut]);
 async function join(value,create=false){const room=value.trim();if(!validRoom(room)){setError('Enter a valid meeting code.');return}setBusy(true);setError('');try{await addToUserHistory(room);navigate('/meet/'+room,{state:{entry:'account',create}})}catch(e){setError(e.response?.data?.message||'Could not join. Check your connection.')}finally{setBusy(false)}}
 return <div className="mm-shell"><header className="mm-top"><Brand to="/home"/><div className="mm-nav"><Link to="/history"><HistoryIcon/> History</Link><button onClick={()=>signOut()}><LogoutIcon/> Sign out</button></div></header><main className="mm-home"><div><span className="eyebrow">YOUR MEETING WORKSPACE</span><h1>Hello, {userData?.name||'there'}.</h1><p>Generate a unique meeting link or join an existing meeting with its code.</p><div className="mm-home-actions"><button className="mm-primary" disabled={busy} onClick={()=>join(newRoom(),true)}><VideocamIcon/> New meeting</button><form onSubmit={e=>{e.preventDefault();join(code,code.trim()===generated)}}><div className="mm-code-label"><label htmlFor="room-code">Meeting code</label><button type="button" className="mm-code-generate" onClick={()=>{const fresh=newRoom();setCode(fresh);setGenerated(fresh);setError("")}}>Generate meeting code</button></div><div><input id="room-code" value={code} onChange={e=>setCode(e.target.value)} placeholder="Enter code"/><button className="mm-secondary" disabled={busy}>Join</button></div></form></div><div className="mm-toasts"><Toast message={error} clear={setError} kind="error"/></div></div><MeetingPreview/></main><section className="mm-features"><article><span className="mm-feature-icon"><VideocamIcon/></span><h2>Live conversation</h2><p>Browser-based WebRTC video and audio.</p></article><article><span className="mm-feature-icon"><ScreenShareIcon/></span><h2>Share a screen</h2><p>Present work without leaving the room.</p></article><article><span className="mm-feature-icon"><HistoryIcon/></span><h2>Meeting history</h2><p>Return to recent meeting links.</p></article></section></div>
}
