import {useContext,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import HistoryIcon from '@mui/icons-material/History';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import {AuthContext} from '../contexts/auth-context.js';
export default function History(){const {getHistoryOfUser}=useContext(AuthContext),[meetings,setMeetings]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;getHistoryOfUser().then(data=>{if(active)setMeetings(Array.isArray(data)?data:[])}).catch(e=>{if(active)setError(e.response?.data?.message||'Unable to load history')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[getHistoryOfUser]);
 return <div className="mm-shell"><header className="mm-top"><Brand to="/home"/><Link to="/home" className="mm-secondary"><ArrowBackIcon/> Back to home</Link></header><main className="mm-history"><span className="eyebrow">YOUR WORKSPACE</span><h1>Meeting history</h1><p>Rejoin a room using its meeting link.</p>{loading?<p>Loading…</p>:error?<p className="mm-error">{error}</p>:meetings.length?<div>{meetings.map((m,i)=><article key={m._id||m.meetingCode+'-'+i}><div className="mm-history-detail"><span className="mm-feature-icon"><HistoryIcon/></span><div><h3>{m.meetingCode}</h3><p>{new Date(m.date).toLocaleString()}</p></div></div><Link className="mm-secondary" to={'/meet/'+encodeURIComponent(m.meetingCode)} state={{entry:'account'}}>Rejoin</Link></article>)}</div>:<div className="mm-empty"><span className="mm-feature-icon"><HistoryIcon/></span><h2>No meetings yet</h2><p>Start a meeting from your workspace to build your history.</p><Link className="mm-primary" to="/home">Go to workspace</Link></div>}</main></div>
}
