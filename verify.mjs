import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {DatabaseSync} from 'node:sqlite'
import {board} from './worker/board.ts'
const code=readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
new Function(code)
const section=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)))
const {detect,songs,evaluate,grade,total,arrange,pitchAt}=Function(section('const malahari','function read(')+section('const down=','let templates=')+'let templates={};'+section('function avgSignature','function hear')+'return {detect,songs,evaluate,grade,total,arrange,pitchAt}')()
assert.equal(detect(new Float32Array(4096),48000).f,0)
let worst=0,N=0
for (let sr of [44100,48000,96000])for(let midi=37;midi<=79;midi++){
 let target=440*2**((midi-69)/12)
 let a=Float32Array.from({length:4096},(_,i)=>{let p=2*Math.PI*i*target/sr;return .15*Math.sin(p)+.08*Math.sin(2*p)+.045*Math.sin(3*p)+.003*Math.cos(239*p)})
 const f=detect(a,sr).f,err=Math.abs(1200*Math.log2(f/target))
 worst=Math.max(worst,err);N++
 assert(err<12,JSON.stringify({midi,sr,target,f,err}))
}
console.log(N,'pitch tests passed. Worst error in cents',worst)
for(let song of songs){
 assert(song.notes.every(n=>Number.isFinite(n.semi)))
 if(song.id!==6)assert.equal(Math.round(song.duration/song.step)%song.cycle,0)
 console.log(song.name,song.notes.length,'notes,',song.duration,'seconds')
 for(let n of song.notes){
  const make=(d,delay=0,vibrato=0)=>Array.from({length:Math.ceil(60*n.d)},(_,i)=>({p:n.semi+d+vibrato*(i%2?1:-1),t:n.t+i/60,spec:[.72,.78,1,.94,.87,.67,.66,.52,.4],on:i===delay,rms:.1}))
  let good=evaluate(n,make(0))
  assert.equal(good[0],100);assert.equal(good[1],100);assert.equal(good[2],100)
  assert.equal(evaluate(n,make(2))[0],0)
  assert(evaluate(n,make(0,10))[1]<50)
  assert(evaluate(n,make(0,0,.7))[2]<25)
  assert.equal(total(evaluate(n,[])),0);assert(['S','A'].includes(grade(total(good)/1000)))
 }
}
assert.equal(songs.length,7)
const london=songs[6], full=arrange(london)
assert.equal(full.scored.length,148)
assert.equal(full.notes.filter(n=>n.side==='pink').length,34)
assert.equal(full.notes.filter(n=>n.side==='both').length,40)
assert.equal(full.notes.filter(n=>n.side!=='pink').length,114)
assert.equal(full.notes.filter(n=>n.label==='Re').length>0,true)
assert.equal(full.phrases.flatMap(p=>p.items).length,148)
assert.equal(full.phrases.filter(p=>p.caption.includes('tihai')).length,3)
assert.equal(full.notes.map(n=>n.letter).slice(0,8).join(''),'GMGRSNSR')
const semis=full.notes.map(n=>n.semi)
assert.equal(Math.max(...semis)-Math.min(...semis),17)
assert.equal(1/Math.min(...full.notes.map(n=>n.d)),10)
const glide=full.timeline.find(n=>n.free)
assert(Math.abs(glide.t-.33-17.9)<.05)
assert.equal(pitchAt(glide,glide.t+glide.d/2).toFixed(1),'13.0')
for(const [i,t] of [[4,0],[17,1.5],[41,4],[54,5.25],[91,10],[94,10.5],[112,12.5],[139,16.67],[148,17.63]]){
 assert(Math.abs(full.notes[i-1].t-.33-t)<.15)
}
for(const s of songs)for(const rate of [1,.75,.5,.35]){
 const v=arrange(s,rate)
 assert.equal(v.ranked,rate===1)
 assert(Math.abs(v.duration*rate-s.duration)<1e-6)
 assert(v.timeline.every((n,i,a)=>n.d>0&&Math.abs(n.t+n.d-(a[i+1]?.t??v.duration))<1e-6))
 assert.deepEqual(v.phrases.flatMap(p=>p.items),v.notes)
 for(const role of ['pink','cyan']){
  const part=arrange(london,rate,role)
  assert(!part.ranked)
  assert.equal(part.scored.length,role==='pink'?74:114)
  assert(part.scored.every(n=>n.side===role||n.side==='both'))
 }
}
console.log('Day 16 timing, range, roles, unison, four speeds, glossary, chorus and all phrase timelines passed')
const sql=new DatabaseSync(':memory:')
for(let name of (await import('node:fs')).readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+name,'utf8'))
const db={prepare(query){
 const stmt=sql.prepare(query)
 return {bind(...args){return {all:()=>({results:stmt.all(...args)}),run:()=>query.startsWith('SELECT')?{results:stmt.all(...args)}:{meta:stmt.run(...args)}}}}
},batch(ops){return ops.map(op=>op.run())}}
const key='a'.repeat(32)
async function call(id,obj){let r=await board(new Request('https://example.org/api/scores?song='+id,obj?{method:'POST',body:JSON.stringify({key,...obj}),headers:{'Content-Type':'application/json',origin:'https://example.org'}}:{}),db);return [r.status,await r.json()]}
for(let s of songs){
 assert.deepEqual(await call(s.id),[200,[]])
 const [code,{token,alias}]=await call(s.id,{action:'start'})
 assert.equal(code,200)
 let payload={action:'post',token,metrics:[90,87,98,94]}
 assert.equal((await call(s.id,payload))[0],409)
 sql.exec('UPDATE runs SET started=started-30000')
 assert.equal((await call(s.id,{...payload,metrics:[102,100,100,100]}))[0],400)
 assert.equal((await call(s.id,payload))[0],200)
 assert.equal((await call(s.id,payload))[0],409)
 let second=await call(s.id,{action:'start'})
 sql.exec('UPDATE runs SET started=started-30000')
 assert.equal((await call(s.id,{...payload,token:second[1].token,metrics:[1,0,1,80]}))[0],200)
 assert.deepEqual((await call(s.id))[1].map(x=>({...x})),[{alias,score:total(payload.metrics)}])
}
console.log('Score weights, grade bands, separate boards, timing, personal best retention, validation and replay checks passed')

const {scoreDraft,standings}=Function('songs','total',section("const repo=","let latestBoard=")+"return {scoreDraft,standings}")(songs,total)

function issue(id,metrics,login='player'){
 const url=new URL(scoreDraft(id,metrics))
 assert.equal(url.origin,'https://github.com')
 assert.equal(url.pathname,'/Aggredicus/Svara-Beat/issues/new')
 return {user:{login},state:'open',...Object.fromEntries(url.searchParams)}
}
for(const s of songs){
 const a=issue(s.id,[80,80,80,80])
 const rows=[a,issue(s.id,[70,70,70,70]),issue(s.id,[100,0,0,0],'second'),
  issue(s.id,[110,0,0,0],'invalid'),issue((s.id+1)%7,[100,100,100,100],'other'),
  {...a,state:'closed',user:{login:'closed'}},{...a,pull_request:{},user:{login:'pull'}}]
 assert.deepEqual(standings(s.id,rows),[{alias:'player',score:80000},{alias:'second',score:50000}])
}
assert(!code.includes('/api/scores') && !code.includes('://svara-beat.') && !code.includes('!online'))
console.log('GitHub score drafts, per-song standings, validation and source checks passed')
