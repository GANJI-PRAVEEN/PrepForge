import {memo,useState} from 'react'
import {Compass,RefreshCw} from 'lucide-react'
import {tutorAPI} from '../../api/calls'
import {Link} from 'react-router-dom'

const Practice = memo(function Practice(){
  const [open,setOpen] = useState(false)
  const [plan,setPlan] = useState(null)
  const [loading,setLoading] = useState(false)
  const [error,setError] = useState('')
  async function refresh(){
    if(loading) return
    setLoading(true)
    setError('')
    try { setPlan(await tutorAPI('/practice')) }
    catch(e){ setError(e.message) }
    finally { setLoading(false) }
  }
  return <>
    <button className="mt-2 w-full" aria-expanded={open} onClick={()=>{
      setOpen(!open)
      if(!open) refresh()
    }}><Compass/>{open?'Hide plan':'Practice plan'}</button>
    {open && <div className="text-sm">
      <div className="flex items-center justify-between">
        <span role="status">{loading?(plan?'Updating progress…':'Loading practice plan…'):''}</span>
        <button aria-label="Refresh practice plan" disabled={loading} onClick={refresh}>
          <RefreshCw className={loading?'motion-safe:animate-spin':''}/>{error?'Retry':''}
        </button>
      </div>
      {error && <p role="alert">{plan?'Showing previous results. ':''}{error}</p>}
      {plan && <Results plan={plan}/>}
    </div>}
  </>
})
export default Practice

function Results({plan}){
  const [expanded,setExpanded] = useState(false)
  return <div className="my-4 text-sm">
    <h2 className="font-semibold">Practice plan</h2>
    <p className="my-2">{plan.totalSolved} solved · {plan.pending} pending</p>
    <p>{plan.activeDays===null?'No dated solves yet':plan.activeDays+' of 7 days active (dated solves, UTC)'}</p>
    <details className="my-3" onToggle={e=>setExpanded(e.currentTarget.open)}><summary className="cursor-pointer">Topic progress</summary>
      {expanded && <ul className="max-h-48 overflow-auto">{plan.topics.map((t,i)=><li key={i}>{t.sheet} · {t.name} {t.done}/{t.total}</li>)}</ul>}
    </details>
    <p className="text-[var(--theme-muted)]">{plan.picks.length?'Start with lower completion topics':'No pending problems'}</p>
    {plan.picks.map(p=><Link key={p._id} className="my-3 block hover:underline" to={'/tutor?problem='+p._id} state={{problem:p}}>
      <span className="text-[var(--theme-accent)]">{p.problemName} ↗</span>
      <small className="block">{p.sheet} · {p.topic} {p.done}/{p.total} · {p.difficulty}</small>
    </Link>)}
  </div>
}
