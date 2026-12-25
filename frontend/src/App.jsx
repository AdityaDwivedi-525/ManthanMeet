import './App.css';
import './theme.css';
import {Routes,Route,Navigate} from 'react-router-dom';
import LandingPage from './pages/landing';
import Authentication from './pages/authentication';
import MeetingEntry from './pages/MeetingEntry.jsx';
import HomeComponent from './pages/home';
import History from './pages/history';
import withAuth from './utils/withAuth.jsx';
const ProtectedHistory=withAuth(History);
const ProtectedHome=withAuth(HomeComponent);
export default function App(){return <Routes><Route path="/" element={<LandingPage/>}/><Route path="/auth" element={<Authentication/>}/><Route path="/home" element={<ProtectedHome/>}/><Route path="/history" element={<ProtectedHistory/>}/><Route path="/join/:url" element={<MeetingEntry/>}/><Route path="/meet/:url" element={<MeetingEntry/>}/><Route path="/:url" element={<MeetingEntry/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes>}
