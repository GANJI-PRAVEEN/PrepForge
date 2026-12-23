import gfm from 'remark-gfm'
import {Sparkles,Plus,Mic,Compass,CodeXml,ArrowUp,ArrowUpRight,History,MessageSquare,PenLine,Trash2,Network,Layers,Search} from 'lucide-react'
import TreeScene from './TreeScene'
import {createElement,memo,useLayoutEffect,useEffect,useRef,useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import Markdown from 'react-markdown'
import highlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import Practice from './Practice'
import Navbar from './Navbar'
import {tutorAPI} from '../../api/calls'
import './tutor.css'

function SafeLink({href,children}){
  if(href==='/reach-out') return <Link to={href}>{children}</Link>
  if(['https://github.com/GANJI-PRAVEEN','https://www.linkedin.com/in/ganjipraveen22/','mailto:ganjipraveen444@gmail.com'].includes(href))
    return <a href={href} target="_blank" rel="noreferrer">{children}</a>
  return children
}
function Table({children}){
  return <div className="table-scroll"><table>{children}</table></div>
}
const ideas = [
  [Network,'Explore trees','Explain this binary search tree with root 8, children 4 and 12, and leaves 2, 6, 10 and 14. Trace the search for 10.'],
  [Layers,'Sliding window','Show me a sliding window dry run with a table.'],
  [Search,'Binary search','Walk me through binary search with an example.']
]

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
  return <><Navbar/><main className="tutor mx-auto max-w-7xl p-3 sm:p-6">
    {localStorage.getItem('token') ? <Session key={location.key} location={location}/> :
      <Link className="text-[var(--theme-accent)]" to="/login">Sign in to use AI Tutor →</Link>}
  </main></>
}

const Answer = memo(function Answer({content}){
  return <Markdown remarkPlugins={[gfm]} skipHtml disallowedElements={['img']} unwrapDisallowed rehypePlugins={[highlight]} components={{pre:Code,table:Table,a:SafeLink}}>{content}</Markdown>
})

function TypingAnswer({content,follow,feed,finish}){
  const [visible,setVisible] = useState('')
  useEffect(()=>{
    const letters = Array.from(content)
    const duration = Math.min(9500,letters.length*17)
    const start = performance.now()
    const timer = setInterval(()=>{
      const elapsed = performance.now()-start
      if(elapsed>=duration){
        clearInterval(timer)
        finish(false)
      } else {
        setVisible(letters.slice(0,Math.ceil(letters.length*elapsed/duration)).join(''))
      }
    },40)
    return ()=>clearInterval(timer)
  },[content,finish])
  useLayoutEffect(()=>{
    if(follow.current) feed.current.scrollTo(0,feed.current.scrollHeight)
  },[visible,follow,feed])
  return <div aria-hidden="true" className="writing"><Answer content={visible}/></div>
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
  const [pending,setPending] = useState('')
  const [typing,setTyping] = useState(false)
  const [filter,setFilter] = useState('')
  const filtered = history.filter(h=>h.title.toLowerCase().includes(filter.trim().toLowerCase()))
  const follow = useRef(true)
  const feed = useRef()
  const input = useRef()
  const recent = useRef()
  const level = chat?.level || 0
  useLayoutEffect(()=>{
    if(follow.current) feed.current.scrollTop=feed.current.scrollHeight
  },[chat,pending,typing])
  const interview = chat?.interview?.topic ? chat.interview : null
  useEffect(()=>{
    let active = true
    tutorAPI().then(list=>{if(active) setHistory(list)})
      .catch(e=>{if(active) setError(e.message)})
    return ()=>{active=false}
  },[chat])
  function open(item=null){
    setTyping(false)
    follow.current=true
    if(window.innerWidth<768) recent.current.open=false
    setChat(item)
    setProblem(item?.problem)
    setReview(false)
    setSetup(false)
    setText('')
    setError('')
  }
  async function manage(item,method='GET'){
    setTyping(false)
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
    if(busy) return
    follow.current=true
    setTyping(false)
    const question = {
      ask:text, review:'Review my '+language+' code:\n'+text,
      interview:'Start a '+difficulty+' interview on '+topic,
      finish:text.trim() || 'Finish and summarize', hint:hints[level]+' '+text
    }[action] || action
    setPending(question)
    setBusy(true)
    setError('')
    try {
      const result = await tutorAPI('','POST',{conversation:chat?._id,problem,language,text,action,topic,difficulty})
      setTyping(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      setChat(result)
      setSetup(false)
      if(action==='review') setReview(false)
      if(!actions.includes(action)) setText('')
    } catch(e){setError(e.message)}
    finally {
      setPending('')
      setBusy(false)
      requestAnimationFrame(()=>input.current?.focus({preventScroll:true}))
    }
  }
  return <div className="workspace grid gap-5 md:grid-cols-[275px_minmax(0,1fr)]">
    <aside className="rail min-w-0">
      <button className="w-full primary" disabled={busy} onClick={()=>open()}><Plus/> New chat</button>
      <button className="mt-2 w-full" disabled={busy} onClick={()=>{open();setSetup(true)}}><Mic/> Mock interview</button>
      <button disabled={busy} className="mt-2 w-full" onClick={async()=>{
        try { setPlan(plan?null:await tutorAPI('/practice')) } catch(e){setError(e.message)}
      }}><Compass/>{plan?'Hide plan':'Practice plan'}</button>
      {plan && <Practice plan={plan}/>}
      <details ref={recent} className="history" open={window.innerWidth>=768}>
        <summary><History/> Recent chats <span>{history.length}</span></summary>
        {history.length>0 && <label className="chat-search"><Search size={15}/><input type="search" placeholder="Search chats" aria-label="Search chats" value={filter} onChange={e=>setFilter(e.target.value)}/></label>}
        <fieldset disabled={busy} className="min-w-0 max-h-[44dvh] overflow-auto">
          {!filtered.length && <p className="empty-history">{history.length?'No matching chats':'Your first conversation will appear here.'}</p>}
          {filtered.map(h=><div key={h._id} className="chat-row" data-active={h._id===chat?._id}>
            <button className="chat-link" aria-current={h._id===chat?._id?'page':undefined} title={h.title} onClick={()=>manage(h)}>
              <MessageSquare/><span className="min-w-0"><strong className="block truncate">{h.title}</strong>
              {h.updatedAt && <time dateTime={h.updatedAt}>{new Date(h.updatedAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</time>}</span>
            </button>
            <button aria-label="Rename" title="Rename" onClick={()=>manage(h,'PATCH')}><PenLine/></button>
            <button aria-label="Delete" title="Delete" onClick={()=>manage(h,'DELETE')}><Trash2/></button>
          </div>)}
        </fieldset>
      </details>
    </aside>
    <section className="flex min-w-0 flex-col rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] shadow-lg">
      <header className="flex items-center justify-between gap-2 border-b border-[var(--theme-border)] p-4">
        <span className="star"><Sparkles/></span><h1 className="flex-1 truncate font-semibold">{chat?.title || (problem ? location.state?.problem?.problemName || 'Sheet problem' : 'AI Tutor')}</h1>
        <select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value)}>
          {['Python','Java','C++'].map(l=><option key={l}>{l}</option>)}
        </select>
      </header>
      <div ref={feed} aria-live="polite" onScroll={e=>{
        const el=e.currentTarget
        follow.current=el.scrollHeight-el.clientHeight-el.scrollTop<60
      }} className="h-[48dvh] overflow-y-auto p-4 sm:p-6">
        {setup && !pending && <fieldset disabled={busy} className="mx-auto grid max-w-md gap-4 py-6">
          <h2 className="text-2xl font-semibold">Mock interview</h2>
          <p>Three rounds with feedback. Respond with an explanation or code.</p>
          <input className="rounded-lg border p-2" aria-label="Topic" placeholder="Topic" maxLength={80} value={topic} onChange={e=>setTopic(e.target.value)}/>
          <select aria-label="Difficulty" value={difficulty} onChange={e=>setDifficulty(e.target.value)}>
            {['Easy','Medium','Hard'].map(d=><option key={d}>{d}</option>)}
          </select>
          <button className="primary" disabled={!topic.trim()} onClick={()=>send('interview')}>Start interview</button>
        </fieldset>}
        {!setup && !chat && !busy && <>
          <div className="welcome">
            <div>
              <span className="eyebrow"><Sparkles/> Guided practice</span>
              <h2>{problem?'Where are you stuck?':review?'Review your code':<>Learn DSA,<br/><em>one step at a time.</em></>}</h2>
              <p>{problem?'Ask about this sheet problem. Some constraints may be missing.':review?'Paste your solution below for feedback on logic, edge cases and efficiency.':'Explore a concept, trace an algorithm or get a hint when you’re stuck.'}</p>
            </div>
            <TreeScene/>
          </div>
          {!problem && !review && <div className="ideas">
            {ideas.map(([Icon,title,prompt])=><button key={title} onClick={()=>{
              setText(prompt)
              feed.current.closest('section').querySelector('textarea').focus()
            }}>{createElement(Icon)}{title}<ArrowUpRight/></button>)}
          </div>}
        </>}
        {chat?.messages.map((m,i)=>m.role==='user' ?
          <p key={i} className="question">{m.content}</p> :
          <article key={chat._id+'-'+i} className="reply">
            <div className="author"><Sparkles/> AI Tutor</div>
            {typing && i===chat.messages.length-1 ?
              <TypingAnswer content={m.content} follow={follow} feed={feed} finish={setTyping}/> :
              <Answer content={m.content}/>}
          </article>)}
        {pending && <p className="question">{pending}</p>}
        {busy && <div role="status" className="thinking"><Sparkles/>{pending?'Thinking':'Updating chats'}<i/><i/><i/></div>}
      </div>
      {typing && <button className="skip-answer" onClick={()=>setTyping(false)}>Show full answer ↓</button>}
      {interview?.finished && <p className="p-4">Interview complete</p>}
      {!setup && !interview?.finished && <fieldset disabled={busy} className="composer min-w-0 p-3">
        {interview ? <button onClick={()=>send('finish')}>Finish & summarize</button> : <div className="flex flex-wrap gap-2">
          <button onClick={()=>setReview(!review)}><CodeXml/>{review?'Back to chat':'Review code'}</button>
          {!review && problem && actions.map(a=><button key={a} onClick={()=>send(a)}>{a}</button>)}
          {!review && (problem || chat) && level<4 && <button onClick={()=>send('hint')}>{hints[level]}</button>}
        </div>}
        <textarea ref={input} className="my-3 w-full resize-y rounded-xl border border-[var(--theme-border)] p-3" maxLength={8000}
          onKeyDown={e=>{
            if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing && (!review || e.ctrlKey || e.metaKey)){
              e.preventDefault()
              if(text.trim() && !busy) send(review?'review':'ask')
            }
          }} rows={review?7:2} value={pending?'':text} onChange={e=>setText(e.target.value)} placeholder={review?'Paste '+language+' code for static review. Remove secrets first.':chat?'Ask a follow-up…':'Ask a DSA question…'} aria-label="Your message"/>
        <div className="flex items-center justify-between gap-2">
          <small className="text-[var(--theme-muted)]">AI can make mistakes. Check examples yourself.</small>
          <button className="primary" disabled={!text.trim()} onClick={()=>send(review?'review':'ask')}>{review?'Analyze code':'Send'}<ArrowUp/></button>
        </div>
      </fieldset>}
      {error && <p role="alert" className="p-3 text-red-500">{error}</p>}
    </section>
  </div>
}
