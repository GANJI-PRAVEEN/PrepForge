import Problem from '../models/problems.model.js'
import Topic from '../models/topics.model.js'
import Progress from '../models/progress.model.js'
import Sheet from '../models/sheets.model.js'

const key = p => p.sheetId + '/' + p.topicId
const difficulty = p => ({easy:1,medium:2,hard:3}[p.difficulty?.toLowerCase()] || 4)

export function rank(problems,topics,progress,sheets,now=Date.now()){
  const solved = new Map(progress.map(p=>[key(p)+'/'+p.problemId,p]))
  const names = new Map(topics.map(t=>[key(t),t.topicName]))
  const sources = new Map(sheets.map(s=>[String(s._id),s.sheetName]))
  const groups = new Map(), days = new Set()
  let totalSolved = 0, dated = 0
  const today = Math.floor(now/86400000)
  for(const p of problems){
    const k = key(p)
    if (!groups.has(k)) groups.set(k,{name:names.get(k)||p.topicId,sheet:sources.get(String(p.sheetId)),total:0,done:0,pending:[]})
    const group = groups.get(k)
    group.total++
    const row = solved.get(k+'/'+p._id) || (p.problemId && solved.get(k+'/'+p.problemId))
    if (!row) group.pending.push(p)
    else {
      group.done++
      totalSolved++
      if(row.solvedAt){
        dated++
        const day = Math.floor(row.solvedAt.getTime()/86400000)
        if(day<=today && day>today-7) days.add(day)
      }
    }
  }
  const ordered = [...groups.values()].sort((a,b)=>a.done/a.total-b.done/b.total)
  const picks = ordered.filter(g=>g.pending.length).slice(0,4).map(g=>({
    ...g.pending.sort((a,b)=>difficulty(a)-difficulty(b))[0],
    topic:g.name,sheet:g.sheet,done:g.done,total:g.total
  }))
  return {totalSolved,pending:problems.length-totalSolved,activeDays:dated?days.size:null,
    topics:ordered.map(({name,sheet,total,done})=>({name,sheet,total,done})),picks}
}

export async function practice(userId){
  return rank(...await Promise.all([
    Problem.find({},'problemId sheetId problemName topicId difficulty').lean(),
    Topic.find({}).lean(), Progress.find({userId,status:'solved'}).lean(), Sheet.find({},'sheetName').lean()
  ]))
}
