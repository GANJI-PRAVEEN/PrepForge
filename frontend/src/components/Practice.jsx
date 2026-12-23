import {Link} from 'react-router-dom'
export default function Practice({plan}){
  return <div className="my-4 text-sm">
    <h2 className="font-semibold">Practice plan</h2>
    <p className="my-2">{plan.totalSolved} solved · {plan.pending} pending</p>
    <p>{plan.activeDays===null?'No dated solves yet':plan.activeDays+' of 7 days active (dated solves, UTC)'}</p>
    <details className="my-3"><summary className="cursor-pointer">Topic progress</summary>
      <ul className="max-h-48 overflow-auto">{plan.topics.map((t,i)=><li key={i}>{t.sheet} · {t.name} {t.done}/{t.total}</li>)}</ul>
    </details>
    <p className="text-[var(--theme-muted)]">{plan.picks.length?'Start with lower completion topics':'No pending problems'}</p>
    {plan.picks.map(p=><Link key={p._id} className="my-3 block hover:underline" to={'/tutor?problem='+p._id} state={{problem:p}}>
      <span className="text-[var(--theme-accent)]">{p.problemName} ↗</span>
      <small className="block">{p.sheet} · {p.topic} {p.done}/{p.total} · {p.difficulty}</small>
    </Link>)}
  </div>
}
