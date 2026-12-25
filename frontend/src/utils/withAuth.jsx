import {Navigate} from 'react-router-dom';
export default function withAuth(WrappedComponent){
 return function AuthComponent(props){return sessionStorage.getItem('manthan_token')?<WrappedComponent {...props}/>:<Navigate to="/auth" replace/>};
}
