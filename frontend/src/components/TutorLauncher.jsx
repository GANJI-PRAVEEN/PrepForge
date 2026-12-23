import {useId} from 'react'
import {Link, useLocation} from 'react-router-dom'
import './launcher.css'

export default function TutorLauncher(){
  const {pathname} = useLocation()
  if (!['/', '/sheet-topics', '/sheet-problems', '/reach-out'].includes(pathname)) return null
  return <div className="tutor-dock">
    <Link className="tutor-launch" to="/tutor" aria-label="Open AI Tutor">
      <span aria-hidden="true">Ask AI Tutor</span>
      <TutorBot/>
    </Link>
  </div>
}

export function TutorBot(){
  const shell = useId()
  return <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id={shell} x2=".35" y2="1">
            <stop stopColor="white"/><stop offset=".62" stopColor="#e1f6ff"/><stop offset="1" stopColor="#9699ff"/>
          </linearGradient>
        </defs>
        <g className="bot-head">
          <path d="M32 20v-7" stroke="#e5fbff" strokeWidth="3"/>
          <circle cx="32" cy="11" r="3.2" fill="#81fff2"/>
          <rect x="8" y="28" width="48" height="14" rx="6" fill="#a2a5ff"/>
          <rect x="12" y="17" width="40" height="35" rx="16" fill={`url(#${shell})`}/>
          <rect x="16" y="23" width="32" height="22" rx="11" fill="#141534"/>
          <path className="bot-eyes" d="M25 31v5m14-5v5" stroke="#72fff1" strokeWidth="4" strokeLinecap="round"/>
          <path d="M29 38q3 3 6 0" fill="none" stroke="#acfaff" strokeWidth="1.5" strokeLinecap="round"/>
        </g>
        <path className="bot-star" d="M51 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9" fill="white"/>
      </svg>
}
