import {useEffect,useRef,useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import Markdown from 'react-markdown'
import highlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import Practice from './Practice'
import Navbar from './Navbar'
import {tutorAPI} from '../../api/calls'
import './tutor.css'

function Code({children}) {
  const ref = useRef()
  const [label,setLabel] = useState('Copy code')
  async function copy(){
    try { await navigator.clipboard.writeText(ref.current.textContent); setLabel('Copied') }
    catch { setLabel('Select code manually') }
  }
  return <div className="my-4 overflow-hidden rounded-xl bg-slate-900 text-white">
    <div className="flex items-center justify-between px-4 py-1 text-xs">
      {children.props?.className?.match(/language-(\S+)/)?.[1] || 'Code'}
      <button onClick={copy}>{label}</button>
    </div>
    <pre ref={ref} className="overflow-auto">{children}</pre>
  </div>
}
const actions = ['Explain Problem','Find an Approach','Dry Run','Explain Time Complexity','Show Optimized Solution']
const hints = ['Give Me a Hint','Next hint · Approach','Next hint · Algorithm','Level 4 · Solution']

export default function Tutor(){
  const location = useLocation()
  return <><Navbar/><main className="tutor mx-auto max-w-6xl p-3 sm:p-6">
    {localStorage.getItem('token') ? <Session key={location.key} location={location}/> :
      <Link className="text-[var(--theme-accent)]" to="/login">Sign in to use AI Tutor →</Link>}
  </main></>
}

function Session({location}){
  const [problem,setProblem] = useState(new URLSearchParams(location.search).get('problem') || undefined)
  const [history,setHistory] = useState([])
  const [setup,setSetup] = useState(false)
  const [topic,setTopic] = useState('Arrays')
  const [difficulty,setDifficulty] = useState('Easy')
  const [plan,setPlan] = useState(null)
  const [review,setReview] = useState(false)
  const [chat,setChat] = useState(null)
  const [language,setLanguage] = useState('Python')
  const [text,setText] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const feed = useRef()
  const level = chat?.level || 0
  useEffect(()=>{ feed.current.scrollTop = feed.current.scrollHeight },[chat,busy])
  const interview = chat?.interview?.topic ? chat.interview : null
  useEffect(()=>{
    let active = true
    tutorAPI().then(list=>{if(active) setHistory(list)})
      .catch(e=>{if(active) setError(e.message)})
    return ()=>{active=false}
  },[chat])
  function open(item=null){
    setChat(item)
    setProblem(item?.problem)
    setReview(false)
    setSetup(false)
    setText('')
    setError('')
  }
  async function manage(item,method='GET'){
    let body
    if(method==='PATCH'){
      const title=window.prompt('Conversation title (up to 80 characters)',item.title)
      if(!title?.trim()) return
      body={title}
    }
    if(method==='DELETE' && !window.confirm('Delete this conversation permanently?')) return
    setBusy(true)
    try {
      const result=await tutorAPI('/'+item._id,method,body)
      if(method==='GET') open(result)
      if(method==='PATCH'){
        setHistory(history.map(h=>h._id===item._id?result:h))
        if(chat?._id===item._id) setChat(result)
      }
      if(method==='DELETE'){
        setHistory(history.filter(h=>h._id!==item._id))
        if(chat?._id===item._id) open()
      }
    } catch(e){setError(e.message)}
    finally {setBusy(false)}
  }
  async function send(action){
    setBusy(true)
    setError('')
    try {
      const result = await tutorAPI('','POST',{conversation:chat?._id,problem,language,text,action,topic,difficulty})
      setChat(result)
      setSetup(false)
      if(action==='review') setReview(false)
      if(!actions.includes(action)) setText('')
    } catch(e){setError(e.message)}
    finally {setBusy(false)}
  }
  return <div className="grid gap-4 md:grid-cols-[230px_minmax(0,1fr)]">
    <aside className="min-w-0">
      <button className="w-full" disabled={busy} onClick={()=>open()}>＋ New conversation</button>
      <button className="mt-2 w-full" disabled={busy} onClick={()=>{open();setSetup(true)}}>Mock interview</button>
      <button disabled={busy} className="mt-2 w-full" onClick={async()=>{
        try { setPlan(plan?null:await tutorAPI('/practice')) } catch(e){setError(e.message)}
      }}>{plan?'Hide plan':'Recommend practice'}</button>
      {plan && <Practice plan={plan}/>}
      <details className="my-4" open={history.length>0 && window.innerWidth>=768}>
        <summary className="cursor-pointer text-sm text-[var(--theme-muted)]">Recent chats ({history.length})</summary>
        <fieldset disabled={busy} className="mt-2 max-h-[45dvh] min-w-0 overflow-auto">
          {history.map(h=><div key={h._id} className="flex items-center gap-1 py-1">
            <button className="min-w-0 flex-1 truncate text-left" title={h.title} onClick={()=>manage(h)}>{h.title}</button>
            <button aria-label="Rename" title="Rename" onClick={()=>manage(h,'PATCH')}>✎</button>
            <button aria-label="Delete" title="Delete" onClick={()=>manage(h,'DELETE')}>×</button>
          </div>)}
        </fieldset>
      </details>
    </aside>
    <section className="flex min-w-0 flex-col rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] shadow-lg">
      <header className="flex items-center justify-between gap-2 border-b border-[var(--theme-border)] p-4">
        <h1 className="truncate font-semibold">{chat?.title || (problem ? location.state?.problem?.problemName || 'Sheet problem' : 'AI Tutor')}</h1>
        <select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value)}>
          {['Python','Java','C++'].map(l=><option key={l}>{l}</option>)}
        </select>
      </header>
      <div ref={feed} aria-live="polite" className="h-[48dvh] overflow-y-auto p-4 sm:p-6">
        {setup && <fieldset disabled={busy} className="mx-auto grid max-w-md gap-4 py-6">
          <h2 className="text-2xl font-semibold">Mock interview</h2>
          <p>Three rounds with feedback. Respond with an explanation or code.</p>
          <input className="rounded-lg border p-2" aria-label="Topic" placeholder="Topic" maxLength={80} value={topic} onChange={e=>setTopic(e.target.value)}/>
          <select aria-label="Difficulty" value={difficulty} onChange={e=>setDifficulty(e.target.value)}>
            {['Easy','Medium','Hard'].map(d=><option key={d}>{d}</option>)}
          </select>
          <button className="primary" disabled={!topic.trim()} onClick={()=>send('interview')}>Start interview</button>
        </fieldset>}
        {!setup && !chat && <div className="mx-auto max-w-lg py-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-accent)]">DSA · Guided practice</p>
          <h2 className="my-3 text-2xl font-semibold">{problem?'Where are you stuck?':'What do you want to learn?'}</h2>
          <p className="text-[var(--theme-muted)]">{problem?'The tutor uses saved sheet details. Statements and constraints may be missing.':'Try “Walk me through a sliding window with a dry run.”'}</p>
        </div>}
        {chat?.messages.map((m,i)=>m.role==='user' ?
          <p key={i} className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap rounded-xl bg-blue-600 px-4 py-2 text-white">{m.content}</p> :
          <article key={i} className="py-5 leading-7"><Markdown skipHtml disallowedElements={['img','a']} unwrapDisallowed rehypePlugins={[highlight]} components={{pre:Code}}>{m.content}</Markdown></article>)}
        {busy && <p role="status">Working through your request…</p>}
      </div>
      {interview?.finished && <p className="p-4">Interview complete</p>}
      {!setup && !interview?.finished && <fieldset disabled={busy} className="min-w-0 border-t border-[var(--theme-border)] p-3">
        {interview ? <button onClick={()=>send('finish')}>Finish & summarize</button> : <div className="flex flex-wrap gap-2">
          <button onClick={()=>setReview(!review)}>{review?'Back to chat':'Review code'}</button>
          {!review && problem && actions.map(a=><button key={a} onClick={()=>send(a)}>{a}</button>)}
          {!review && (problem || chat) && level<4 && <button onClick={()=>send('hint')}>{hints[level]}</button>}
        </div>}
        <textarea className="my-3 w-full resize-y rounded-xl border border-[var(--theme-border)] p-3" maxLength={8000}
          rows={review?7:2} value={text} onChange={e=>setText(e.target.value)} placeholder={review?'Paste '+language+' code for static review. Remove secrets first.':'Ask a DSA question…'} aria-label="Your message"/>
        <div className="flex items-center justify-between gap-2">
          <small className="text-[var(--theme-muted)]">AI can make mistakes. Check examples yourself.</small>
          <button className="primary" disabled={!text.trim()} onClick={()=>send(review?'review':'ask')}>{review?'Analyze code':'Send ↑'}</button>
        </div>
      </fieldset>}
      {error && <p role="alert" className="p-3 text-red-500">{error}</p>}
    </section>
  </div>
}
