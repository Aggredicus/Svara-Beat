import S from './security.mjs';
import L from './academy.mjs';

const MAX_SAVED=20, MAX_SESSION=10, MAX_SESSION_BYTES=5*1024*1024;
const normalize=value=>String(value??'').normalize('NFKC').toLowerCase().trim();
const label=value=>typeof value==='string'?value:null;
function describe(doc,source,index){
 const p=doc.pedagogy,level=p?.level;
 return {source,index,title:doc.title||'Untitled',category:label(p?.category),profile:label(p?.profile),
  tala:label(p?.tala),level:Number.isInteger(level)&&level>=1&&level<=6?level:null,duration:doc.duration,doc};
}
function catalog(saved=[],session=[]){
 return [...saved.map((doc,i)=>describe(doc,'saved',i)),
  ...session.map((doc,i)=>describe(doc,'session',i)),
  ...L.catalog.map(({id,title,category,profile,tala,level})=>({source:'academy',id,title,category,profile,tala,level}))];
}
function search(rows,{query='',source='all',level=0}={}){
 const terms=normalize(query).split(/\s+/).filter(Boolean);
 return rows.filter(r=>(source==='all'||source===r.source)&&(!Number(level)||r.level===Number(level))&&
  terms.every(term=>normalize([r.title,r.category,r.profile,r.tala,r.source,r.level].join(' ')).includes(term)));
}
function open(row,sa){
 if(row.source==='academy')return L.make(row.id,sa);
 // A loaded trajectory must not mutate the library snapshot or be treated as a
 // verified Academy target, even if browser storage has been altered.
 return S.importDocument(JSON.stringify(row.doc));
}
function importBatch(texts){
 if(!Array.isArray(texts)||texts.length<1||texts.length>MAX_SESSION)throw Error('Choose 1–10 STF JSON files');
 if(texts.some(t=>typeof t!=='string')||texts.reduce((n,t)=>n+new TextEncoder().encode(t).length,0)>MAX_SESSION_BYTES)throw Error('Session import exceeds 5 MB');
 const docs=texts.map(t=>S.importDocument(t));
 // Validate the entire batch before it replaces the previous session.
 S.bounded(docs);
 return docs;
}
function serializeSaved(docs){
 if(!Array.isArray(docs)||docs.length>MAX_SAVED)throw Error('Local library is full (20 pieces); remove a saved copy first');
 for(const d of docs)S.document(d);
 const text=JSON.stringify(docs);
 S.parse(text); // The same limits as the storage reader, preventing unreadable saves.
 return text;
}
export default {MAX_SAVED,MAX_SESSION,MAX_SESSION_BYTES,catalog,search,open,importBatch,serializeSaved};
