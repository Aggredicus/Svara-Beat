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
  const page=await ctx.newPage(),errors=[],failures=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',req=>{if(req.url().startsWith(base))failures.push(req.url()+': '+req.failure()?.errorText)});
  page.on('response',res=>{if(res.url().startsWith(base)&&res.status()>=400)failures.push(res.url()+': '+res.status())});
  const $=id=>page.locator('#'+id);
  try{
   await page.goto(base+'/studio.html',{waitUntil:'networkidle'});
   await page.waitForFunction(()=>document.querySelector('#path').options.length===1);
   ok((await $('titleText').innerText()).includes('Foundations'),'Studio initialized');
   ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'No horizontal overflow at '+name);
   await $('editorTab').click();await $('addPath').click();ok(await $('path').locator('option').count()===2,'Duplicate path');
   await $('undo').click();ok(await $('path').locator('option').count()===1,'Undo path edit');
   await $('importKind').selectOption('symbolic');await $('importFile').setInputFiles({name:'pattern.txt',mimeType:'text/plain',buffer:Buffer.from('S:4')});
   await $('import').click();await page.waitForFunction(()=>document.querySelector('#titleText').textContent==='Symbolic import');
   const downloadPromise=page.waitForEvent('download');await $('export').click();let dl=await downloadPromise;ok(dl.suggestedFilename()==='trajectory.stf.json','STF export');
   await $('name').fill('Browser fixture');await $('rename').click();ok((await $('titleText').innerText())==='Browser fixture','Rename');
   await $('libraryTab').click();await $('save').click();ok(await $('library').getByRole('button',{name:'Browser fixture'}).count()===1,'Local save');
   await $('practiceTab').click();await $('exercise').selectOption('meend');ok((await $('titleText').innerText()).includes('Meend'),'Load exercise');
   await $('libraryTab').click();await $('library').getByRole('button',{name:'Browser fixture'}).click();ok((await $('titleText').innerText())==='Browser fixture','Reload saved trajectory');
   await $('researchTab').click();await $('inspect').click();ok((await $('analysisOut').innerText()).includes('Scale coverage'),'Analysis panel');
   await $('editorTab').click();await $('audioFile').setInputFiles(fixture);await $('transcribe').click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Transcription ready'),{},{timeout:30000});
   ok(await $('sourcePlay').isEnabled(),'Local audio decoded and worker completed');
   ok((await $('meta').innerText()).includes('4.00 s'),'Expected fixture duration');
   await $('practiceTab').click();await $('sing').click();
   await page.waitForFunction(()=>document.querySelector('#detail').textContent.includes('Hz'),{},{timeout:15000});
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Practice result'),{},{timeout:15000});
   ok((await $('pitch').innerText())!=='—','Microphone fixture scored');
   ok((await $('pronunciation').innerText())==='—','Pronunciation not fabricated');
   ok(await $('sing').isEnabled(),'Controls released after run');
   ok(errors.length===0,'Browser exceptions: '+errors.join('; '));ok(failures.length===0,'Resource failures: '+failures.join('; '));
   await mkdir('test-artifacts',{recursive:true});await page.screenshot({path:'test-artifacts/'+name+'.png',fullPage:true});
   console.log(name+' passed');
  }catch(error){await mkdir('test-artifacts',{recursive:true});await page.screenshot({path:'test-artifacts/'+name+'-failure.png',fullPage:true}).catch(()=>{});throw error}
  finally{await ctx.close()}
 }
 console.log('Browser smoke assertions:',checks,'(synthetic microphone fixture, not physical device)');
}finally{await browser.close();await rm(temp,{recursive:true,force:true})}
