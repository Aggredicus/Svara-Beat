// Public tickets use integer hundredths of a percent. No raw frames leave
// this module except through the explicit private JSON download.
import { pieces, arrange, recitalGrade } from './recital.mjs';
import S from './security.mjs';

export const repository = 'Aggredicus/Svara-Beat';
const version = 'recital-1';
const metricNames = ['pitch', 'rhythm', 'intonation'];
const isMode = m => m === 'memory' || m === 'guided';
const login = value => typeof value==='string' && /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(value);
const identifier = n => Number.isSafeInteger(n) && n > 0;
const weighted = (p,r,i) => Math.round((45*p + 25*r + 20*i)/90);
export const percent = number => (number / 100).toFixed(2) + '%';

// A deterministic revision tag, never a signature. Keep distinct arrangement
// revisions off the same board even when a piece's title and id are unchanged.
export function revision(piece) {
 const key=JSON.stringify([piece.id,piece.bpm,piece.beats,piece.groups ?? null,piece.phrases.map(p=>p.notes)]);
 let hash=2166136261;
 for (let i=0;i<key.length;i++)hash=Math.imul(hash ^ key.charCodeAt(i),16777619);
 return (hash>>>0).toString(16).padStart(8,'0');
}

function ticket(piece,mode,result) {
 if (!pieces.includes(piece) || !isMode(mode) || result?.version!==version || result.gradedWeight!==90 || result.metrics?.pronunciation!==null) return null;
 const metrics = metricNames.map(k=>result.metrics[k]);
 if(!metrics.every(n=>Number.isFinite(n)&&n>=0&&n<=100.000001))return null;
 const rounded=metrics.map(x=>Math.round(100*x)), score=weighted(...rounded);
 if(!rounded[0] || !Number.isFinite(result.total) || Math.abs(result.total*100-score)>1.001)return null;
 return ['SB',version,piece.id,revision(piece),mode,'1x','50c',...rounded,score].join(' ');
}

export function parseTicket(line) {
 if(typeof line!=='string'||line.length>180)return null;
 const parts=line.split(' ');
 if(parts.length!==11)return null;
 const [prefix,v,id,rev,mode,speed,tolerance,...values]=parts;
 const piece=pieces.find(p=>p.id===id);
 if(!piece||prefix!=='SB'||v!==version||revision(piece)!==rev||!isMode(mode)||speed!=='1x'||tolerance!=='50c')return null;
 if(!values.every(x=>/^(?:0|[1-9][0-9]{0,4})$/.test(x)&&Number(x)<=10000))return null;
 const [pitch,rhythm,intonation,total]=values.map(Number);
 if(!pitch||total!==weighted(pitch,rhythm,intonation))return null;
 return {piece,mode,pitch,rhythm,intonation,total};
}

function covered(frames,duration) {
 if(!Array.isArray(frames)||frames.length<duration*12||frames.length>duration*80)return false;
 let previous=-1, voiced=0;
 for(const f of frames) {
  if(!f||!Number.isFinite(f.t)||f.t<0||f.t>duration||f.t<=previous||f.t-(previous<0?0:previous)>.75)return false;
  if(f.p!==null) {
   if(!Number.isFinite(f.p)||Math.abs(f.p)>6000)return false;
   voiced++;
  }
  previous=f.t;
 }
 return duration-previous<=.75&&voiced>=duration*3;
}

export function candidate({piece,phrase,run,result,frames,memory,mode=memory?'memory':'guided'}) {
 if(phrase!==-1||!run?.sing||run.check||!run.finished||run.speed!==1||run.tolerance!==50||
   !pieces.includes(piece)||mode!==(memory?'memory':'guided')||!covered(frames,arrange(piece).duration))return null;
 return ticket(piece,mode,result);
}

// This private file intentionally excludes raw audio, tonic, microphone settings,
// labels, names and timestamps. Relative pitch sequences can still be sensitive.
export function privateTrace(line,frames) {
 return JSON.stringify({format:'SB-local-1',line,frames:frames.map(({t,p})=>[t,p])});
}
export function replay(text) {
 if(typeof text!=='string'||text.length>2_000_000)throw Error('Choose a private replay under 2 MB.');
 const record=S.parse(text);
 const score=parseTicket(record?.line);
 if(record?.format!=='SB-local-1'||!score||!Array.isArray(record.frames)||record.frames.length>24000||
     Object.keys(record).length!==3)throw Error('Unknown replay format, score or arrangement.');
 const doc=arrange(score.piece);
 const frames=record.frames.map(point=>{
  if(!Array.isArray(point)||point.length!==2)throw Error('Invalid replay point.');
  return {t:point[0],p:point[1]};
 });
 if(!covered(frames,doc.duration))throw Error('Invalid or incomplete pitch trace.');
 if(ticket(score.piece,score.mode,recitalGrade(doc,frames,50))!==record.line)throw Error('Replay disagrees with score.');
 return record.line;
}

function issueText(line) {
 const score=parseTicket(line);
 if(!score)throw Error('Invalid ticket');
 return {title:'[Svara Beat recital] '+score.piece.id+' · '+score.mode+' · '+percent(score.total),
  body:line+'\n\nSelf-reported full piece. No audio or pitch trace included.'};
}
export function draft(line) {
 return 'https://github.com/'+repository+'/issues/new?'+new URLSearchParams(issueText(line));
}

function top(rows) {
 const best=new Map();
 for(const row of rows){
  const current=best.get(row.id);
  if(!current||row.total>current.total)best.set(row.id,row);
 }
 return [...best.values()].sort((a,b)=>b.total-a.total||a.id-b.id).slice(0,20);
}
export function community(rows,piece,mode) {
 const matches=[];
 for(const row of rows) {
  if(!row||row.state!=='open'||row.pull_request||!identifier(row.number)||row.user?.type!=='User'||
   !identifier(row.user.id)||!login(row.user.login)||typeof row.body!=='string'||row.body.length>300)continue;
  const body=row.body.replaceAll('\r\n','\n').trimEnd(),line=body.split('\n',1)[0];
  const score=parseTicket(line);
  if(!score||score.piece!==piece||score.mode!==mode)continue;
  const expected=issueText(line);
  if(row.title!==expected.title||body!==expected.body)continue;
  matches.push({id:row.user.id,alias:row.user.login,total:score.total,issue:row.number});
 }
 return top(matches);
}

export function witnessed(register,piece,mode) {
 const matches=[],seen=new Set();
 for(const entry of register){
  const score=parseTicket(entry?.line);
  if(!score||!identifier(entry.id)||!login(entry.alias)||!login(entry.witness)||
     entry.witness.toLowerCase()===entry.alias.toLowerCase()||!identifier(entry.review)||
     typeof entry.event!=='string'||!/^[a-z0-9-]{6,48}$/.test(entry.event)||seen.has(entry.event)||
     Object.keys(entry).length!==6)throw Error('Invalid review entry.');
  seen.add(entry.event);
  if(score.piece===piece&&score.mode===mode)matches.push({id:entry.id,alias:entry.alias,total:score.total,review:entry.review,witness:entry.witness});
 }
 return top(matches);
}

export function rankingActions(summary,attempt) {
 const line=candidate(attempt);
 const group=document.createElement('details'),title=document.createElement('summary');
 title.textContent=line?'Leaderboard & private replay':'Leaderboard eligibility';
 group.append(title);
 const message=document.createElement('p');
 message.textContent=line?'Only summary percentages travel to the board. You decide whether to publish on GitHub. A private replay contains pitch data. Keep it off GitHub.':
  'To share a score, finish a full guided or memory performance at 1× and Normal (50¢) with a consistent microphone signal.';
 const link=document.createElement('a');
 link.href='./ranking.html#'+encodeURIComponent(line??attempt.piece.id);
 link.target='_blank';link.rel='noopener noreferrer';
 link.textContent=line?'Review score and standings':'Browse standings';
 group.append(message,link);
 if(line){
  const button=document.createElement('button');
  button.type='button';button.textContent='Save private replay';
  button.onclick=()=>{
   const data=privateTrace(line,attempt.frames);
   const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
   const save=document.createElement('a');
   save.download='svara-private-replay.json';save.href=url;save.click();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  const row=document.createElement('p');row.append(button);group.append(row);
 }
 summary.append(group);
}
