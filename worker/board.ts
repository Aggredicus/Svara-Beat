const seconds=[48*60/96,36*60/102,48*60/108,42*60/114,56*60/120,56*60/126,26.97]
const reply=(body:any,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}})
const bad=()=>reply({error:'Invalid run'},400)
export async function board(req:Request,db:D1Database){
 const url=new URL(req.url)
 const sid=url.searchParams.get("song")
 if(!sid||!/^[0-6]$/.test(sid))return bad()
 const song=Number(sid)
 if(req.method==="GET"){
  const {results}=await db.prepare("SELECT alias,score FROM scores WHERE song=? ORDER BY score DESC, created ASC LIMIT 20").bind(song).all()
  return reply(results)
 }
 if(req.method!=="POST"||req.headers.get("content-type")!=="application/json"||Number(req.headers.get("content-length"))>1024)return bad()
 const origin=req.headers.get("Origin")
 if(origin&&new URL(origin).host!==url.host)return reply({},403)
 const data:any=await req.json().catch(()=>null)
 if(typeof data?.key!=="string"||!/^([a-f0-9]{32})$/.test(data.key))return bad()
 const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(data.key+sid)))
 const player=Array.from(digest,x=>x.toString(16).padStart(2,"0")).join("")
 const alias=["Golden","Blue","Silver","Indigo","Quiet","Swift","Amber","Velvet","Bright","Ruby","Jade","Wild","Coral","Royal","Misty","Sunny"][digest[0]%16]+" "+["Lotus","Peacock","Moon","Sitar","Dawn","River","Star","Heron","Breeze","Finch","Rain","Cloud","Swan","Lark","Petal","Kite"][digest[1]%16]+" "+(100+(digest[2]*256+digest[3])%900)
 const now=Date.now()
 if(data.action==="start"){
  const token=crypto.randomUUID()
  await db.batch([db.prepare("DELETE FROM runs WHERE started<?").bind(now-1800000),
   db.prepare("INSERT OR REPLACE INTO runs(token,player,song,started) VALUES(?,?,?,?)").bind(token,player,song,now)])
  return reply({token,alias})
 }
 if(data.action!=="post"||typeof data.token!=="string"||data.token.length!==36||!Array.isArray(data.metrics)||data.metrics.length!==4||!data.metrics.every((x:any)=>Number.isInteger(x)&&x>=0&&x<=100))return bad()
 const [p,r,i,a]=data.metrics
 const score=p*500+r*200+i*200+a*100
 if(p===0||score<1000)return bad()
 const bind=[data.token,player,song,now-seconds[song]*1000+1500,now-1800000]
 const where="token=? AND player=? AND song=? AND started<=? AND started>=?"
 const [,del,best]=await db.batch([db.prepare("INSERT INTO scores(player,song,alias,score,created) SELECT player,song,?,?,? FROM runs WHERE "+where+" ON CONFLICT(player) DO UPDATE SET score=excluded.score,created=excluded.created WHERE excluded.score>scores.score").bind(alias,score,now,...bind),db.prepare("DELETE FROM runs WHERE "+where).bind(...bind),db.prepare("SELECT score FROM scores WHERE player=?").bind(player)])
 if(!del.meta.changes)return reply({error:"Run expired or already posted"},409)
 return reply({alias,best:best.results[0].score})
}
