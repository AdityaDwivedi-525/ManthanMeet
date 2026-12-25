import {useContext,useState} from 'react';
import {Link,useLocation,useNavigate,useParams} from 'react-router-dom';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LoginIcon from '@mui/icons-material/Login';
import VideocamIcon from '@mui/icons-material/Videocam';
import Brand from '../components/Brand.jsx';
import MeetingPreview from '../components/MeetingPreview.jsx';
import {AuthContext} from '../contexts/auth-context.js';
import {validRoom} from '../utils/room.js';
import VideoMeet from './VideoMeet.jsx';
export default function MeetingEntry(){
 const {url:room}=useParams(),location=useLocation(),navigate=useNavigate(),{userData,verifySession,addToUserHistory}=useContext(AuthContext);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const internal=location.state?.entry,qa=import.meta.env.DEV&&['localhost','127.0.0.1'].includes(window.location.hostname)&&new URLSearchParams(location.search).get('testMedia')==='1';
 if(!validRoom(room))return <div className="mm-shell"><header className="mm-top"><Brand/></header><main className="mm-entry"><section className="mm-entry-card"><h1>Invalid meeting link.</h1><p>Check the code or ask the host for another invite.</p><Link className="mm-primary" to="/">Return home</Link></section></main></div>;
 if(qa||internal==='guest'||(internal==='account'&&sessionStorage.getItem('manthan_token')))return <VideoMeet key={room+'-'+(qa?'qa':internal)} entry={qa?'guest':internal} create={qa||location.state?.create===true}/>;
 const to='/meet/'+encodeURIComponent(room),auth='/auth?room='+encodeURIComponent(room);
 async function continueAccount(){setBusy(true);setError('');try{await verifySession();await addToUserHistory(room);navigate(to,{state:{entry:'account'},replace:true})}catch(e){if(e.response?.status===401)navigate(auth);else setError('Unable to verify your account. Try again or join as guest.')}finally{setBusy(false)}}
 return <div className="mm-shell"><header className="mm-top"><Brand/><Link to="/" className="mm-secondary">Home</Link></header><main className="mm-entry"><section className="mm-entry-card"><span className="eyebrow">YOU'RE INVITED</span><span className="mm-entry-icon"><VideocamIcon/></span><h1>Join the meeting.</h1><p>Choose how you want to join. You'll check your camera and microphone in the lobby before entering.</p><div className="mm-entry-code"><small>MEETING CODE</small><strong>{room}</strong></div>{userData&&sessionStorage.getItem('manthan_token')&&<button className="mm-primary mm-entry-action" disabled={busy} onClick={continueAccount}><PersonOutlineIcon/><span>Continue as {userData.name}</span></button>}<Link className="mm-entry-action mm-secondary" to={auth}><LoginIcon/><span>{userData?'Sign in with another account':'Sign in or create an account'}<small>Save this meeting to your history</small></span></Link><button className="mm-entry-action mm-secondary" onClick={()=>navigate(to,{replace:true,state:{entry:'guest'}})}><PersonOutlineIcon/><span>Join as guest<small>Use a display name, no account needed</small></span></button>{error&&<p role="alert" className="mm-error">{error}</p>}</section><MeetingPreview/></main></div>
}