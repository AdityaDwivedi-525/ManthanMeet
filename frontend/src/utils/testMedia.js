/** Local synthetic video QA only: no camera, microphone, personal data, or external source. */
export function createTestVideoStream(){
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;
 const ctx=canvas.getContext('2d'),stream=canvas.captureStream(12),track=stream.getVideoTracks()[0];
 let frame=0;
 const draw=()=>{if(track.readyState==='ended'){clearInterval(timer);return}frame++;ctx.fillStyle='#182f59';ctx.fillRect(0,0,640,360);ctx.fillStyle='#71caff';ctx.beginPath();ctx.arc(50+(frame*6)%530,180,28,0,Math.PI*2);ctx.fill();ctx.font='bold 29px system-ui';ctx.fillStyle='#ffffff';ctx.fillText('MANTHANMEET VIDEO TEST',45,75);ctx.font='20px system-ui';ctx.fillText('Synthetic frame '+frame+' • no camera',45,310)};
 const timer=setInterval(draw,83);draw();return stream;
}

/** Short, quiet synthetic QA signal; no microphone or source recording. */
export async function createTestAudioStream(){
 const context=new AudioContext(),osc=context.createOscillator(),gain=context.createGain(),dest=context.createMediaStreamDestination();
 osc.frequency.value=440;gain.gain.value=.018;osc.connect(gain).connect(dest);osc.start();
 await context.resume();
 const track=dest.stream.getAudioTracks()[0];
 const timer=setInterval(()=>{if(track.readyState==='ended'){clearInterval(timer);osc.stop();context.close().catch(()=>{})}},250);
 return dest.stream;
}