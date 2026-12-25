import VideocamIcon from '@mui/icons-material/Videocam';
import MicIcon from '@mui/icons-material/Mic';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import ChatIcon from '@mui/icons-material/Chat';
import GroupsIcon from '@mui/icons-material/Groups';
import CallEndIcon from '@mui/icons-material/CallEnd';
export default function MeetingPreview(){
 return <div className="mm-product-preview" aria-hidden="true">
  <div className="mm-preview-glow"/>
  <div className="mm-preview-window">
   <div className="mm-preview-top"><span><span className="mm-preview-logo"><VideocamIcon/></span><b>Team sync</b></span><span className="mm-preview-live"><i/> Room preview</span></div>
   <div className="mm-preview-grid">
    <div className="mm-preview-tile mm-preview-main"><span className="mm-preview-avatar">A</span><span className="mm-preview-name">Alex <b>Host</b></span></div>
    <div className="mm-preview-tile mm-preview-peer"><span className="mm-preview-avatar">S</span><span className="mm-preview-name">Sam</span></div>
    <div className="mm-preview-tile mm-preview-self"><span className="mm-preview-avatar">Y</span><span className="mm-preview-name">You</span></div>
   </div>
   <div className="mm-preview-footer"><span>3 participants</span><div><i><MicIcon/></i><i><VideocamIcon/></i><i><ScreenShareIcon/></i><i><ChatIcon/></i><i><GroupsIcon/></i><i className="mm-preview-end"><CallEndIcon/></i></div></div>
  </div>
  <div className="mm-preview-chip"><span><GroupsIcon/></span><div><b>Meet together.</b><small>Stay connected, wherever you are.</small></div></div>
 </div>
}