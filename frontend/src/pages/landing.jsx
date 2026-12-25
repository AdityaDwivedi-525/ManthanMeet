import {useState} from 'react';
import {useNavigate,Link} from 'react-router-dom';
import {newRoom,validRoom} from '../utils/room.js';
import Brand from '../components/Brand.jsx';
import MeetingPreview from '../components/MeetingPreview.jsx';
import VideocamIcon from '@mui/icons-material/Videocam';
import Toast from '../components/Toast.jsx';
export default function LandingPage(){
 const navigate=useNavigate(),[code,setCode]=useState(''),[generated,setGenerated]=useState(''),[error,setError]=useState('');
 function join(e){e.preventDefault();const value=code.trim();if(!validRoom(value)){setError('Use a valid meeting code (6–64 letters, digits, hyphens or underscores).');return}navigate('/meet/'+value,{state:{entry:'guest',create:value===generated}})}
 return <div className="landingPageContainer"><nav><Brand/><div className="navlist"><Link to="/auth?mode=register">Register</Link><Link to="/auth">Sign in</Link></div></nav>
 <div className="landingMainContainer"><div className="landing-copy"><span className="eyebrow">YOUR SPACE TO CONNECT</span><h1>Meet together.<br/><span>Make things happen.</span></h1><p>Meet with classmates, colleagues and friends in a shared room. Talk, chat and share your screen in real time.</p><button className="mm-primary" onClick={()=>navigate('/meet/'+newRoom(),{state:{entry:'guest',create:true}})}><VideocamIcon/> Start a meeting</button><form className="guest-form" onSubmit={join}><div className="mm-code-label"><label htmlFor="guest-code">Meeting code</label><button type="button" className="mm-code-generate" onClick={()=>{const fresh=newRoom();setCode(fresh);setGenerated(fresh);setError("")}}>Generate meeting code</button></div><div><input id="guest-code" placeholder="Enter meeting code" value={code} onChange={e=>{setCode(e.target.value);setError('')}}/><button className="mm-secondary" type="submit">Join as guest</button></div><div className="mm-toasts"><Toast message={error} clear={setError} kind="error"/></div></form><div className="mm-hero-tags"><span>Live video</span><span>Screen sharing</span><span>Meeting chat</span></div></div><MeetingPreview/></div></div>
}
