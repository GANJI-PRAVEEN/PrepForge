import {generate} from './src/ai/provider.js'
import {rank} from './src/ai/practice.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import app from './src/app.js'
import {aiRouter} from './src/routes/ai.js'
import Conversation from './src/models/conversation.model.js'
import Progress from './src/models/progress.model.js'
import Sheet from './src/models/sheets.model.js'
import Problem from './src/models/problems.model.js'
import Topic from './src/models/topics.model.js'
import express from 'express'

test('Groq only, with no paid fallback',async t=>{
  const previous = process.env
  process.env = {...previous, GROQ_API_KEY:'', GROQ_MODEL:'', OPENAI_API_KEY:'unused'}
  t.after(()=>{process.env=previous})
  const requests=[]
  let finishReason='stop'
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    requests.push({url:String(url),body:JSON.parse(init.body),auth:new Headers(init.headers).get('authorization')})
    return Response.json({choices:[{finish_reason:finishReason,message:{content:'Answer'}}]})
  })
  await assert.rejects(generate('Tutor',[]),{code:'missing_key'})
  assert.equal(requests.length,0)
  process.env.GROQ_API_KEY='mock-groq'
  const input=['Problem','Old question','x'.repeat(15000),'Hint'].map((content,i)=>({content,role:i===2?'assistant':'user'}))
  assert.equal(await generate('Tutor',input),'Answer')
  assert.equal(requests[0].url,'https://api.groq.com/openai/v1/chat/completions')
  assert.equal(requests[0].auth,'Bearer mock-groq')
  assert.equal(requests[0].body.model,'openai/gpt-oss-120b')
  assert.deepEqual(requests[0].body.messages.map(m=>m.content),['Tutor','Problem','Hint'])
  process.env.GROQ_MODEL='openai/gpt-oss-20b'
  await generate('Tutor',input)
  assert.equal(requests[1].body.model,process.env.GROQ_MODEL)
  finishReason='length'
  assert.deepEqual(await generate('Tutor',input),{partial:'Answer'})
  assert.equal(requests[2].body.max_completion_tokens,3000)
})

test('tutor routes',async t=>{
  process.env.JWT_SECRET='unit-test'
  const userId='a'.repeat(24), problem='b'.repeat(24)
  const chats=new Map()
  t.mock.method(Conversation.prototype,'save',async function(){chats.set(String(this._id),this)})
  t.mock.method(Conversation,'findOne',({userId,_id})=>chats.get(_id)?.userId===userId?chats.get(_id):null)
  t.mock.method(Problem,'findById',()=>({lean:()=>({problemName:'Two Sum',constraints:'n>1'})}))
  t.mock.method(Topic,'findOne',()=>({lean:()=>({topicName:'Arrays'})}))
  let last
  const server=express().use(express.json()).use('/test',aiRouter(async(prompt,input)=>{
    if (input.at(-1).content==='simulate quota') {
      throw Object.assign(new Error('private detail'),{status:429,code:'credit_balance_exhausted'})
    }
    if (input.at(-1).content==='simulate throttle') throw Object.assign(new Error(),{status:429})
    last={prompt,input}
    if(prompt.includes('Return plain text only')) return 'Problem: Find two indices whose values sum to the target.\nHint: What value would complete a pair?\nSolution:\n```python\ndef solve(): pass\n```'
    if(input.at(-1).content==='Hint 1/4 test cut') return {partial:'First '}
    return 'Observation'
  })).use(app).listen(0)
  t.after(()=>server.close())
  async function call(body,user=userId,path='/test',method='POST'){
    return fetch('http://127.0.0.1:'+server.address().port+path,{method,
      headers:{'Content-Type':'application/json',Authorization:user?'Bearer '+jwt.sign({userId:user},process.env.JWT_SECRET):''},
      body:JSON.stringify(body)})
  }
  assert.equal((await call(undefined,userId,'/api/dsa-sheets/health','GET')).status,200)
  assert.equal((await call({},null,'/api/dsa-sheets/assignProblemSolved')).status,401)
  assert.equal((await call({},null,'/api/dsa-sheets/ai')).status,401)
  const trialUser='d'.repeat(24)
  const quota=await call({text:'simulate quota'},trialUser)
  assert.equal(quota.status,503)
  const failure=await quota.json()
  assert.match(failure.message,/Groq usage limit/)
  assert.doesNotMatch(JSON.stringify(failure),/private detail/)
  const throttle=await call({text:'simulate throttle'},trialUser)
  assert.match((await throttle.json()).message,/daily reset/)
  assert.equal(chats.size,0)
  const owner=await (await call({text:'Who developed PrepForge?'},trialUser)).json()
  assert.match(owner.messages[1].content,/Ganji Praveen.*PrepForge/)
  assert.match(owner.messages[1].content,/\/reach-out/)
  const otherQuestion=await (await call({text:'Who developed quicksort?'},trialUser)).json()
  assert.equal(otherQuestion.messages[1].content,'Observation')
  assert.equal((await call({problem:{}})).status,400)
  const rows=[{_id:problem,problemName:'Two Sum',topicId:'arrays'}]
  t.mock.method(Problem,'find',(_,fields)=>fields?{lean:()=>rows}:rows)
  t.mock.method(Sheet,'find',()=>({lean:()=>[]}))
  t.mock.method(Topic,'find',()=>({lean:()=>[]}))
  let solved=false
  t.mock.method(Progress,'find',filter=>({lean:()=>{
    assert.equal(filter.status,'solved')
    return solved && filter.userId===userId ? [{problemId:problem,topicId:'arrays'}] : []
  }}))
  const plan = await (await call(undefined,userId,'/test/practice','GET')).json()
  assert.equal(plan.picks[0]._id,problem)
  solved=true
  const updated=await (await call(undefined,userId,'/test/practice','GET')).json()
  const independent=await (await call(undefined,trialUser,'/test/practice','GET')).json()
  assert.equal(updated.totalSolved,1)
  assert.equal(updated.picks.length,0)
  assert.equal(independent.totalSolved,0)
  assert.equal(Problem.find.mock.callCount(),1)
  assert.equal(Topic.find.mock.callCount(),1)
  assert.equal(Sheet.find.mock.callCount(),1)
  assert.equal(Progress.find.mock.callCount(),3)
  const existing = await (await call({topicId:'arrays',sheetId:problem},userId,'/api/dsa-sheets/fetch-problems')).json()
  const learner='9'.repeat(24)
  const explanation=await (await call({problem,action:'Explain Problem'},learner)).json()
  assert.equal(explanation.messages[0].content,'Explain Problem')
  const expected='**Problem**\n\nFind two indices whose values sum to the target.'
  assert.equal(explanation.messages[1].content,expected)
  for(const text of ['only explain the problem','explain me the problem statement without any hints','Explain this','what is the question asking?','explain the problem, do not give me code']){
    const result=await (await call({conversation:explanation._id,text},learner)).json()
    assert.equal(result.messages.at(-1).content,expected)
    assert.equal(result.level,0)
    assert.equal(last.input.length,2)
    assert.match(last.prompt,/Explain only/)
  }
  const solution=await (await call({conversation:explanation._id,action:'Show Optimized Solution'},learner)).json()
  assert.match(last.prompt,/complete optimized code/)
  assert.equal(solution.messages.at(-1).content,'Observation')
  const student='f'.repeat(24)
  const text='explain me the problem statement and give me a hint'
  const guided=await (await call({text,problem},student)).json()
  assert.equal(guided.messages.at(-1).content,'**Problem**\n\nFind two indices whose values sum to the target.\n\n**Hint**\n\nWhat value would complete a pair?')
  assert.equal(guided.level,1)
  assert.doesNotMatch(last.prompt,/Use fenced code/)
  for(const level of [2,3,3]){
    const next=await (await call({conversation:guided._id,text:'Next hint please'},student)).json()
    assert.equal(next.level,level)
    assert.equal(next.messages.at(-1).content,'**Hint**\n\nWhat value would complete a pair?')
  }
  const reader='e'.repeat(24)
  const cut=await (await call({action:'hint',problem,text:'test cut',language:'Java'},reader)).json()
  assert.equal(cut.messages.at(-1).content,'First ')
  assert.equal(cut.continuation.action,'hint')
  const resume={action:'continue',conversation:cut._id}
  assert.equal((await call(resume,trialUser)).status,404)
  const full=await (await call(resume,reader)).json()
  assert.equal(full.messages.length,2)
  assert.equal(full.messages[1].content,'First Observation')
  assert.equal(full.level,1)
  assert.equal(full.continuation,undefined)
  assert.match(last.prompt,/Preferred language: Java/)
  assert.equal((await call(resume,reader)).status,400)
  assert.equal(existing.problems[0]._id,problem)
  let conversation
  for(let level=1;level<=4;level++){
    const chat=await (await call({problem,conversation,action:'hint'})).json()
    assert.equal(chat.level,level)
    assert.match(last.input[0].content,/n>1/)
    conversation=chat._id
  }
  assert.equal((await call({conversation,text:'hello'},problem)).status,404)
  assert.equal((await call({action:'review',text:'print(1)'})).status,200)
  assert.match(last.prompt,/Static review/)
  assert.equal((await call(undefined,null,'/api/dsa-sheets/ai/practice','GET')).status,401)
  for(const method of ['GET','PATCH','DELETE']){
    if(method!=='GET') t.mock.method(Conversation,method==='PATCH'?'findOneAndUpdate':'findOneAndDelete',filter=>Conversation.findOne(filter))
    assert.equal((await call(method==='PATCH'?{title:'new'}:undefined,problem,'/test/'+conversation,method)).status,404)
  }
  assert.equal((await call(undefined,userId,'/test/'+conversation,'GET')).status,200)
  const other='c'.repeat(24)
  const start=await (await call({action:'interview',topic:'Trees',difficulty:'Hard'},other)).json()
  for(let i=1;i<=3;i++){
    const round=await (await call({conversation:start._id,text:'DFS'},other)).json()
    assert.equal(round.interview.finished,i===3)
  }
  assert.match(last.prompt,/final performance/)
  assert.equal((await call({conversation:start._id,text:'again'},other)).status,400)
  assert.equal((await call({text:'x'.repeat(8001)},other)).status,400)
  for(let i=0;i<4;i++) await call({},other)
  assert.equal((await call({},other)).status,429)
  assert.equal((await call({conversation,action:'hint'})).status,400)
})

test('practice matches scoped legacy and mongo IDs',()=>{
  const a={sheetId:'s',topicId:'a',problemId:'1',_id:'x'}
  const b={...a,topicId:'b',_id:'y'}
  const c={...a,problemId:'2',_id:'z'}
  const result=rank([a,b,c],[],[a,{...c,problemId:'z',solvedAt:new Date()}],[])
  assert.equal(result.totalSolved,2)
  assert.equal(result.activeDays,1)
  assert.equal(result.picks[0]._id,'y')
})
