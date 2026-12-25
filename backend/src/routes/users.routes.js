import {createUserRouter,mongoStore} from '../controllers/user.controler.js';
export default createUserRouter(mongoStore);
