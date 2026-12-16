import E from './engine.mjs';
import A from './advanced.mjs';
const security = (function security(E,A){
 const denied=new Set(["__proto__","prototype","constructor"]);
 function bounded(value,{maxDepth=16,maxNodes=900000,maxString=4096}={}){
  const todo=[[value,0]];let nodes=0;while(todo.length){const [v,depth]=todo.pop();if(++nodes>maxNodes||depth>maxDepth)throw Error("JSON exceeds structural limits");
   if(v===null||typeof v==="boolean")continue;
   if(typeof v==="number"){if(!Number.isFinite(v))throw Error("Non-finite value");continue}
   if(typeof v==="string"){if(v.length>maxString)throw Error("String exceeds limit");continue}
   if(typeof v!=="object")throw Error("Non-JSON value");
   if(!Array.isArray(v)&&Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw Error("Invalid object prototype");
   for(const k of Object.keys(v)){if(denied.has(k)||k.length>128)throw Error("Forbidden object key");todo.push([v[k],depth+1])}
  }return value
 }
 function parse(text){if(typeof text!=="string"||text.length>10*1024*1024)throw Error("JSON must be under 10 MB");return bounded(JSON.parse(text))}
 function document(d){bounded(d);A.validateMetadata(d);if(d.pedagogy!==undefined&&(!d.pedagogy||typeof d.pedagogy!=="object"||Array.isArray(d.pedagogy)))throw Error("Invalid pedagogy");if(d.provenance!==undefined&&(!d.provenance||typeof d.provenance!=="object"||Array.isArray(d.provenance)))throw Error("Invalid provenance");if(d.sourceExcerpt!==undefined){const m=d.sourceExcerpt;if(!m||m.version!=="0.1"||!Number.isFinite(m.start)||!Number.isFinite(m.end)||m.start<0||Math.abs(m.end-m.start-d.duration)>1e-6||!Number.isFinite(m.maxGap)||m.maxGap<.02||m.maxGap>1||!Number.isSafeInteger(m.sourceRows)||m.sourceRows<2||m.sourceRows>500000||!Number.isSafeInteger(m.selectedRows)||m.selectedRows<2||m.selectedRows>m.sourceRows||m.selectedRows!==d.raw?.length||!Array.isArray(m.missingIntervals)||m.missingIntervals.length>20000)throw Error("Invalid source excerpt metadata");for(const g of m.missingIntervals){if(!g||!Number.isFinite(g.start)||!Number.isFinite(g.end)||g.start<0||g.end<=g.start||g.end>d.duration+1e-6||!["unobserved-edge","missing-samples"].includes(g.kind))throw Error("Invalid source missing interval")}}return d}
 function importDocument(text){const d=document(parse(text));const source=typeof d.provenance?.source==="string"?d.provenance.source.slice(0,1024):"user supplied STF";const out={...d,provenance:{kind:"private-import",source,rights:"unreviewed",review:"Imported claims are not verified"}};if(out.pedagogy){out.pedagogy={...out.pedagogy,id:null}}return document(out)}
 function localList(text){let list;try{list=parse(text||"[]")}catch{return []}if(!Array.isArray(list))return [];return list.slice(0,20).filter(d=>{try{document(d);return true}catch{return false}})}
 function rightsReview(record){
  bounded(record,{maxDepth:10,maxNodes:10000,maxString:4096});
  const required=["composition","lyrics","recording","annotation","code","modelWeights"];
  const evidence=[];const errors=[];
  if(!record||typeof record.id!=="string"||!record.id.trim())errors.push("Missing identity");
  const common=["original-authorized","public-domain","CC0-1.0","CC-BY-4.0","written-permission"];
  for(const k of required){const x=record?.rights?.[k];if(!x||typeof x!=="object"||Array.isArray(x)){errors.push(k+": missing");continue}
   const allowed=["not-applicable",...common,...(k==="code"?["GPL-3.0-only","GPL-3.0-or-later","MIT","Apache-2.0","BSD-2-Clause","BSD-3-Clause"]:[])];
   if(!allowed.includes(x.status))errors.push(k+": unsupported or restricted rights");
   if(typeof x.evidence!=="string"||!x.evidence.trim())errors.push(k+": evidence required");
   if(x.status==="CC-BY-4.0"){if(typeof x.attribution!=="string"||!x.attribution.trim())errors.push(k+": attribution required");if(x.licenseUrl!=="https://creativecommons.org/licenses/by/4.0/"&&x.licenseUrl!=="https://creativecommons.org/licenses/by/4.0/legalcode")errors.push(k+": canonical license URL required");if(typeof x.changes!=="string"||!x.changes.trim())errors.push(k+": changes or no-changes declaration required") }
   if(x.status!=="not-applicable")evidence.push(k);
   if(x.status==="written-permission"&&(!Array.isArray(x.permissions)||!["redistribute","adapt","commercial-use"].every(p=>x.permissions.includes(p))))errors.push(k+": explicit redistribution, adaptation and commercial permission needed");
  }
  return {structurallyComplete:errors.length===0,eligibleForHumanReview:errors.length===0,verified:false,publicReleaseApproved:false,errors,reviewLayers:evidence,notice:"This is a format and policy check only. A qualified human must inspect the original license, rights holder, scope, attribution, jurisdiction and evidence. No automatic public release authorization."}
 }
 return {bounded,parse,document,importDocument,localList,rightsReview}
})(E,A);
export default security;
