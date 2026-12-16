import assert from 'node:assert/strict';
import {readFileSync,existsSync,lstatSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import E from './engine.mjs';
import A from './advanced.mjs';
import L from './academy.mjs';
import S from './security.mjs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const manifest=S.parse(read('trajectory/content-policy.json'));
let checks=0;function ok(v,m){assert.ok(v,m);checks++}
function reject(f,m){assert.throws(f,undefined,m);checks++}
ok(manifest.version===1&&manifest.policy==='preview-only','Expected preview-only policy');
ok(manifest.releaseApproval==='blocked-pending-human-review','Never promote unreviewed content');
ok(manifest.externalAssetApprovals.length===0,'External content approval requires dedicated human-reviewed policy change');
ok(existsSync(new URL(manifest.codeLicenseFile,root)),'Repository code license present');
ok(manifest.entries.some(x=>x.id==='classic-chart-library'&&x.review.startsWith('unresolved')),'Legacy rights disclosed');
ok(L.catalog.length===36&&new Set(L.catalog.map(x=>x.id)).size===36,'Catalog integrity');
for(const c of L.catalog){const d=S.document(L.make(c.id,220));ok(d.provenance.kind==='original-synthetic'&&d.pedagogy.synthetic===true,'Generated-only exercise '+c.id);ok(d.annotations.length>0,'Annotations '+c.id);const x=L.slice(d,.1,d.duration-.1);ok(Math.abs(x.duration-d.duration+.2)<1e-8&&x.paths[0][0].p===E.at(d.paths[0],.1),'Excerpt fidelity '+c.id);ok(x.pedagogy.id===null,'Excerpt cannot count as full course');}
ok(L.search('',3).length===6&&L.search('Yaman').length===1,'Academy filters');
for(const x of ['{"__proto__":{"polluted":true}}','{"a":{"constructor":{}}}','{"x":1e999}', '['.repeat(20)+'0'+']'.repeat(20),JSON.stringify({x:'x'.repeat(4097)})])reject(()=>S.parse(x),'Untrusted JSON structural bounds');
reject(()=>S.document({...E.exercise(),annotations:[{start:0,end:999,label:'invalid'}]}),'Annotation bounds');
let d=S.importDocument(JSON.stringify({...E.exercise(),pedagogy:{id:'forged'},provenance:{kind:'original-synthetic',rights:'cleared'}}));
ok(d.provenance.kind==='private-import'&&d.provenance.rights==='unreviewed'&&d.pedagogy.id===null,'Forged approval cannot survive import');
ok(S.localList(JSON.stringify([null,E.exercise()])).length===1,'Malformed local entry isolated');
let rec={id:'fixture',rights:Object.fromEntries(['composition','lyrics','recording','annotation','code','modelWeights'].map(k=>[k,{status:'not-applicable',evidence:'test fixture'}]))};
ok(S.rightsReview(rec).structurallyComplete&&!S.rightsReview(rec).publicReleaseApproved,'Completeness does not establish authorization');
for(const status of ['CC-BY-NC-4.0','CC-BY-ND-4.0','unknown','CC-BY-4.0','written-permission'])ok(!S.rightsReview({...rec,rights:{...rec.rights,recording:{status,evidence:'fixture'}}}).structurallyComplete,'Reject insufficient '+status);
const html=read('studio.html'),script=read('studio.mjs');
ok(html.includes("script-src 'self'")&&html.includes("connect-src 'none'")&&html.includes("object-src 'none'"),'Restrictive CSP');
ok(!/<script\b(?![^>]*\bsrc=)[^>]*>/i.test(html),'No inline script');
ok(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(script),'No dynamic HTML sinks in Studio module');
ok(!/\b(?:eval|Function)\s*\(/.test(script),'No dynamic code execution in Studio module');
ok(!/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\s*\(/.test(script),'No explicit external networking in Studio module');
const isAsset=p=>p==='index.html'||/\.(?:mp3|wav|flac|ogg|m4a|aac|opus|mp4|webm|mov|mid|midi|musicxml|mxl|onnx|safetensors|pt|pth|tflite|h5|npz|npy|zip|tar|gz|7z|rar|csv|tsv|f0|pitch|textgrid)$/i.test(p)||/(?:^|\/)(?:datasets?|corpora|models?|public-content|assets|content)\//i.test(p);
const secretPatterns=[/\bgh[pousr]_[A-Za-z0-9]{30,}\b/,/\bgithub_pat_[A-Za-z0-9_]{30,}\b/,/\bAKIA[A-Z0-9]{16}\b/,/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/];
const rootPath=fileURLToPath(root);
const pos=process.argv.indexOf('--base');
if(pos!==-1){const base=process.argv[pos+1];ok(/^[a-f0-9]{40}$/.test(base),'Valid immutable base commit');const diff=execFileSync('git',['diff','--name-only','-z','--diff-filter=AMRC',base,'HEAD'],{encoding:'utf8',cwd:new URL('../',import.meta.url)}).split('\0').filter(Boolean);const blocked=diff.filter(isAsset);ok(!blocked.length,'New or modified content assets or classic chart source need human rights review: '+blocked.join(', '));for(const p of diff){const full=resolve(rootPath,p),st=lstatSync(full);ok(st.isFile()&&!st.isSymbolicLink(),'No new symlink or special file: '+p);ok(!/(?:^|\/)(?:\.env(?:\..*)?|id_rsa|id_ed25519)$/i.test(p),'No credential files: '+p);if(st.size<=5*1024*1024){const content=readFileSync(full,'utf8');ok(!secretPatterns.some(re=>re.test(content)),'Possible secret in changed file: '+p+' (value suppressed)')}}try{execFileSync('git',['diff','--check',base,'HEAD'],{cwd:rootPath,stdio:'pipe'});ok(true,'No whitespace errors')}catch{throw Error('git diff --check failed; inspect locally without exposing sensitive values')}console.log('Changed asset policy checked against '+base+'; '+diff.length+' paths');}
else console.log('Local quality checks only; pass --base <40-character commit SHA> for changed-content gate.');
if(process.argv.includes('--production'))throw Error('Production blocked: classic repertoire rights and external datasets are not cleared.');
console.log('Quality/security/rights-policy assertions: '+checks+' (not a legal clearance or complete security audit)');
