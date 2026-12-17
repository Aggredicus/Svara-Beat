import E from './engine.mjs';
import A from './advanced.mjs';
const academy = (function academy(E,A){
 const groups=[
 ["Foundations",[
 ["sa-hold","Steady Sa","S:4 - S:4",72],["octave","Octave orientation","S:2 S':2 S:2 - S:2",60],["sa-pa","Sa–Pa intervals","S:2 P:2 S:2 P:2 S:2",72],["steps","Stepwise ascent","S R G m P D N S' S' N D P m G R S",72],["low-range","Lower register","S N, D, P, D, N, S",66],["rest-control","Voice and silence","S:2 - R:2 - G:2 - S:2",72]]],
 ["Patterns",[
 ["pairs","Ascending pairs","S R R G G m m P P D D N N S'",96],["triplets","Three-note groups","S R G R G m G m P m P D P D N D N S'",96],["reverse-pairs","Descending pairs","S' N N D D P P m m G G R R S",96],["skips","Alternating skips","S G R m G P m D P N D S' N D P G S",90],["mirror","Mirror pattern","S R G m P m G R S R G m P m G R S",108],["pentatonic","Five-tone pattern","S R G P D S' D P G R S",96]]],
 ["Ornament geometry",[
 ["slow-glide","Slow ascending glide","glide",[0,400,700,1200],2.2],["descending-glide","Descending glide","glide",[1200,900,500,0],1.8],["oscillation","Slow oscillation control","oscillate",[200,400,700],2.4],["oscillation-fast","Faster oscillation control","oscillate-fast",[200,500,900],1.6],["grace","Grace approach geometry","grace",[200,400,500,700,400,0],1.0],["turns","Rapid turn geometry","turn",[0,200,400,700,400,200,0],.75]]],
 ["Scale exploration",[
 ["bilawal","Bilawal scale study","S R G m P D N S' N D P m G R S",84,"Bilawal"],["yaman","Yaman scale study","S R G M P D N S' N D P M G R S",84,"Yaman"],["bhupali","Bhupali scale study","S R G P D S' D P G R S",84,"Bhupali"],["kafi","Kafi scale study","S R g m P D n S' n D P m g R S",84,"Kafi"],["bhairav","Bhairav scale study","S r G m P d N S' N d P m G r S",84,"Bhairav"],["mohanam","Mohanam scale study","S R G P D S' D P G R S",84,"Mohanam"]]],
 ["Rhythmic phrases",[
 ["teental","Teental count study","S R G P S:2 -:2 S R G P S:2 -:2",90,null,"Teental"],["dadra","Dadra count study","S R G:2 P:2 S R G:2 P:2",96,null,"Dadra"],["keharwa","Keharwa count study","S R G m P:2 -:2 P m G R S:2 -:2",96,null,"Keharwa"],["jhaptal","Jhaptal count study","S R G m P:2 D N S':2 S' N D P m:2 G R S:2",100,null,"Jhaptal"],["adi","Adi count study","S R G m P D N S' S' N D P m G R S",100,null,"Adi"],["sync-rest","Rest and return","S - R G - P:2 - S - R G - P:2 -",112,null,"Keharwa"]]],
 ["Agility",[
 ["quick-pairs","Quick pairs","S R R G G m m P P D D N N S' S' N N D D P P m m G G R R S",144],["zigzag","Quick zigzag","S G R m G P m D P N D S' N P D m P G m R G S",156],["octave-return","Octave return","S R G P D S' D P G R S S R G P D S' D P G R S",160],["wide-steps","Wide-step challenge","S P R D G N m S' N G D R P S",132],["alternation","Repeated-note agility","S S R R G G m m P P D D N N S' S' N N D D P P m m G G R R S S",180],["mixed-fast","Mixed-duration challenge","S R G:2 m P D:2 N S' N:2 D P m:2 G R S:2",150]]]
 ];
 const entries=groups.flatMap(([category,rows],i)=>rows.map(row=>({row,id:row[0],title:row[1],level:i+1,category,profile:i===3?row[4]:null,tala:i===4?row[5]:"Free",kind:i===2?"geometric":"symbolic"})));
 const catalog=entries.map(({row,...m})=>m);
 function make(id,sa=220){
  const m=entries.find(x=>x.id===id);if(!m)throw Error("Unknown exercise");let row=m.row,d;
  if(m.kind==="symbolic"){d=A.symbolic(row[2],sa,row[3]);d.annotations=d.annotations.map(x=>({...x,kind:"svara"}));d.pedagogy={bpm:row[3],tala:m.tala}}
  else {let path=[],annotations=[],values=row[3],step=row[4],mode=row[2];for(let j=0;j<values.length;j++){let p=values[j],q=values[j+1]??p;for(let k=0;k<64;k++){let u=k/64,v=p;if(mode==="glide")v=p+(q-p)*(.5-.5*Math.cos(Math.PI*u));else if(mode.startsWith("oscillate"))v=p+55*Math.sin(2*Math.PI*(mode==="oscillate-fast"?4:2)*u)*Math.sin(Math.PI*u);else if(mode==="grace")v=p-120*Math.exp(-u*18)*(1-u);else if(mode==="turn")v=p+130*Math.sin(4*Math.PI*u)*Math.sin(Math.PI*u);if(mode!=="glide"&&u>.85)v+=(q-p)*(u-.85)/.15;path.push({t:(j+u)*step,p:v})}annotations.push({start:j*step,end:(j+1)*step,label:mode,kind:"geometry"})}let duration=step*values.length;path.push({t:duration,p:values.at(-1)});d={format:"STF",version:"0.1",title:m.title,tonicHz:sa,duration,paths:[E.simplify(path,3)],annotations,pedagogy:{tala:"Free"}}}
  d.title=m.title;d.pedagogy={...d.pedagogy,id:m.id,level:m.level,category:m.category,profile:m.profile,synthetic:true};d.provenance={kind:"original-synthetic",source:"Svara Beat exercise generator",rights:"No third-party audio, lyrics or score imported; original instructional pattern",review:"not expert reviewed"};
  return A.validateMetadata(d)
 }
 function slice(d,start,end){
  A.validateMetadata(d);if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>d.duration||end-start<.1)throw Error("Choose an interval of at least 0.1 seconds inside this piece");
  const duration=end-start;
  const paths=d.paths.map(path=>[{t:0,p:E.at(path,start)},...path.filter(q=>q.t>start&&q.t<end).map(q=>({...q,t:q.t-start})),{t:duration,p:E.at(path,end)}]);
  const annotations=(d.annotations||[]).filter(q=>q.end>start&&q.start<end).map(q=>({...q,start:Math.max(0,q.start-start),end:Math.min(duration,q.end-start)}));
  const out={...d,title:(d.title+" · excerpt").slice(0,160),duration,paths,annotations,pedagogy:{...d.pedagogy,id:null,excerpt:true},provenance:{...d.provenance,excerpt:{start,end,parent:d.title}}};
  if(d.raw)out.raw=d.raw.filter(q=>q.t>=start&&q.t<=end).map(q=>({...q,t:q.t-start}));delete out.analysis;delete out.sourceExcerpt; // A nested practice slice is not a fresh source conversion.
  return A.validateMetadata(out)
 }
 function search(query="",level=0){let q=String(query).toLowerCase().trim();return catalog.filter(x=>(!level||x.level===Number(level))&&[x.title,x.category,x.profile,x.tala].some(v=>String(v||"").toLowerCase().includes(q)))}
 return {catalog,make,slice,search};
})(E,A);
export default academy;
