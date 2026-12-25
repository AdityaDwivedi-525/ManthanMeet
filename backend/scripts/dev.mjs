import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from 'node:process';
const root=fileURLToPath(new URL('../',import.meta.url));
if(existsSync(join(root,'.env'))) loadEnvFile(join(root,'.env'));
const check=()=>new Promise(resolve=>{
 const socket=connect({host:'127.0.0.1',port:27028});
 const done=ok=>{socket.destroy();resolve(ok)};
 socket.setTimeout(400,()=>done(false));socket.once('connect',()=>done(true));socket.once('error',()=>done(false));
});
if(process.env.MONGODB_URI==='mongodb://127.0.0.1:27028/manthanmeet_local' && !(await check())){
 const data=join(process.env.LOCALAPPDATA||'', 'ManthanMeet','mongo-data');
 const mongo=process.env.MANTHAN_MONGOD_PATH||'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
 if(process.platform!=='win32'||!existsSync(data)||!existsSync(mongo)){
  console.error('Start the local MongoDB instance on port 27028 or configure MONGODB_URI in backend/.env.');process.exit(1);
 }
 console.log('Starting persistent local ManthanMeet MongoDB...');
 const db=spawn(mongo,['--bind_ip','127.0.0.1','--port','27028','--dbpath',data,'--logpath',join(data,'..','mongo.log'),'--logappend'],{detached:true,stdio:'ignore',windowsHide:true});
 db.on('error',()=>console.error('Could not start local MongoDB.'));db.unref();
 let ready=false;for(let i=0;i<30;i++){if(await check()){ready=true;break}await new Promise(r=>setTimeout(r,350))}
 if(!ready){console.error('Local MongoDB did not become ready. Check the database log.');process.exit(1)}
}
const node=spawn(process.execPath,[join(root,'node_modules','nodemon','bin','nodemon.js'),'src/app.js'],{cwd:root,env:process.env,stdio:'inherit'});
node.on('error',()=>{console.error('Unable to start nodemon. Run npm install in backend.');process.exitCode=1});
node.on('exit',code=>{process.exitCode=code||0});
