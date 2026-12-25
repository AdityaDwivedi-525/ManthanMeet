import {Link} from 'react-router-dom';
import VideocamIcon from '@mui/icons-material/Videocam';
export default function Brand({to='/',subtitle}){return <Link to={to} className="mm-brand mm-shared-brand"><span className="mm-brand-mark"><VideocamIcon/></span><span>ManthanMeet{subtitle&&<small>{subtitle}</small>}</span></Link>}
