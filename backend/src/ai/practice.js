import Problem from '../models/problems.model.js'
import Topic from '../models/topics.model.js'
import Progress from '../models/progress.model.js'
import Sheet from '../models/sheets.model.js'

const key = p => p.sheetId + '/' + p.topicId
const difficulty = p => ({easy:1,medium:2,hard:3}[p.difficulty?.toLowerCase()] || 4)

// Only public sheet data belongs in this index. Preserve original order for ties.
function buildCatalog(problems,topics,sheets){
  const names = new Map(topics.map(t=>[key(t),t.topicName]))
  const sources = new Map(sheets.map(s=>[String(s._id),s.sheetName]))
  const groups = new Map()
  for(const p of problems){
    const k = key(p)
    if (!groups.has(k)) groups.set(k,{
      name:names.get(k)||p.topicId, sheet:sources.get(String(p.sheetId)), entries:[]
    })
    groups.get(k).entries.push({
      problem:p, id:k+'/'+p._id, legacy:p.problemId && k+'/'+p.problemId, priority:difficulty(p)
    })
  }
  for(const group of groups.values()) group.entries.sort((a,b)=>a.priority-b.priority)
  return {groups:[...groups.values()],total:problems.length}
}

function personalize(catalog,progress,now){
  const solved = new Map(progress.map(p=>[key(p)+'/'+p.problemId,p]))
  const days = new Set()
  let totalSolved = 0, dated = 0
  const today = Math.floor(now/86400000)
  const ordered = catalog.groups.map(({name,sheet,entries})=>{
    let done = 0, next
    for(const entry of entries){
      const row = solved.get(entry.id) || (entry.legacy && solved.get(entry.legacy))
      if (!row) {
        next ||= entry.problem
        continue
      }
      done++
      if(row.solvedAt){
        dated++
        const day = Math.floor(row.solvedAt.getTime()/86400000)
        if(day<=today && day>today-7) days.add(day)
      }
    }
    totalSolved += done
    return {name,sheet,total:entries.length,done,next}
  }).sort((a,b)=>a.done/a.total-b.done/b.total)
  const picks = ordered.filter(g=>g.next).slice(0,4).map(g=>({
    ...g.next,topic:g.name,sheet:g.sheet,done:g.done,total:g.total
  }))
  return {totalSolved,pending:catalog.total-totalSolved,activeDays:dated?days.size:null,
    topics:ordered.map(({name,sheet,total,done})=>({name,sheet,total,done})),picks}
}

export function rank(problems,topics,progress,sheets,now=Date.now()){
  return personalize(buildCatalog(problems,topics,sheets),progress,now)
}

// Concurrent requests share one catalog read, including during refresh.
let cached, expiresAt = 0, loading
function catalog(){
  if (Date.now()<expiresAt) return cached
  if (!loading) {
    loading = Promise.all([
      Problem.find({},'problemId sheetId problemName topicId difficulty').lean(),
      Topic.find({},'sheetId topicId topicName -_id').lean(),
      Sheet.find({},'sheetName').lean()
    ]).then(data=>{
      cached = buildCatalog(...data)
      expiresAt = Date.now()+60000
      return cached
    }).finally(()=>{loading=undefined})
  }
  return loading
}

export async function practice(userId){
  const [index,progress] = await Promise.all([
    catalog(),
    Progress.find({userId,status:'solved'},'sheetId topicId problemId solvedAt -_id').lean()
  ])
  return personalize(index,progress,Date.now())
}
