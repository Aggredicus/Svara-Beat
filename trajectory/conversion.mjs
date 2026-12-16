import E from './engine.mjs';
import S from './security.mjs';
const converter = (function converter(E,S){
 const finite=Number.isFinite;
 function rows(text){if(typeof text!=="string"||text.length>10*1024*1024)throw Error("Source text exceeds 10 MB");let a=text.replace(/^\uFEFF/,"").split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith("#"));if(!a.length||a.length>500000)throw Error("Expected 1–500,000 source rows");return a}
 function num(v,label){if(typeof v!=="string"||!v.trim()||!finite(Number(v)))throw Error("Invalid "+label);return Number(v)}
 function window(start,end){if(!finite(start)||!finite(end)||start<0||end-start<.1||end-start>300)throw Error("Choose a source interval of 0.1–300 seconds");return end-start}
 function f0(text,{start,end,sa,maxGap=.1,title="Imported source excerpt"}){
  const duration=window(start,end);if(!finite(sa)||sa<55||sa>880||!finite(maxGap)||maxGap<.02||maxGap>1)throw Error("Invalid tonic or maximum sample gap");
  let a=rows(text);if(/^(?:time|timestamp)[,\s]+(?:hz|frequency|f0)$/i.test(a[0]))a.shift();
  let raw=[],prior=-1,seen=0;
  for(const row of a){let fields=row.split(/[\s,]+/);if(fields.length!==2)throw Error("F0 must have two columns: seconds and Hz");let t=num(fields[0],"source timestamp"),hz=num(fields[1],"frequency");if(t<0||t<=prior||hz<0)throw Error("F0 timestamps must increase and frequencies must be nonnegative");prior=t;if(t<start||t>end)continue;
   let p=E.cents(hz,sa);if(p!==null&&Math.abs(p)>4800)throw Error("Pitch outside STF range; confirm Sa and source units");if(raw.length>=20000)throw Error("Excerpt exceeds 20,000 samples; shorten interval");
   raw.push({t:t-start,p,confidence:0});seen++;
  }
  if(raw.length<2)throw Error("At least two source samples required inside the excerpt");
  const path=[],gaps=[];
  if(raw[0].t>0){path.push({t:0,p:null});gaps.push({start:0,end:raw[0].t,kind:"unobserved-edge"})}
  for(const q of raw){const last=path.at(-1);if(last&&last!==path[0]&&q.t-last.t>maxGap){path.push({t:(last.t+q.t)/2,p:null});gaps.push({start:last.t,end:q.t,kind:"missing-samples"})}else if(last&&last===path[0]&&raw[0].t===0&&q.t-last.t>maxGap){path.push({t:(last.t+q.t)/2,p:null});gaps.push({start:last.t,end:q.t,kind:"missing-samples"})}path.push({...q})}
  if(path.at(-1).t<duration){gaps.push({start:path.at(-1).t,end:duration,kind:"unobserved-edge"});path.push({t:duration,p:null})}
  if(path.length>20000)throw Error("Excerpt path exceeds 20,000 points; shorten interval");
  const d={format:"STF",version:"0.1",title:String(title).slice(0,160),tonicHz:sa,duration,paths:[path],raw,provenance:{kind:"private-import",rights:"unreviewed",source:"local timestamped F0"},sourceExcerpt:{version:"0.1",start,end,maxGap,sourceRows:a.length,selectedRows:seen,confidence:"unknown (STF placeholder 0, not measured)",missingIntervals:gaps,notice:"Null path markers also represent missing evidence; raw contains only supplied samples. Do not use unknown spans as confirmed unvoiced truth."}};
  return S.document(d)
 }
 function annotations(text,kind,start,end){
  const duration=window(start,end);if(!["phrases","rod","sama"].includes(kind))throw Error("Invalid annotation type");
  const result=[];let prior=-1;
  for(const row of rows(text)){
   const a=row.split("\t");let s,e,label,meta={};
   if(kind==="sama"){if(a.length!==1)throw Error("Sama needs one timestamp");s=num(a[0],"sama timestamp");if(s<prior)throw Error("Sama timestamps out of order");if(s===prior)continue;prior=s;e=s+.01;label="Sama";meta.event=true}
   else if(kind==="phrases"){if(a.length!==4)throw Error("Phrase requires onset, flag, duration and label");s=num(a[0],"onset");const flag=num(a[1],"flag");if(![0,1,2].includes(flag))throw Error("Invalid phrase flag");e=s+num(a[2],"duration");label=a[3].trim();meta.flag=flag;if(flag===0)meta.flagMeaning="undocumented source value"}
   else {if(a.length!==3)throw Error("ROD requires onset, offset and label");s=num(a[0],"onset");e=num(a[1],"offset");label=a[2].trim()}
   if(s<0||!finite(e)||e<=s||!label||label.length>200)throw Error("Invalid source annotation");
   if(meta.event?(s<start||s>=end):(e<=start||s>=end))continue;
   const localStart=Math.max(0,s-start),localEnd=Math.min(duration,e-start);if(localEnd<=localStart)continue;
   if(result.length>=20000)throw Error("Too many excerpt annotations");
   result.push({start:localStart,end:localEnd,label,kind,source:kind==="rod"?"ROD":"Saraga",sourceStart:s,sourceEnd:e,clipped:s<start||e>end,...meta})
  }
  return result.sort((a,b)=>a.start-b.start||a.end-b.end)
 }
 return {f0,annotations}
})(E,S);
export default converter;
