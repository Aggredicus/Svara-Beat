import E from './engine.mjs';
import A from './advanced.mjs';
// Format references: https://mtg.github.io/saraga/organization.html and https://zenodo.org/records/17851882
const datasets = (function adapter(E,A){
 const lines=text=>{if(typeof text!=="string"||text.length>10*1024*1024)throw Error("Invalid dataset text");const result=text.replace(/^\uFEFF/,"").split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith("#"));if(!result.length||result.length>20000)throw Error("Choose a nonempty excerpt of at most 20,000 rows");return result};
 const number=(s,label)=>{if(typeof s!=="string"||!s.trim()||!Number.isFinite(Number(s)))throw Error("Invalid "+label);return Number(s)};
 function saraga(text,sa){let rows=lines(text).map((x,i)=>{let fields=x.split(/\s+/);if(fields.length!==2)throw Error("Saraga row "+(i+1)+" must contain seconds and Hz");let t=number(fields[0],"timestamp"),hz=number(fields[1],"pitch");if(t<0||hz<0)throw Error("Negative timestamp or pitch");return t+","+hz});let d=A.f0(rows.join("\n"),sa);return {...d,title:"Saraga F0 excerpt",provenance:{kind:"private-import",source:"https://mtg.github.io/saraga/organization.html",rights:"restricted/unreviewed"}}}
 function intervals(text,kind,duration){
  if(!["rod","sama","phrases"].includes(kind)||!Number.isFinite(duration)||duration<=0||duration>300)throw Error("Invalid annotation type or duration");
  const rows=lines(text),out=[];let prior=-Infinity;
  for(let i=0;i<rows.length;i++){let f=rows[i].split("\t"),start,end,label,meta={};if(kind==="sama"){if(f.length!==1)throw Error("Sama requires one timestamp per row");start=number(f[0],"sama");if(start<prior)throw Error("Sama timestamps must be non-decreasing");if(start===prior)continue;prior=start;end=Math.min(duration,start+.01);label="Sama";meta.event=true}
   else if(kind==="phrases"){if(f.length!==4)throw Error("Phrase requires start, flag, duration and notes");start=number(f[0],"start");let flag=number(f[1],"flag");if(![0,1,2].includes(flag))throw Error("Invalid phrase flag");end=start+number(f[2],"duration");label=f[3].trim();meta.flag=flag;if(flag===0)meta.flagMeaning="undocumented source value"}
   else{if(f.length!==3)throw Error("ROD requires onset, offset and label");start=number(f[0],"onset");end=number(f[1],"offset");label=f[2].trim()}
   if(start<0||start>=duration||end<=start||end>duration+1e-6||!label||label.length>200)throw Error("Row "+(i+1)+" is outside the current trajectory or invalid; align excerpt timestamps first");
   out.push({start,end:Math.min(end,duration),label,kind,source:kind==="rod"?"ROD":"Saraga",...meta});
  }return out.sort((a,b)=>a.start-b.start||a.end-b.end)
 }
 return {saraga,intervals}
})(E,A);
export default datasets;
