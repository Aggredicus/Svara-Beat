import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = process.env.SVARA_TEST_URL || 'http://127.0.0.1:8765';
const temp = await mkdtemp(join(tmpdir(),'svara-browser-'));
const fixture = join(temp,'voice.wav');
// Explicit synthetic fixture: 220 Hz harmonic tone; not a real vocal.
function wav(seconds=4){
  const rate=48000,n=rate*seconds,buf=Buffer.alloc(44+n*2);
  buf.write('RIFF',0);buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);
  buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);
  buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);
  buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)buf.writeInt16LE(Math.round(7500*Math.sin(2*Math.PI*220*i/rate)+1800*Math.sin(4*Math.PI*220*i/rate)),44+2*i);
  return buf;
}
await writeFile(fixture,wav());
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+fixture]});
let checks=0;
function ok(value,message){assert.ok(value,message);checks++}
try{
 for(const [name,viewport] of Object.entries({desktop:{width:1280,height:800},phonePortrait:{width:412,height:915},phoneLandscape:{width:915,height:412}})){
  const ctx=await browser.newContext({viewport,permissions:['microphone'],acceptDownloads:true});
  const page=await ctx.newPage(),errors=[],failures=[],outbound=[];
  await page.addInitScript(()=>{const m=navigator.mediaDevices;if(m){const original=m.getUserMedia.bind(m);window.__testTracks=[];m.getUserMedia=async(...args)=>{const s=await original(...args);window.__testTracks.push(...s.getTracks());return s}}});
  page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(base))outbound.push(req.url())});
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',req=>{if(req.url().startsWith(base)&&!req.url().includes('csp-probe=1'))failures.push(req.url()+': '+req.failure()?.errorText)});
  page.on('response',res=>{if(res.url().startsWith(base)&&res.status()>=400)failures.push(res.url()+': '+res.status())});
  const $=id=>page.locator('#'+id);
  try{
   await page.goto(base+'/studio.html',{waitUntil:'networkidle'});
   await page.waitForFunction(()=>document.querySelector('#path').options.length===1);
   ok((await $('titleText').innerText()).includes('Foundations'),'Studio initialized');
   ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'No horizontal overflow at '+name);
   await $('academyTab').click();ok(await $('academyList').getByRole('button').count()===36,'36 Academy entries');
   await $('academyLevel').selectOption('3');ok(await $('academyList').getByRole('button').count()===6,'Academy level filter');
   await $('academySearch').fill('glide');ok(await $('academyList').getByRole('button').count()===2,'Academy text filter');
   await $('academyList').getByRole('button',{name:/Slow ascending glide/}).click();
   ok((await $('titleText').innerText()).includes('Slow ascending glide'),'Academy target loads');
   await page.getByText('Practice a passage',{exact:true}).click();await $('excerptStart').fill('0.25');await $('excerptEnd').fill('1.25');await $('excerptApply').click();
   ok((await $('titleText').innerText()).includes('excerpt')&&(await $('meta').innerText()).includes('1.00 s'),'Passage slicing');
   await $('excerptRestore').click();ok((await $('titleText').innerText())==='Slow ascending glide','Restore full study');
   await $('editorTab').click();await $('addPath').click();ok(await $('path').locator('option').count()===2,'Duplicate path');
   await $('undo').click();ok(await $('path').locator('option').count()===1,'Undo path edit');
   await $('importKind').selectOption('symbolic');await $('importFile').setInputFiles({name:'pattern.txt',mimeType:'text/plain',buffer:Buffer.from('S:4')});
   await $('import').click();await page.waitForFunction(()=>document.querySelector('#titleText').textContent==='Symbolic import');
   const downloadPromise=page.waitForEvent('download');await $('export').click();let dl=await downloadPromise;ok(dl.suggestedFilename()==='trajectory.stf.json','STF export');
   await $('name').fill('Browser fixture');await $('rename').click();ok((await $('titleText').innerText())==='Browser fixture','Rename');
   await $('libraryTab').click();await $('save').click();ok(await $('library').getByRole('button',{name:'Browser fixture',exact:true}).count()===1,'Local save');
   ok((await $('librarySummary').innerText()).includes('37 of 37'),'Combined library count');
   ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'No horizontal library overflow at '+name);
   await $('librarySource').selectOption('academy');await $('libraryLevel').selectOption('3');await $('librarySearch').fill('slow glide');
   ok(await $('library').getByRole('button',{name:'Slow ascending glide',exact:true}).count()===1,'Library combined text, source and level filter');
   await $('libraryLevel').selectOption('0');await $('librarySearch').fill('');await $('librarySource').selectOption('all');
   await page.getByText('Import private STF files',{exact:true}).click();
   const sessionFixture={format:'STF',version:'0.1',title:'Session pitch fixture',tonicHz:220,duration:1,paths:[[{t:0,p:0},{t:1,p:0}]],pedagogy:{id:'sa-hold',category:{toString:0}},provenance:{kind:'original-synthetic',rights:'cleared'}};
   const file=(name,data)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   await $('libraryFiles').setInputFiles([file('session.json',sessionFixture),file('session2.json',{...sessionFixture,title:'Second session fixture'})]);
   await $('libraryImport').click();await page.waitForFunction(()=>document.querySelector('#librarySummary').textContent.includes('2/10 session imports'));
   await $('librarySource').selectOption('session');
   ok(await $('library').getByRole('button',{name:'Session pitch fixture',exact:true}).count()===1,'Session library import displayed');
   ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('svara.trajectory.library.v1')).length===1),'Session import does not persist');
   await $('libraryFiles').setInputFiles([file('valid.json',sessionFixture),file('invalid.json',{})]);await $('libraryImport').click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Invalid STF'));
   ok((await $('librarySummary').innerText()).includes('2/10 session imports'),'Batch rejection preserves prior session');
   await $('library').getByRole('button',{name:'Listen to Session pitch fixture',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Listen to the synthesized reference'));
   ok((await $('titleText').innerText())==='Session pitch fixture'&&await $('stop').isEnabled(),'Library direct synthesized playback');
   await $('stop').click();
   await $('libraryTab').click();await $('libraryClearSession').click();
   ok((await $('librarySummary').innerText()).includes('0/10 session imports')&&(await $('library').innerText()).includes('No matching pieces'),'Clear session without clearing saved');
   await $('librarySource').selectOption('all');
   await $('practiceTab').click();await $('exercise').selectOption('meend');ok((await $('titleText').innerText()).includes('Meend'),'Load exercise');
   await $('libraryTab').click();await $('library').getByRole('button',{name:'Browser fixture',exact:true}).click();ok((await $('titleText').innerText())==='Browser fixture','Reload saved trajectory');
   await $('researchTab').click();await $('inspect').click();ok((await $('analysisOut').innerText()).includes('Scale coverage'),'Analysis panel');
   ok((await $('ornamentSummary').innerText()).includes('analysis segments'),'Ornament geometry summary');
   await $('grammarDemo').click();ok((await $('grammarStatus').innerText()).includes('2 labels'),'Artificial grammar model loaded');
   await $('grammarAnalyze').click();ok((await $('grammarResult').innerText()).includes('transitions'),'Phrase analysis displayed');
   ok(await $('grammarExport').isEnabled(),'Phrase result export enabled');
   await $('grammarClear').click();ok(await $('grammarExport').isDisabled()&&(await $('grammarStatus').innerText())==='No model loaded.','Private grammar model cleared');
   await $('corpusDemo').click();ok((await $('corpusResult').innerText()).includes('Grammar accuracy: 100.0%'),'Synthetic held-out grammar evaluation');
   ok((await $('corpusResult').innerText()).includes('octave-error-fixture | pitch 0.0% | chroma 100.0%'),'Pitch vs chroma benchmark distinction');
   ok(await $('corpusExport').isEnabled(),'Corpus report export available');
   await $('corpusClear').click();ok(await $('corpusExport').isDisabled(),'Private corpus results cleared');
   ok(await $('ornamentOverlay').isChecked(),'Geometry overlay enabled');
   await $('ornamentOverlay').uncheck();ok(!(await $('ornamentOverlay').isChecked()),'Overlay toggle');
   await $('performanceGeometry').click();ok((await $('comparePerformance').innerText()).includes('Sing a performance'),'No fabricated performance comparison');
   const manifest={id:'untrusted-fixture',rights:Object.fromEntries(['composition','lyrics','recording','annotation','code','modelWeights'].map(k=>[k,{status:'not-applicable',evidence:'fixture'}])),publicReleaseApproved:true};
   await $('manifest').setInputFiles({name:'manifest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(manifest))});await $('checkRights').click();
   await page.waitForFunction(()=>document.querySelector('#rightsOut').textContent.includes('publicReleaseApproved'));
   ok(JSON.parse(await $('rightsOut').innerText()).publicReleaseApproved===false,'Imported declaration never authorizes release');
   await $('editorTab').click();await $('importKind').selectOption('auto');
   const hostileTitle='<img src=x onerror="window.__svaraInjected=1">';
   const doc={format:'STF',version:'0.1',title:hostileTitle,tonicHz:220,duration:1,paths:[[{t:0,p:0},{t:1,p:0}]],pedagogy:{id:'sa-hold'},provenance:{kind:'original-synthetic',rights:'cleared'}};
   await $('importFile').setInputFiles({name:'hostile.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});await $('import').click();
   await page.waitForFunction(t=>document.querySelector('#titleText').textContent===t,hostileTitle);
   ok(await $('titleText').locator('img').count()===0&&await page.evaluate(()=>window.__svaraInjected===undefined),'Hostile title is text, not HTML');
   await $('libraryTab').click();await $('save').click();
   ok(await page.evaluate(()=>{const x=JSON.parse(localStorage.getItem('svara.trajectory.library.v1'))[0];return x.provenance.kind==='private-import'&&x.provenance.rights==='unreviewed'&&x.pedagogy.id===null}),'Forged provenance stripped before storage');
   await $('editorTab').click();
   await $('importFile').setInputFiles({name:'malformed.json',mimeType:'application/json',buffer:Buffer.from('{"__proto__":{"polluted":true}}')});await $('import').click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Forbidden object key'));
   ok((await $('titleText').innerText())===hostileTitle&&await page.evaluate(()=>({}).polluted===undefined),'Invalid import leaves current document intact');
   ok(await page.evaluate(()=>new Promise(resolve=>{let timer=setTimeout(()=>resolve(false),3000);window.addEventListener('securitypolicyviolation',e=>{if(e.violatedDirective==='connect-src'){clearTimeout(timer);resolve(true)}},{once:true});fetch('./studio.html?csp-probe=1').catch(()=>{})})),'CSP blocks unexpected network requests');
   await $('editorTab').click();
   await page.getByText('Convert full timestamped source file to a private excerpt',{exact:true}).click();
   await $('sourceStart').fill('10');await $('sourceEnd').fill('10.5');
   await $('sourceF0').setInputFiles({name:'source.pitch',mimeType:'text/plain',buffer:Buffer.from('10 220\n10.025 440\n10.05 0\n10.4 220\n10.5 220')});
   await $('convertExcerpt').click();await page.waitForFunction(()=>document.querySelector('#titleText').textContent==='Source F0 excerpt');
   ok((await $('sourceExcerptSummary').innerText()).includes('5 observed samples'),'Source window conversion');
   await $('sourceAnnotations').setInputFiles({name:'annotations.txt',mimeType:'text/plain',buffer:Buffer.from('9.9\t0\t0.3\tS R\n10.4\t1\t0.2\tP')});
   await $('attachSourceAnnotations').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('2 source annotations attached'));
   ok((await $('sourceExcerptSummary').innerText()).includes('unobserved spans'),'Source metadata retained after annotation');
   await $('audioFile').setInputFiles(fixture);await $('transcribe').click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Transcription ready'),{},{timeout:30000});
   ok(await $('sourcePlay').isEnabled(),'Local audio decoded and worker completed');
   ok((await $('meta').innerText()).includes('4.00 s'),'Expected fixture duration');
   await $('reviewPitch').click();ok((await $('pitchReview').innerText()).includes('proposed octave corrections'),'Pitch evidence review');
   ok(await $('applyPitch').isDisabled(),'Clean synthetic voice has no proposed octave corrections');
   if(name==='desktop'){
    const raw=Array.from({length:41},(_,i)=>({t:i/40,p:i===20?1200:0,confidence:i===20?.4:.95}));
    const stf={format:'STF',version:'0.1',title:'Octave fixture',tonicHz:220,duration:1,paths:[raw],raw};
    await $('importKind').selectOption('auto');await $('importFile').setInputFiles({name:'octave.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(stf))});await $('import').click();
    await page.waitForFunction(()=>document.querySelector('#titleText').textContent==='Octave fixture');
    await $('reviewPitch').click();ok((await $('pitchReview').innerText()).includes('1 proposed'),'Octave proposal shown');
    await $('applyPitch').click();ok(await $('path').locator('option').count()===2,'Reconstructed alternative added');
    await $('undo').click();ok(await $('path').locator('option').count()===1,'Reconstruction undo preserves original');
    await $('audioFile').setInputFiles(fixture);await $('transcribe').click();
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Transcription ready'),{},{timeout:30000});
   }
   await $('practiceTab').click();await $('sing').click();
   await page.waitForFunction(()=>document.querySelector('#detail').textContent.includes('Hz'),{},{timeout:15000});
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Practice result'),{},{timeout:15000});
   ok((await $('pitch').innerText())!=='—','Microphone fixture scored');
   await $('researchTab').click();await $('performanceGeometry').click();
   ok((await $('comparePerformance').innerText()).includes('voicedOverlap'),'Timestamped performance geometry comparison');
   await $('practiceTab').click();
   ok((await $('audioDiagnostics').innerText()).includes('AudioWorklet + worker'),'Dedicated audio capture and worker active');
   ok(/\b[1-9]\d* pitch frames\b/.test(await $('audioDiagnostics').innerText()),'Audio frame diagnostics');
   ok((await $('pronunciation').innerText())==='—','Pronunciation not fabricated');
   ok(await $('sing').isEnabled(),'Controls released after run');
   ok(await page.evaluate(()=>window.__testTracks.length>0&&window.__testTracks.every(t=>t.readyState==='ended')),'Microphone tracks released');
   if(name==='desktop'){
    await $('echoMode').selectOption('browser');await $('guide').check();await $('sing').click();
    await page.waitForFunction(()=>document.querySelector('#audioDiagnostics').textContent.includes('Browser echo cancellation'),{},{timeout:15000});
    ok(await $('echoMode').isDisabled(),'Echo mode locked during capture');
    await $('stop').click();ok(await page.evaluate(()=>window.__testTracks.every(t=>t.readyState==='ended')),'Browser mode releases microphone');
    await $('echoMode').selectOption('calibrated');await $('sing').click();
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Calibrating speaker echo'),{},{timeout:15000});
    await $('stop').click();ok(await $('sing').isEnabled()&&await page.evaluate(()=>window.__testTracks.every(t=>t.readyState==='ended')),'Calibration cancellation releases resources');
   }
   ok(outbound.length===0,'No external HTTP requests during Studio use: '+outbound.join('; '));
   ok(errors.length===0,'Browser exceptions: '+errors.join('; '));ok(failures.length===0,'Resource failures: '+failures.join('; '));
   await mkdir('test-artifacts',{recursive:true});await page.screenshot({path:'test-artifacts/'+name+'.png',fullPage:true});
   console.log(name+' passed');
  }catch(error){await mkdir('test-artifacts',{recursive:true});await page.screenshot({path:'test-artifacts/'+name+'-failure.png',fullPage:true}).catch(()=>{});throw error}
  finally{await ctx.close()}
 }
 console.log('Browser smoke assertions:',checks,'(synthetic microphone fixture, not physical device)');
}finally{await browser.close();await rm(temp,{recursive:true,force:true})}
