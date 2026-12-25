import {createApp} from './src/app.js';
import {memoryStore} from './test/memory-store.js';
import bcrypt from 'bcrypt';
if(process.env.NODE_ENV==='production')throw Error('Demo is not allowed in production');
const store=memoryStore();
await store.createUser({name:'Demo Owner',username:'demo',password:await bcrypt.hash('ManthanDemo-2026',12)});
const {server}=createApp({store});
server.listen(8080,'127.0.0.1',()=>console.log('Local isolated demo ready on 8080'));
