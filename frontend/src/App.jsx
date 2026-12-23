import TutorLauncher from './components/TutorLauncher'
import {lazy, Suspense} from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Login from './components/login.jsx'
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Signup from './components/signup.jsx'
import HomePage from './components/HomePage.jsx';
import TopicsViewPage from './components/topicsViewPage.jsx';
import ProblemsViewPage from './components/problemsViewPage.jsx';
import ReachOutPage from './components/ReachOutPage.jsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import { GoogleOAuthProvider } from '@react-oauth/google';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';

const Tutor = lazy(()=>import('./components/Tutor.jsx'))
const AppRoutes = () => {
  const { theme } = useTheme();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/tutor" element={<Suspense fallback="Loading tutor…"><Tutor/></Suspense>} />
        <Route path='/login' element={<Login />} />
        <Route path='/signup' element={<Signup />} />
        <Route path='/sheet-topics' element={<TopicsViewPage/>} />
        <Route path='/sheet-problems' element={<ProblemsViewPage />} />
        <Route path='/reach-out' element={<ReachOutPage />} />
        <Route path='/' element={<HomePage />} />
      </Routes>
      <TutorLauncher/>
      <ToastContainer theme={theme} />
    </BrowserRouter>
  )
}

function App() {
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <ThemeProvider>
        <AppRoutes />
      </ThemeProvider>
    </GoogleOAuthProvider>
  )
}

export default App
