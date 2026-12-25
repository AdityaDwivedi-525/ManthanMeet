import {useEffect} from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import CloseIcon from '@mui/icons-material/Close';
export default function Toast({message,clear,kind='info'}){
 useEffect(()=>{if(!message)return;const timer=setTimeout(()=>clear(''),7000);return()=>clearTimeout(timer)},[message,clear]);
 if(!message)return null;
 return <div className={'mm-toast mm-toast-'+kind} role={kind==='error'?'alert':'status'}>{kind==='error'?<ErrorOutlineIcon/>:<CheckCircleOutlineIcon/>}<span>{message}</span><button type="button" aria-label="Dismiss notification" onClick={()=>clear('')}><CloseIcon/></button></div>
}
