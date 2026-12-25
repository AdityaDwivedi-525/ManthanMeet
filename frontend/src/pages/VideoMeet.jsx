import {useEffect,useEffectEvent,useRef,useState,useContext} from 'react';
import {saveMeetingSession,clearMeetingSession} from '../utils/meetingSession.js';
import {useNavigate,useParams,Link} from 'react-router-dom';
import {io} from 'socket.io-client';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import CallEndIcon from '@mui/icons-material/CallEnd';
import ChatIcon from '@mui/icons-material/Chat';
import Brand from '../components/Brand.jsx';
import Toast from '../components/Toast.jsx';
import CloseIcon from '@mui/icons-material/Close';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import GroupsIcon from '@mui/icons-material/Groups';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ShareIcon from '@mui/icons-material/Share';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import FitScreenIcon from '@mui/icons-material/FitScreen';
import CropFreeIcon from '@mui/icons-material/CropFree';
import PushPinIcon from '@mui/icons-material/PushPin';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import server from '../environment.jsx';
import {AuthContext} from '../contexts/auth-context.js';
import {validRoom} from '../utils/room.js';
const iceServers=[{urls:'stun:stun.l.google.com:19302'}];
function Tile({stream,label,self=false,status,host=false,qa=false,pinned=false,onPin}){
 const videoRef=useRef(null),audioRef=useRef(null),[hasVideo,setHasVideo]=useState(false),[fitVideo,setFitVideo]=useState(false),[audioBlocked,setAudioBlocked]=useState(false),[audioPlaying,setAudioPlaying]=useState(false);
 const videoTrack=stream?.getVideoTracks()[0]||null,audioTrack=self?null:(stream?.getAudioTracks()[0]||null);
 useEffect(()=>{
  const el=videoRef.current;if(!el)return;let active=true;
  el.srcObject=videoTrack?new MediaStream([videoTrack]):null;el.muted=true;
  const update=()=>{const ready=!!videoTrack&&videoTrack.readyState==='live'&&!videoTrack.muted&&videoTrack.enabled;if(active)setHasVideo(ready);if(ready)el.play().catch(()=>{})};
  for(const event of ['mute','unmute','ended'])videoTrack?.addEventListener(event,update);el.addEventListener('loadedmetadata',update);update();
  return()=>{active=false;for(const event of ['mute','unmute','ended'])videoTrack?.removeEventListener(event,update);el.removeEventListener('loadedmetadata',update);el.srcObject=null};
 },[videoTrack]);
 useEffect(()=>{
  const el=audioRef.current;if(!el)return;let active=true;
  el.srcObject=audioTrack?new MediaStream([audioTrack]):null;el.muted=false;el.volume=1;
  const clear=()=>{if(active){setAudioPlaying(false);setAudioBlocked(false)}};
  const play=()=>{if(!audioTrack||audioTrack.readyState!=='live'){clear();return}el.play().then(()=>{if(active){setAudioBlocked(false);setAudioPlaying(!el.paused)}}).catch(err=>{if(active&&err.name!=='AbortError'){setAudioBlocked(true);setAudioPlaying(false)}})};
  const onPlaying=()=>{if(active){setAudioPlaying(true);setAudioBlocked(false)}};
  const onPause=()=>{if(active)setAudioPlaying(false)};
  for(const event of ['loadedmetadata','canplay'])el.addEventListener(event,play);
  el.addEventListener('playing',onPlaying);el.addEventListener('pause',onPause);
  audioTrack?.addEventListener('unmute',play);audioTrack?.addEventListener('ended',clear);
  window.addEventListener('pointerdown',play);window.addEventListener('keydown',play);
  play();
  return()=>{active=false;for(const event of ['loadedmetadata','canplay'])el.removeEventListener(event,play);el.removeEventListener('playing',onPlaying);el.removeEventListener('pause',onPause);audioTrack?.removeEventListener('unmute',play);audioTrack?.removeEventListener('ended',clear);window.removeEventListener('pointerdown',play);window.removeEventListener('keydown',play);el.pause();el.srcObject=null};
 },[audioTrack]);
 const initials=label.trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase()||'?';
 const shade=Math.abs([...label].reduce((n,c)=>n*31+c.charCodeAt(0),0))%5;
 return <div className={'mm-tile'+(self?' mm-self-tile':'')+(fitVideo?' mm-fit-video':'')+(pinned?' mm-pinned-tile':'')} data-color={shade}>
  {!hasVideo&&<div className="mm-avatar-content"><div className="mm-initial">{initials}</div>{!self&&<strong>{label}</strong>}<span>{!self?'Camera off or awaiting video':''}</span></div>}
  <video ref={videoRef} autoPlay playsInline muted className={hasVideo?'has-video':''}/>
  {!self&&<audio ref={audioRef} autoPlay/>}{hasVideo&&(!self||onPin)&&<button className="mm-frame-toggle" title={fitVideo?"Fill video":"Fit full video"} aria-label={fitVideo?"Fill video":"Fit full video"} onClick={()=>setFitVideo(v=>!v)}>{fitVideo?<CropFreeIcon/>:<FitScreenIcon/>}</button>}
  {!self&&audioTrack&&(audioBlocked||!audioPlaying)&&<button className="mm-play-audio" onClick={()=>audioRef.current?.play().then(()=>{setAudioBlocked(false);setAudioPlaying(true)}).catch(()=>setAudioBlocked(true))}><VolumeUpIcon/> Enable audio</button>}
  {onPin&&<button type="button" className="mm-tile-pin" title={pinned?"Unpin participant":"Pin participant"} aria-label={(pinned?"Unpin ":"Pin ")+(self?"your video":label)} aria-pressed={pinned} onClick={onPin}>{pinned?<PushPinIcon/>:<PushPinOutlinedIcon/>}</button>}{qa&&!self&&<div className="mm-qa-audio">Audio playback: {audioPlaying?'playing':audioBlocked?'blocked':'waiting'}</div>}
  <div className="mm-tile-label"><span>{self?'You':label}{host&&<b className="mm-host-badge">Host</b>}</span><small>{status}</small></div>
 </div>
}
function MicSettings({track,selected,onSelect,raw,onRaw,joined,transport,onClose}) {
 const [devices,setDevices]=useState([]),[level,setLevel]=useState(0),[inputState,setInputState]=useState('off');
 useEffect(()=>{
  let active=true;
  const update=()=>navigator.mediaDevices?.enumerateDevices().then(list=>{if(active)setDevices(list.filter(d=>d.kind==='audioinput'))}).catch(()=>{});
  update();navigator.mediaDevices?.addEventListener('devicechange',update);
  return()=>{active=false;navigator.mediaDevices?.removeEventListener('devicechange',update)};
 },[track]);
 useEffect(()=>{
  if(!track){return}
  let active=true,ctx,source,timer;
  try{
   ctx=new AudioContext();const analyser=ctx.createAnalyser();analyser.fftSize=512;
   source=ctx.createMediaStreamSource(new MediaStream([track]));source.connect(analyser);
   const samples=new Float32Array(analyser.fftSize);
   ctx.resume().catch(()=>{});
   timer=setInterval(()=>{if(!active)return;analyser.getFloatTimeDomainData(samples);let sum=0;for(const n of samples)sum+=n*n;setLevel(Math.min(100,Math.sqrt(sum/samples.length)*350));setInputState(track.muted?'unavailable':ctx.state!=='running'?'paused':'ready')},150);
  }catch{timer=setTimeout(()=>{if(active)setInputState('unavailable')},0)}
  return()=>{active=false;clearInterval(timer);source?.disconnect();ctx?.close().catch(()=>{})};
 },[track]);
 return <div className="mm-invite-backdrop" onClick={onClose}><section className="mm-invite-card mm-audio-settings" role="dialog" aria-label="Audio settings" aria-modal="true" onClick={e=>e.stopPropagation()}><header><div><span className="eyebrow">MEETING AUDIO</span><h2>Audio settings</h2></div><button className="mm-secondary" aria-label="Close audio settings" onClick={onClose}><CloseIcon/></button></header><label>Microphone<select aria-label="Microphone device" value={selected} onChange={e=>onSelect(e.target.value)}><option value="">System default microphone</option>{devices.filter(d=>d.deviceId&&d.deviceId!=='default').map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||'Microphone '+(i+1)}</option>)}</select></label><p>Input level: {track?(inputState==='unavailable'?'Microphone unavailable':inputState==='paused'?'Click to activate audio meter':level>1?'Signal detected':'No sound detected — speak into your microphone'):'Microphone is muted. Unmute to test your input.'}</p><meter aria-label="Microphone input level" min="0" max="100" value={track?level:0}/><label className="mm-audio-option"><input type="checkbox" checked={raw} onChange={e=>onRaw(e.target.checked)}/> Headphones mode (disable echo cancellation and noise suppression)</label><small>Only use headphones mode with headphones. On the same laptop, echo cancellation can suppress sound between tabs.</small>{joined&&<p aria-live="polite">Audio transport: {transport||'Waiting for a participant'}.</p>}<small>Your microphone is never enabled by opening this panel. Device changes apply on the next unmute.</small></section></div>
}
function CallClock({started}) {
 const [seconds,setSeconds]=useState(0);
 useEffect(()=>{const interval=setInterval(()=>setSeconds(Math.max(0,Math.floor((Date.now()-started)/1000))),1000);return()=>clearInterval(interval)},[started]);
 return <span className="mm-call-clock"><AccessTimeIcon/>{Math.floor(seconds/60).toString().padStart(2,'0')}:{(seconds%60).toString().padStart(2,'0')}</span>
}
export default function VideoMeet({entry='guest',create=false,resume=null}){
 const {url:room}=useParams(),navigate=useNavigate(),{userData}=useContext(AuthContext);
 const [name,setName]=useState(resume?.name||(entry==='account'?(userData?.name||''):'')),[joined,setJoined]=useState(false),[status,setStatus]=useState('Ready to join'),[error,setError]=useState(''),[notice,setNotice]=useState(''),[camera,setCamera]=useState(false),[mic,setMic]=useState(false),[sharing,setSharing]=useState(false),[chatOpen,setChatOpen]=useState(false),[messages,setMessages]=useState([]),[message,setMessage]=useState(''),[participants,setParticipants]=useState([]),[localStream,setLocalStream]=useState(null),[busy,setBusy]=useState(false),[hostId,setHostId]=useState(null),[selfId,setSelfId]=useState(null),[peopleOpen,setPeopleOpen]=useState(false),[roster,setRoster]=useState([]),[started,setStarted]=useState(null),[inviteOpen,setInviteOpen]=useState(false),[waiting,setWaiting]=useState(false),[requests,setRequests]=useState([]),[qaAudio,setQaAudio]=useState("");
 const socket=useRef(null),peers=useRef(new Map()),media=useRef({audio:null,video:null,screen:null}),mounted=useRef(true),joining=useRef(false),mediaBusy=useRef(false),hasJoined=useRef(false),guestKey=useRef(resume?.guestKey||null),resumeAttempt=useRef(Boolean(resume)),meetingStarted=useRef(resume?.started||null),joinRetry=useRef(null),removed=useRef(false),rtcIce=useRef(iceServers);
 const [pinnedId,setPinnedId]=useState(null),[audioSettings,setAudioSettings]=useState(false),[micDevice,setMicDevice]=useState(""),[rawMic,setRawMic]=useState(false),[micTrack,setMicTrack]=useState(null),[audioTransport,setAudioTransport]=useState(""); const syntheticMedia=import.meta.env.DEV&&['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).get('testMedia')==='1';
 const valid=validRoom(room), invite=valid?location.origin+'/join/'+encodeURIComponent(room):'';
 function refresh(){if(mounted.current)setParticipants([...peers.current.values()].map(p=>({id:p.id,name:p.name,stream:p.stream,connection:p.pc.connectionState})))}
  useEffect(()=>{
  if(!joined)return;
  let active=true,prevTx=0,prevRx=0;const timer=setInterval(async()=>{let tx=0,rx=0,energy=0;for(const p of peers.current.values()){try{for(const report of (await p.pc.getStats()).values()){if(report.kind!=='audio')continue;if(report.type==='outbound-rtp')tx+=report.packetsSent||0;if(report.type==='inbound-rtp'){rx+=report.packetsReceived||0;energy+=report.totalAudioEnergy||0}}}catch{/* Peer closing */}}if(active){if(syntheticMedia)setQaAudio('QA audio: sent '+tx+' / received '+rx+' / energy '+energy.toFixed(6));setAudioTransport(peers.current.size?((tx>prevTx?'Sending audio':'No outgoing packets')+' · '+(rx>prevRx?'Receiving audio':'No incoming packets')):'Waiting for a participant');prevTx=tx;prevRx=rx}},1000);return()=>{active=false;clearInterval(timer)};
 },[syntheticMedia,joined]);
 function localPreview(){if(mounted.current)setLocalStream(new MediaStream([media.current.screen||media.current.video].filter(Boolean)))}
 function removePeer(id){const p=peers.current.get(id);if(p){p.pc.close();peers.current.delete(id);setPinnedId(current=>current===id?null:current);refresh()}}
 function clearPeers(){for(const p of peers.current.values())p.pc.close();peers.current.clear();setPinnedId(null);refresh()}
 function stopMedia(){for(const key of ['audio','video','screen']){const t=media.current[key];if(t){t.onended=null;t.stop();media.current[key]=null}}}
 function teardown(){clearMeetingSession(room,guestKey.current);clearTimeout(joinRetry.current);joining.current=false;hasJoined.current=false;const s=socket.current;socket.current=null;if(s){s.removeAllListeners();if(s.connected)s.timeout(1000).emit('leave-call',()=>s.disconnect());else s.disconnect()}clearPeers();stopMedia()}
 useEffect(()=>{mounted.current=true;const peerMap=peers.current,tracks=media.current;return()=>{mounted.current=false;joining.current=false;hasJoined.current=false;clearTimeout(joinRetry.current);const s=socket.current;socket.current=null;if(s){s.removeAllListeners();s.disconnect()}for(const p of peerMap.values())p.pc.close();peerMap.clear();for(const k of ['audio','video','screen']){if(tracks[k]){tracks[k].onended=null;tracks[k].stop();tracks[k]=null}}}},[room]);
 function send(id,payload){socket.current?.emit('signal',id,payload)}
 function ensurePeer(id,displayName='Participant'){
  if(id===socket.current?.id)return null;
  let p=peers.current.get(id);if(p){if(displayName!=='Participant')p.name=displayName;refresh();return p}
  const pc=new RTCPeerConnection({iceServers:rtcIce.current}),stream=new MediaStream();
  p={id,name:displayName,pc,stream,audio:null,video:null,pending:[],chain:Promise.resolve()};
  peers.current.set(id,p);
  pc.onicecandidate=e=>{if(e.candidate)send(id,{ice:e.candidate.toJSON()})};
  pc.ontrack=e=>{const tracks=p.stream.getTracks();if(!tracks.some(t=>t.id===e.track.id))p.stream=new MediaStream([...tracks,e.track]);refresh()};
  pc.onconnectionstatechange=()=>{refresh();if(pc.connectionState==='failed')setError('A peer connection failed. Rejoin the meeting; some networks require TURN relay.')};
  refresh();return p;
 }
 function enqueue(p,fn){if(!p)return;p.chain=p.chain.then(async()=>{if(p.pc.signalingState!=='closed')await fn()}).catch(()=>{if(mounted.current)setError('Peer connection could not be negotiated. Rejoin if needed.')})}
 async function attachNegotiatedTracks(p,makeOffer){
  for(const kind of ['audio','video']){
   let tx=p.pc.getTransceivers().find(t=>t.receiver.track.kind===kind&&!t.stopped&&(makeOffer||t.mid!==null));
   if(!tx&&makeOffer)tx=p.pc.addTransceiver(kind,{direction:'sendrecv'});
   if(!tx)continue;
   tx.direction='sendrecv';p[kind]=tx.sender;await tx.sender.replaceTrack(kind==='audio'?media.current.audio:(media.current.screen||media.current.video));
  }
 }
 function offer(p){enqueue(p,async()=>{await attachNegotiatedTracks(p,true);await p.pc.setLocalDescription(await p.pc.createOffer());send(p.id,{sdp:p.pc.localDescription.toJSON()})})}
 function onSignal(id,payload){const p=ensurePeer(id);enqueue(p,async()=>{
  if(payload.sdp){await p.pc.setRemoteDescription(payload.sdp);for(const candidate of p.pending.splice(0))await p.pc.addIceCandidate(candidate).catch(()=>{});if(payload.sdp.type==='offer'){await attachNegotiatedTracks(p,false);await p.pc.setLocalDescription(await p.pc.createAnswer());send(p.id,{sdp:p.pc.localDescription.toJSON()})}}
  if(payload.ice){if(p.pc.remoteDescription)await p.pc.addIceCandidate(payload.ice);else if(p.pending.length<128)p.pending.push(payload.ice)}
 })}
 async function replace(kind,track){const tasks=[];for(const p of peers.current.values()){tasks.push(p.chain.then(async()=>{if(p.pc.signalingState!=='closed'&&p[kind]){const latest=kind==='audio'?media.current.audio:(media.current.screen||media.current.video);await p[kind].replaceTrack(latest===track?track:latest)}}).catch(()=>{if(mounted.current)setError('Unable to update media for a participant')}));p.chain=tasks.at(-1)}await Promise.all(tasks)}
 async function toggle(kind){
  if(mediaBusy.current)return;mediaBusy.current=true;setError('');
  try{
   const current=media.current[kind];if(current){current.onended=null;current.stop();media.current[kind]=null;if(kind==='audio'){setMic(false);setMicTrack(null);await replace('audio',null)}else{setCamera(false);if(!media.current.screen)await replace('video',null);localPreview()}return}
   if(!syntheticMedia&&!navigator.mediaDevices?.getUserMedia)throw Error('Camera and microphone require HTTPS or localhost.');
   const stream=syntheticMedia?(kind==='audio'?await (await import('../utils/testMedia.js')).createTestAudioStream(): (await import('../utils/testMedia.js')).createTestVideoStream()):await navigator.mediaDevices.getUserMedia(kind==='audio'?{audio:{...(micDevice?{deviceId:{exact:micDevice}}:{}),echoCancellation:!rawMic,noiseSuppression:!rawMic,autoGainControl:!rawMic,channelCount:{ideal:1}},video:false}:{audio:false,video:true});
   if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return}
   const track=kind==='audio'?stream.getAudioTracks()[0]:stream.getVideoTracks()[0];if(!track)throw Error('No media device found.');
   media.current[kind]=track;track.onended=()=>{if(media.current[kind]!==track)return;media.current[kind]=null;if(kind==='audio'){setMic(false);setMicTrack(null);replace('audio',null)}else{setCamera(false);if(!media.current.screen)replace('video',null);localPreview()}};
   if(kind==='audio'){track.enabled=true;setMicTrack(track);setMic(true);await replace('audio',track)}else{setCamera(true);if(!media.current.screen)await replace('video',track);localPreview()}
  }catch(e){if(mounted.current)setError(e.name==='NotAllowedError'?'Permission denied. You can join without camera or microphone.':e.message||'Media device unavailable.')}finally{mediaBusy.current=false}
 }
 async function stopScreen(){const track=media.current.screen;if(track){track.onended=null;track.stop();media.current.screen=null}if(mounted.current){setSharing(false);localPreview();await replace('video',media.current.video)}}
 async function toggleScreen(){
  if(mediaBusy.current)return;mediaBusy.current=true;setError('');try{if(media.current.screen){await stopScreen();return}
  if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Screen sharing is unavailable in this browser.');
  const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return}
  const track=stream.getVideoTracks()[0];if(!track)throw Error('No screen was selected');media.current.screen=track;track.onended=()=>{if(media.current.screen===track)stopScreen()};setSharing(true);localPreview();await replace('video',track)
  }catch(e){if(mounted.current)setError(e.name==='NotAllowedError'?'Screen sharing cancelled.':e.message||'Unable to share screen.')}finally{mediaBusy.current=false}
 }
 async function join(e){
  e?.preventDefault();if(joining.current||!valid)return;const display=name.trim();if(!display||display.length>60){setError('Enter your name (up to 60 characters).');return}if(!window.RTCPeerConnection){setError('WebRTC is not available in this browser.');return}
  joining.current=true;removed.current=false;setBusy(true);setError('');setStatus('Connecting…');if(!guestKey.current)guestKey.current=crypto.randomUUID();
  rtcIce.current=iceServers;const auth=entry==='account'?sessionStorage.getItem('manthan_token'):null;if(auth){try{const res=await fetch(server+'/api/v1/users/ice',{method:'POST',headers:{Authorization:'Bearer '+auth},signal:AbortSignal.timeout(6500)});if(res.ok){const data=await res.json();if(Array.isArray(data.iceServers)&&data.iceServers.length)rtcIce.current=data.iceServers}}catch{/* Direct STUN fallback */}}if(!mounted.current||!joining.current)return;const s=io(server,{autoConnect:false,reconnection:true,timeout:10000});socket.current=s;
 const completeJoin=result=>{setWaiting(false);setMessages(result.messages||[]);setHostId(result.hostId);setSelfId(s.id);setRoster(result.participants||[]);hasJoined.current=true;resumeAttempt.current=false;meetingStarted.current ||= Date.now();saveMeetingSession(room,{entry,name:display,guestKey:guestKey.current,started:meetingStarted.current,username:userData?.username});setStarted(meetingStarted.current);setJoined(true);setBusy(false);setStatus('Connected');setNotice('');for(const p of result.participants||[])if(p.id!==s.id)offer(ensurePeer(p.id,p.name))};
  s.on('admitted',completeJoin);
  s.on('admission-denied',({message})=>{clearMeetingSession(room,guestKey.current);resumeAttempt.current=false;setError(message||'The host declined your request');setWaiting(false);setBusy(false);setJoined(false);setStatus('Not admitted');joining.current=false;stopMedia();setCamera(false);setMic(false);setLocalStream(null);s.disconnect()});
  s.on('waiting-room',list=>{setRequests(Array.isArray(list)?list:[])});
  s.on('connect',()=>{clearPeers();setRequests([]);setStatus('Joining meeting.');let attempts=0;const attempt=()=>{if(socket.current!==s||!s.connected||!joining.current)return;s.timeout(10000).emit('join-call',{room,name:display,guestKey:guestKey.current,create:create&&!hasJoined.current&&!resumeAttempt.current},(err,result)=>{
   if(socket.current!==s||!s.connected||!joining.current)return;
   if((err||result?.retryable)&&(resumeAttempt.current||hasJoined.current)&&attempts++<20){setStatus('Restoring meeting.');joinRetry.current=setTimeout(attempt,3000);return}
   if(err||!result?.ok){clearMeetingSession(room,guestKey.current);resumeAttempt.current=false;setError(result?.message||'Unable to restore meeting. Ask the host for a current invite.');setWaiting(false);setBusy(false);setJoined(false);joining.current=false;stopMedia();setCamera(false);setMic(false);setSharing(false);setLocalStream(null);s.disconnect();return}
   if(result.waiting){setWaiting(true);setJoined(false);setStatus('Waiting for host approval');return}completeJoin(result);
  })};attempt()});
  s.on('room-state',state=>{setHostId(state.hostId);setRoster(state.participants||[]);for(const member of state.participants||[])if(member.id!==s.id&&peers.current.has(member.id)){peers.current.get(member.id).name=member.name}refresh()});
  s.on('removed-from-room',()=>{removed.current=true;setError('The meeting host removed you.');setStatus('Removed by host');setJoined(false);setBusy(false);setCamera(false);setMic(false);setSharing(false);setLocalStream(null);teardown()});
  s.on('user-joined',p=>ensurePeer(p.id,p.name));s.on('user-left',removePeer);s.on('signal',onSignal);
  s.on('chat-message',m=>setMessages(old=>old.some(x=>x.id===m.id)?old:[...old.slice(-99),m]));
  s.on('disconnect',reason=>{clearTimeout(joinRetry.current);if(removed.current)return;clearPeers();setStatus('Reconnecting…');if(reason==='io server disconnect'){setError('Disconnected from meeting. Rejoin to continue.');setJoined(false);joining.current=false;setBusy(false)}});
  s.on('connect_error',()=>{setStatus('Connection unavailable');setError('Could not reach the meeting server. Check your connection.');setBusy(false);if(!hasJoined.current&&!resumeAttempt.current){joining.current=false;s.disconnect()}});
  s.connect();
 }
 const refreshSession=useEffectEvent(()=>{if(hasJoined.current&&guestKey.current)saveMeetingSession(room,{entry,name,guestKey:guestKey.current,started:meetingStarted.current,username:userData?.username})});
 useEffect(()=>{if(!joined)return;const timer=setInterval(()=>refreshSession(),15000);const refreshOnHide=()=>{if(document.visibilityState==='hidden')refreshSession()};document.addEventListener('visibilitychange',refreshOnHide);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refreshOnHide)}},[joined,room]);
 const autoResume=useEffectEvent(()=>{if(resume&&!joining.current)join()});
 useEffect(()=>{const timer=setTimeout(()=>autoResume(),0);return()=>clearTimeout(timer)},[room]);
   async function copyInvite(){try{await navigator.clipboard.writeText(invite);setNotice('Meeting link copied. Share it with invited participants.')}catch{setInviteOpen(true);setNotice('Select the link and copy it manually.')}}
 async function shareInvite(){if(!navigator.share){setInviteOpen(true);return}try{await navigator.share({title:'Join my ManthanMeet meeting',text:'Join this meeting using the invite link.',url:invite})}catch(e){if(e.name!=='AbortError')setInviteOpen(true)}}
 function chat(e){e.preventDefault();if(!message.trim()||!socket.current?.connected)return;socket.current.timeout(5000).emit('chat-message',message,(err,res)=>{if(err||!res?.ok)setError(res?.message||'Message not sent');else setMessage('')})}
 function decideAdmission(id,admit){if(hostId!==selfId||!socket.current?.connected)return;socket.current.timeout(5000).emit('admission-decision',{id,admit},(err,res)=>{if(err||!res?.ok)setError(res?.message||'Unable to update request');else setNotice(admit?'Participant admitted.':'Request declined.')})}
 function cancelWaiting(){teardown();setWaiting(false);setBusy(false);setStatus('Ready to join');setCamera(false);setMic(false);setLocalStream(null)}
 function removeParticipant(p){if(hostId!==selfId||p.id===selfId||!socket.current?.connected)return;if(!window.confirm('Remove '+p.name+' from this meeting?'))return;socket.current.timeout(5000).emit('remove-participant',p.id,(err,res)=>{if(err||!res?.ok)setError(res?.message||'Unable to remove participant');else setNotice(p.name+' was removed from the meeting')})}
 const tileCount=Math.max(1,participants.length),cols=tileCount<=2?tileCount:tileCount<=4?2:3,rows=Math.ceil(tileCount/cols),mobileCols=tileCount<=2?1:2,mobileRows=Math.ceil(tileCount/mobileCols),thumbCount=Math.max(1,participants.length-1),thumbCols=Math.min(3,thumbCount),thumbRows=Math.ceil(thumbCount/thumbCols);const activePin=participants.some(p=>p.id===pinnedId)?pinnedId:null;function togglePin(id){setPinnedId(current=>current===id?null:id)}
 const isHost=hostId!==null&&selfId===hostId;
 function end(){teardown();navigate(entry==='account'&&sessionStorage.getItem('manthan_token')?'/home':'/',{replace:true})}
 if(!valid)return <main className="mm-lobby"><h1>Invalid meeting code</h1><Link to="/">Return home</Link></main>;
 return <div className={"mm-call"+(joined?" mm-in-meeting":"")}><header className="mm-call-header"><Brand subtitle="Meeting room"/><div>{joined&&started&&<CallClock started={started}/>}<span className={"mm-status"+(status==="Connected"?" mm-online":"")}><i/>{status}</span><button className="mm-secondary" onClick={()=>setInviteOpen(v=>!v)} aria-expanded={inviteOpen}><ShareIcon/> Share invite</button><button className="mm-secondary" aria-label="Audio settings" onClick={()=>setAudioSettings(v=>!v)}><VolumeUpIcon/> Audio</button></div></header>{audioSettings&&<MicSettings track={mic?micTrack:null} selected={micDevice} onSelect={setMicDevice} raw={rawMic} onRaw={setRawMic} joined={joined} transport={audioTransport} onClose={()=>setAudioSettings(false)}/>}
  {inviteOpen&&<div className="mm-invite-backdrop" onClick={()=>setInviteOpen(false)}><section className="mm-invite-card" role="dialog" aria-label="Share meeting invite" aria-modal="true" onClick={e=>e.stopPropagation()}><header><div><span className="eyebrow">INVITE PARTICIPANTS</span><h2>Share meeting invite</h2></div><button className="mm-secondary" aria-label="Close invite" onClick={()=>setInviteOpen(false)}><CloseIcon/></button></header><p>Send this link so participants can open the meeting lobby directly.</p><label>Meeting link<input aria-label="Meeting invite link" value={invite} readOnly onFocus={e=>e.target.select()}/></label><div className="mm-invite-actions"><button className="mm-primary" onClick={copyInvite}><ContentCopyIcon/> Copy link</button>{typeof navigator.share==='function'&&<button className="mm-secondary" onClick={shareInvite}><ShareIcon/> Share via apps</button>}</div>{['localhost','127.0.0.1'].includes(location.hostname)&&<small>This is a local link; it works on this computer only. Use the deployed HTTPS link for other devices.</small>}</section></div>}
 <div className="mm-toasts"><Toast message={notice} clear={setNotice}/><Toast message={error} clear={setError} kind="error"/></div>
 {!joined?<main className="mm-lobby"><div><span className="eyebrow">PRE-JOIN LOBBY</span><h1>Ready to meet?</h1><p>Meeting code: <strong>{room}</strong></p><p>Camera and mic are off until you enable them. You can join without either.</p>{syntheticMedia&&<p className="mm-status">Local synthetic media test - no camera or microphone used</p>}<Tile stream={localStream} label={name.trim()||'You'} self status={camera?'Camera on':'Camera off'}/><div className="mm-controls"><button title={camera?'Turn camera off':'Turn camera on'} aria-pressed={camera} aria-label={camera?'Turn camera off':'Turn camera on'} onClick={()=>toggle('video')}>{camera?<VideocamIcon/>:<VideocamOffIcon/>}<small>Camera</small></button><button title={mic?'Mute microphone':'Unmute microphone'} aria-pressed={mic} aria-label={mic?'Mute mic':'Unmute mic'} onClick={()=>toggle('audio')}>{mic?<MicIcon/>:<MicOffIcon/>}</button></div></div><form onSubmit={join}><h2>Join meeting</h2><label>Your display name<input value={name} onChange={e=>setName(e.target.value)} required maxLength={60} placeholder="Your name"/></label><button className="mm-primary" disabled={busy}>{waiting?'Waiting for host approval':busy?'Connecting.':'Join now'}</button>{waiting&&<><p role="status">The host will be notified. You will enter once admitted.</p><button type="button" className="mm-secondary" onClick={cancelWaiting}>Cancel request</button></>}<p>Only share meeting links with people you invite.</p></form></main>:<main className="mm-meeting"><section className={"mm-video-grid"+(participants.length?(activePin?(" mm-focus"+(participants.length===1?" mm-focus-only":"")):" mm-gallery"):"")} style={{"--gallery-cols":cols,"--gallery-rows":rows,"--mobile-cols":mobileCols,"--mobile-rows":mobileRows,"--thumb-count":thumbCount,"--thumb-cols":thumbCols,"--thumb-rows":thumbRows}}><Tile stream={localStream} label={name} self host={isHost} status={sharing?'Presenting':camera?'Camera on':'Camera off'}/>{!participants.length&&<div className="mm-waiting"><h2>Waiting for others to join</h2><p>Share the invite link with your participants.</p><button className="mm-primary" onClick={()=>setInviteOpen(true)}><ShareIcon/> Share invite link</button></div>}{participants.map(p=><Tile key={p.id} stream={p.stream} qa={syntheticMedia} label={p.name} host={hostId===p.id} pinned={activePin===p.id} onPin={()=>togglePin(p.id)} status={p.connection==="connected"?"Connected":p.connection}/>)}</section>{isHost&&requests.length>0&&<aside className="mm-admissions" aria-label="Waiting room"><header><div><span className="eyebrow">HOST CONTROLS</span><h2>Waiting to join <span>{requests.length}</span></h2></div></header>{requests.map(p=><article key={p.id}><strong>{p.name}</strong><div><button className="mm-secondary" onClick={()=>decideAdmission(p.id,false)}>Decline</button><button className="mm-primary" onClick={()=>decideAdmission(p.id,true)}>Admit</button></div></article>)}</aside>}{peopleOpen&&<aside className="mm-people"><header><h2>Participants <span>{roster.length}</span></h2><button aria-label="Close participants" onClick={()=>setPeopleOpen(false)}><CloseIcon/></button></header><div>{roster.map(p=><article key={p.id}><span className="mm-person-avatar">{p.name[0]?.toUpperCase()}</span><div><b>{p.name}{p.id===selfId?' (you)':''}</b><small>{p.id===hostId?'Host':'Guest'}</small></div>{isHost&&p.id!==selfId&&<button className="mm-remove" onClick={()=>removeParticipant(p)}>Remove</button>}</article>)}</div></aside>}{chatOpen&&<aside className="mm-chat"><header><h2>Meeting chat</h2><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header><div className="mm-chat-list">{messages.length?messages.map(m=><article key={m.id}><b>{m.sender}</b><small>{new Date(m.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small><p>{m.data}</p></article>):<p>No messages yet. Say hello.</p>}</div><form onSubmit={chat}><input aria-label="Message" placeholder="Write a message" maxLength={1000} value={message} onChange={e=>setMessage(e.target.value)}/><button className="mm-primary">Send</button></form></aside>}</main>}
 {joined&&<footer className="mm-call-footer"><span>{syntheticMedia&&qaAudio&&<small className="mm-qa-stats">{qaAudio}<br/></small>}{participants.length+1} participant{participants.length?'s':''}</span><div className="mm-controls"><button title={mic?'Mute microphone':'Unmute microphone'} aria-pressed={mic} aria-label={mic?'Mute mic':'Unmute mic'} onClick={()=>toggle('audio')}>{mic?<MicIcon/>:<MicOffIcon/>}<small>{mic?"Mute":"Unmute"}</small></button><button title={camera?'Turn camera off':'Turn camera on'} aria-pressed={camera} aria-label={camera?'Turn camera off':'Turn camera on'} onClick={()=>toggle('video')}>{camera?<VideocamIcon/>:<VideocamOffIcon/>}<small>Camera</small></button><button title={sharing?'Stop sharing':'Share screen'} aria-label={sharing?'Stop sharing':'Share screen'} onClick={toggleScreen}>{sharing?<StopScreenShareIcon/>:<ScreenShareIcon/>}<small>Present</small></button><button title="Meeting chat" aria-label="Meeting chat" aria-pressed={chatOpen} onClick={()=>{setPeopleOpen(false);setChatOpen(!chatOpen)}}><ChatIcon/><small>Chat</small></button><button title="Participants" aria-label="Participants" aria-pressed={peopleOpen} onClick={()=>{setChatOpen(false);setPeopleOpen(!peopleOpen)}}><GroupsIcon/><small>People</small></button><button title="Leave call" className="mm-end" aria-label="Leave meeting" onClick={end}><CallEndIcon/><small>Leave</small></button></div><span className="mm-call-room"><small>MEETING CODE</small><b>{room}</b></span></footer>}</div>
}
