import {gameAudio} from './trajectory/vocal-game.mjs';
import {initStage} from './trajectory/stage.mjs';
import {attackLevel,beatGrid,recitalGrade} from './trajectory/recital.mjs';
let stage;
import E from './trajectory/engine.mjs';
import A from './trajectory/advanced.mjs';
import D from './trajectory/datasets.mjs';
import L from './trajectory/academy.mjs';
import S from './trajectory/security.mjs';
import Q from './trajectory/echo.mjs';
import R from './trajectory/reconstruction.mjs';
import O from './trajectory/ornaments.mjs';
import G from './trajectory/grammar.mjs';
import C from './trajectory/corpus.mjs';
import X from './trajectory/conversion.mjs';
import M from './trajectory/library.mjs';
import B from './trajectory/audio-benchmark.mjs';
import {practicePitch} from './trajectory/live-pitch.mjs';
import {vocalPlan} from './trajectory/vocal-plan.mjs';
import {DEFAULT_VOLUME,DEFAULT_GUIDE_LEVEL,COUNT_IN_SECONDS,COUNT_IN_LEAD_SECONDS,countInPCM,countdownLabel,GUIDE_PEAK,BEAT_PEAK,DRONE_PEAK,volume,outputGain,microphoneConstraints,readyAudio,signalLevel} from './trajectory/audio-ux.mjs';
const $=id=>document.getElementById(id), canvas=$('chart'),g=canvas.getContext('2d');
let doc=E.exercise(),frames=[],undoStack=[],ctx=null,stream=null,analyser=null,input=null,nodes=[],running=null,raf=0,job=null,jobId=0,source=null,sourceNode=null,lastSample=-1,replayStart=0,starting=false,epoch=0,selectedPath=0,view=null,bounds=[-200,900],lastResult=null,lastAnalysis=null,capture=null,liveWorker=null,liveTransport='inactive',liveStats=null,accompanimentBus=null,guideBus=null,echoMode='raw',echoReport='',calibrationWait=null;
const status=(t,countdown=false)=>{stage?.status(t,countdown);const el=$('status'),overlay=$('scaleCountdown');el.classList.toggle('countdown',countdown);el.textContent=t;overlay.textContent=countdown?t:'';overlay.hidden=!countdown};
function tab(n){stage?.highlight(n);for(const k of ['practice','editor','library','research','academy'])$(k+'Tab').setAttribute('aria-pressed',String(k===n));$('editorPanel').hidden=n!=='editor';$('libraryPanel').hidden=n!=='library';$('researchPanel').hidden=n!=='research';$('academyPanel').hidden=n!=='academy';if(n==='academy')renderAcademy();if(n!=='editor')$('edit').checked=false;draw();if(n==='library')renderLibrary()}
for(const k of ['practice','editor','library','research','academy'])$(k+'Tab').onclick=()=>tab(k);
function sayError(e){status(e?.message||String(e))}
function sa(){const n=Number($('tonic').value);if(!Number.isFinite(n)||n<55||n>880)throw Error('Sa must be 55–880 Hz');return n}
function resetScore(){for(const k of ['pitch','rhythm','intonation','pronunciation','total'])$(k).textContent='—'}
let excerptParent=null;
function load(d,keepSource=false,keepParent=false){S.document(d);stop(false);if(!keepParent)excerptParent=null;doc=d;selectedPath=0;frames=[];undoStack=[];if(!keepSource){source=null;$('sourcePlay').disabled=true}if(Number.isFinite(doc.pedagogy?.bpm)&&doc.pedagogy.bpm>=30&&doc.pedagogy.bpm<=240)$('bpm').value=doc.pedagogy.bpm;if(typeof doc.pedagogy?.tala==='string'&&Object.hasOwn(A.tala,doc.pedagogy.tala))$('tala').value=doc.pedagogy.tala;refresh();resetScore();draw()}
function refresh(){$('sourceExcerptSummary').textContent=doc.sourceExcerpt&&Number.isFinite(doc.sourceExcerpt.start)&&Number.isFinite(doc.sourceExcerpt.end)&&Array.isArray(doc.sourceExcerpt.missingIntervals)?'Source window '+doc.sourceExcerpt.start+'–'+doc.sourceExcerpt.end+' s · '+doc.sourceExcerpt.selectedRows+' observed samples · '+doc.sourceExcerpt.missingIntervals.length+' unobserved spans. Missing evidence is not confirmed silence.':'No timestamped source excerpt loaded.';clearOrnamentView();clearReconstruction();$('excerptStart').value=0;$('excerptEnd').value=doc.duration;$('excerptStart').max=doc.duration;$('excerptEnd').max=doc.duration;$('excerptRestore').disabled=!excerptParent;lastAnalysis=null;$('analysisOut').textContent='';const candidates=A.tonicCandidates(doc.raw||[],doc.tonicHz);$('tonicCandidate').replaceChildren(...candidates.map(q=>new Option(q.hz.toFixed(2)+' Hz · pitch-class peak',String(q.hz))));$('rebase').disabled=!candidates.length;let min=Infinity,max=-Infinity;for(const path of doc.paths)for(const q of path)if(q.p!==null){min=Math.min(min,q.p);max=Math.max(max,q.p)}if(!Number.isFinite(min)){min=0;max=700}min=Math.floor((min-100)/100)*100;max=Math.ceil((max+100)/100)*100;if(max-min<400){min-=200;max+=200}bounds=[min,max];$('titleText').textContent=doc.title;$('meta').textContent=doc.duration.toFixed(2)+' s · '+doc.paths.length+' path(s) · STF 0.1';$('tonic').value=doc.tonicHz;$('name').value=doc.title;$('path').replaceChildren(...doc.paths.map((_,i)=>new Option('Path '+(i+1),String(i))));$('path').value=String(selectedPath)}
function currentPath(){return doc.paths[selectedPath]}
function draw(){
 if(stage?.piece){
  const time=running?Math.max(0,(ctx.currentTime-running.start)*running.speed):replayStart?(performance.now()-replayStart)/1000:null;
  stage.draw(time,frames,running,!!replayStart);return
 }
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,rect.width),h=Math.max(1,rect.height);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 const t=running&&!running.check?Math.max(0,(ctx.currentTime-running.start)*running.speed):replayStart?Math.min(doc.duration,(performance.now()-replayStart)/1000):null;
 const windowSec=Math.min(doc.duration,8),start=t===null?0:Math.max(0,Math.min(doc.duration-windowSec,t-windowSec*.35)),end=t===null?doc.duration:start+windowSec;
 const active=(doc.annotations||[]).find(q=>q.start<=(t??0)&&q.end>(t??0));$('annotationNow').textContent=active?(typeof active.kind==='string'?active.kind:'annotation')+' · '+active.label+' · '+active.start.toFixed(2)+'–'+active.end.toFixed(2)+' s':'';
 const [min,max]=bounds;
 const left=48,right=w-10,top=10,bottom=h-23,X=t=>left+(t-start)/(end-start)*(right-left),Y=p=>bottom-(p-min)/(max-min)*(bottom-top);
 view={start,end,min,max,left,right,top,bottom};
 g.font='11px system-ui';g.lineWidth=1;let lane=Math.max(100,Math.ceil((max-min)/1200)*100);for(let p=Math.ceil(min/lane)*lane;p<=max;p+=lane){let y=Y(p);g.strokeStyle=p%1200===0?'#526b78':'#33394b';g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke();g.fillStyle='#b9c0d1';g.fillText(E.svara(p),5,y+4)}
 const step=end-start>30?5:end-start>10?2:1;for(let q=Math.ceil(start/step)*step;q<=end;q+=step){let x=X(q);g.strokeStyle='#2a3040';g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom);g.stroke();g.fillStyle='#aeb7ca';g.fillText(q.toFixed(0)+'s',x,bottom+16)}
 g.save();g.beginPath();g.rect(left,top,right-left,bottom-top);g.clip();
 if($('ornamentOverlay').checked&&ornamentView&&ornamentView.path===selectedPath){const colors={'sustain':'#7897ac','ascending-glide':'#35b9a5','descending-glide':'#70a3ff','oscillation-like':'#cd9bf3','turn-like':'#efad69','mixed':'#9297a6'};for(const q of ornamentView.analysis.segments){if(q.end<start||q.start>end)continue;g.fillStyle=colors[q.kind]||colors.mixed;g.globalAlpha=.12;g.fillRect(X(q.start),top,Math.max(1,X(q.end)-X(q.start)),bottom-top);g.globalAlpha=.8;g.fillRect(X(q.start),top,Math.max(1,X(q.end)-X(q.start)),4);g.globalAlpha=1}}
 function trace(points,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();let pen=false;for(const q of points){if(q.t<start-1||q.t>end+1){pen=false;continue}if(q.p===null){pen=false;continue}if(pen)g.lineTo(X(q.t),Y(q.p));else g.moveTo(X(q.t),Y(q.p));pen=true}g.stroke()}
 const sample=path=>Array.from({length:Math.max(2,Math.ceil(w))},(_,i)=>{let t=start+i/(Math.max(2,Math.ceil(w))-1)*(end-start);return {t,p:E.at(path,t)}});doc.paths.forEach((p,i)=>{if(i!==selectedPath)trace(sample(p),'#71718f',1.4)});trace(sample(currentPath()),'#79e2d0',3);
 if($('edit').checked&&!running&&!replayStart){g.fillStyle='#d1fff6';for(const q of currentPath())if(q.p!==null){g.beginPath();g.arc(X(q.t),Y(q.p),3,0,Math.PI*2);g.fill()}}
 const played=t===null?frames:frames.filter(q=>q.t<=t+.05);trace(played,'#ff9978',2);
 if(t!==null){const x=X(Math.min(doc.duration,t));g.strokeStyle='#ffcd84';g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom);g.stroke();let p=played.at(-1);if(p&&p.p!==null&&Math.abs(p.t-t)<.15){g.fillStyle='#ff9978';g.beginPath();g.arc(x,Y(p.p),5,0,Math.PI*2);g.fill()}}
 g.restore();
}
new ResizeObserver(draw).observe(canvas);
function updateControls(active){for(const k of ['listen','sing','audioCheck','exercise','tonic','speed','tolerance','path','import','transcribe','edit','addPath','undo','simplify','rename','save','matchMode','tracking','tala','bpm','metronome','adaptive','rebase','excerptApply','academyNext','echoMode','guide','drone','reviewPitch','applyPitch','convertExcerpt','attachSourceAnnotations','benchRun','benchStress','vocalExport','stressRun'])$(k).disabled=active;$('stop').disabled=!!job||(!active&&!replayStart);$('excerptRestore').disabled=active||!excerptParent;if(!active){$('rebase').disabled=!$('tonicCandidate').options.length;$('reviewPitch').disabled=!doc.raw?.length;$('applyPitch').disabled=!reconstructionPreview?.changes.length}stage?.lock(active)}
const volumeKey='svara-studio-output-volume-v1',guideKey='svara-studio-guide-level-v1';
try{const v=localStorage.getItem(guideKey);$('guideVolume').value=v===null?DEFAULT_GUIDE_LEVEL:volume(v)}catch{}
try{const value=localStorage.getItem(volumeKey);$('outputVolume').value=value===null?DEFAULT_VOLUME:volume(value)}catch{}
function applyVolume(){const v=volume($('outputVolume').value);$('outputLevel').textContent=v+'%';if(ctx&&accompanimentBus&&ctx.state!=='closed'){const now=ctx.currentTime;accompanimentBus.gain.cancelScheduledValues(now);accompanimentBus.gain.setTargetAtTime(outputGain(v),now,.025)}}
$('outputVolume').oninput=()=>{if(echoMode==='calibrated'&&stream&&(starting||running)){stop(false);status('Volume changed. Restart singing to recalibrate echo.')}applyVolume();try{localStorage.setItem(volumeKey,$('outputVolume').value)}catch{}};
applyVolume();
function applyGuideLevel(){const v=volume($('guideVolume').value);$('guideLevel').textContent=v+'%';if(guideBus&&ctx?.state!=='closed'&&running?.sing&&!running.check){guideBus.gain.setTargetAtTime(v/100,ctx.currentTime,.025)}}
$('guideVolume').oninput=()=>{if(echoMode==='calibrated'&&stream&&(starting||running)){stop(false);status('Guide level changed. Restart singing to recalibrate echo.')}applyGuideLevel();try{localStorage.setItem(guideKey,$('guideVolume').value)}catch{}};
applyGuideLevel();
async function audio(){if(!ctx||ctx.state==='closed'){ctx=new AudioContext();accompanimentBus=ctx.createGain();accompanimentBus.gain.value=outputGain($('outputVolume').value);accompanimentBus.connect(ctx.destination);guideBus=ctx.createGain();guideBus.connect(accompanimentBus);const context=ctx;context.addEventListener('statechange',()=>{if(context===ctx&&running&&context.state!=='running'){stop(false);status('Audio output interrupted. Check your media route and start again.')}})}await readyAudio(ctx);return ctx}
function countIn(run){
 const pcm=countInPCM(ctx.sampleRate),buffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate),source=ctx.createBufferSource();
 buffer.copyToChannel(pcm,0);source.buffer=buffer;source.connect(accompanimentBus);
 source.start(run.start-COUNT_IN_SECONDS);nodes.push(source);
}
function stop(report=true){$('entryCount').hidden=true;$('scaleCountdown').hidden=true;$('scaleCountdown').textContent='';$('status').classList.remove('countdown');if(/^[123]$/.test($('status').textContent))$('status').textContent='';epoch++;starting=false;cancelAnimationFrame(raf);closeCapture();if(sourceNode){try{sourceNode.stop()}catch{}sourceNode=null}for(const n of nodes){try{n.stop()}catch{}try{n.disconnect()}catch{}}nodes=[];if(input)input.disconnect();input=null;analyser=null;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;const run=running;running=null;replayStart=0;if(run?.sing&&liveStats)showDiagnostics(true);updateControls(false);if(report&&run){if(run.check){status('Audio check ended. Adjust media volume or headphones, then Start singing.')}else if(run.sing){const result=lastResult=stage?.piece?recitalGrade(doc,frames,run.tolerance):A.grade(doc,frames,run.tolerance,run.exact);if(run.finished)recordProgress(doc,result);for(const [k,v] of Object.entries(result.metrics))$(k).textContent=v===null?'—':Math.round(v)+'%';$('total').textContent=result.total===null?'—':Math.round(result.total)+'% '+(result.total>=97?'S':result.total>=90?'A':result.total>=80?'B':result.total>=70?'C':result.total>=60?'D':'F');status('Practice result · path '+(result.path+1)+' · '+result.gradedWeight+'% of rubric graded'+(run.finished?'':' · stopped early'));}else status('Playback stopped.')}else if(report)status('Stopped.');draw();if(report&&run)stage?.finish(run,lastResult,frames)}
function scheduleBeats(run){const bpm=Number($('bpm').value),beats=stage?.piece?beatGrid(stage.piece,doc.duration):A.beats($('tala').value,bpm,doc.duration),o=ctx.createOscillator(),gain=ctx.createGain();gain.gain.value=0;o.connect(gain).connect(accompanimentBus);o.start(run.start);for(const beat of beats){let t=run.start+beat.t/run.speed;o.frequency.setValueAtTime(beat.accent?1050:660,t);gain.gain.setValueAtTime(BEAT_PEAK,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.045)}o.stop(run.start+doc.duration/run.speed+.05);nodes.push(o,gain)}
function scheduleGuide(run){
 if(stage?.piece?.take){
   const buffer=ctx.createBuffer(1,run.vocalPCM.length,stage.piece.take.sampleRate);
   buffer.copyToChannel(run.vocalPCM,0);
   const voice=ctx.createBufferSource();
   voice.buffer=buffer;
   guideBus.gain.cancelScheduledValues(ctx.currentTime);
   guideBus.gain.value=run.sing?volume($('guideVolume').value)/100:1;
   voice.connect(guideBus);
   voice.start(run.start);
   nodes.push(voice);
   return;
 }
 const duration=doc.duration/run.speed,osc=ctx.createOscillator(),gain=ctx.createGain(),count=Math.max(2,Math.ceil(duration*100));const f=new Float32Array(count),a=new Float32Array(count);
 let j=0;for(let i=0;i<count;i++){const t=doc.duration*i/(count-1),p=E.at(currentPath(),t);f[i]=p===null?doc.tonicHz:E.frequency(p,doc.tonicHz);a[i]=p===null?0:GUIDE_PEAK;
  if(stage?.piece){
   while(j+1<doc.annotations.length && t>=doc.annotations[j].end) j++;
   a[i]*=attackLevel(doc,t,j);
  }
 }
 a[0]=0;a[count-1]=0;if(stage?.piece)osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(5),new Float32Array([0,1,.24,.12,.035])));
 else osc.type='sine';
 osc.frequency.setValueCurveAtTime(f,run.start,duration);gain.gain.setValueCurveAtTime(a,run.start,duration);guideBus.gain.cancelScheduledValues(ctx.currentTime);guideBus.gain.value=run.sing?volume($('guideVolume').value)/100:1;osc.connect(gain).connect(guideBus);osc.start(run.start);osc.stop(run.start+duration+.01);nodes.push(osc,gain);
}
function closeCapture(){
 if(calibrationWait){calibrationWait.reject(Error('Calibration stopped'));calibrationWait=null}
 if(capture){try{capture.port.postMessage({type:'close'});capture.port.close();if(accompanimentBus)try{accompanimentBus.disconnect(capture)}catch{}capture.disconnect()}catch{}capture=null}
 if(liveWorker){liveWorker.terminate();liveWorker=null}
}
function attachAnalyser(){if(echoMode==='calibrated')throw Error('Calibrated mode needs AudioWorklet; choose Browser or Raw mode');analyser=ctx.createAnalyser();analyser.fftSize=ctx.sampleRate>=80000?8192:4096;input.connect(analyser);liveTransport='Analyser fallback';}
function showDiagnostics(final=false){stage?.level();
 if(!liveStats)return;
 const s=liveStats,sort=a=>[...a].sort((x,y)=>x-y),p95=a=>a.length?sort(a)[Math.max(0,Math.ceil(a.length*.95)-1)].toFixed(1):'—';
 $('audioDiagnostics').textContent=(final?'Last session: ':'')+liveTransport+' · '+s.rate+' Hz · '+s.frames+' pitch frames · '+s.dropped+' skipped windows · analysis p95 '+p95(s.compute)+' ms · frame delivery age p95 '+p95(s.age)+' ms (not acoustic latency) · '+echoReport;
}
function acceptPitch(z,center,run){
 if(running!==run||!run.sing)return;
 if(run.check){$('detail').textContent=z.hz>0&&z.confidence>=.5?'Mic check · '+E.svara(E.cents(z.hz,doc.tonicHz))+' · '+z.hz.toFixed(1)+' Hz':'Mic check · no reliable voiced pitch';const s=liveStats;if(s){s.frames++;s.dropped=Math.max(s.dropped,z.dropped||0);if(s.frames%10===1){$('inputLevel').textContent='Microphone level: '+signalLevel(z.rms);showDiagnostics()}}return}
 const at=(center-run.start)*run.speed;
 if(at<0){if(!liveStats?.lastLevel||center-liveStats.lastLevel>.25){$('inputLevel').textContent='Microphone level: '+signalLevel(z.rms);if(liveStats)liveStats.lastLevel=center}return}
 if(at>doc.duration||at<=(frames.at(-1)?.t??-1))return;
 const reliable=z.hz>0&&z.confidence>=.5,p=reliable?E.cents(z.hz,doc.tonicHz):null,target=E.at(currentPath(),at);
 frames.push({t:at,p,confidence:z.confidence});
 const s=liveStats;if(s){s.frames++;s.dropped=Math.max(s.dropped,z.dropped||0);if(Number.isFinite(z.computeMs)&&s.compute.length<12000)s.compute.push(z.computeMs);if(s.age.length<12000)s.age.push(Math.max(0,(ctx.currentTime-center)*1000));if(s.frames%10===1){$('inputLevel').textContent='Microphone level: '+signalLevel(z.rms);showDiagnostics()}}
 $('detail').textContent=p===null?'No reliable voiced pitch':E.svara(p)+' · '+z.hz.toFixed(1)+' Hz'+(target===null?'':' · '+Math.round(p-target)+'¢ vs target')+' · confidence '+Math.round(z.confidence*100)+'%';
}
async function calibrateCapture(ticket){
 if(!capture||!liveWorker)throw Error('Calibrated mode unavailable');
 if(ctx.sampleRate>96000)throw Error('Calibrated mode supports up to 96 kHz');
 status('Calibrating speaker echo: stay silent during two quiet noise bursts.');
 const startFrame=Math.ceil((ctx.currentTime+.35)*ctx.sampleRate/128)*128,start=startFrame/ctx.sampleRate,data=Q.probe(ctx.sampleRate);
 const source=ctx.createBufferSource(),buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);buffer.copyToChannel(data,0);source.buffer=buffer;source.connect(accompanimentBus);nodes.push(source);
 const result=new Promise((resolve,reject)=>{let timer=setTimeout(()=>{calibrationWait=null;reject(Error('Calibration timed out; try Browser mode'))},9000);calibrationWait={resolve:m=>{clearTimeout(timer);calibrationWait=null;resolve(m)},reject:e=>{clearTimeout(timer);calibrationWait=null;reject(e)}}});
 capture.port.postMessage({type:'calibrate',start:startFrame,length:data.length});source.start(start);
 const m=await result;if(ticket!==epoch)return;echoReport='Calibrated echo · '+m.delayMs.toFixed(1)+' ms dominant path · '+m.validationDb.toFixed(1)+' dB test suppression';showDiagnostics();
}
async function setupCapture(ticket){
 liveStats={rate:ctx.sampleRate,frames:0,dropped:0,compute:[],age:[]};liveTransport='Initializing';
 if(!ctx.audioWorklet||typeof AudioWorkletNode!=='function'){attachAnalyser();return}
 try{
  await ctx.audioWorklet.addModule(new URL('./trajectory/capture-worklet.mjs',import.meta.url));
  if(ticket!==epoch)return;
  const node=new AudioWorkletNode(ctx,'svara-capture',{numberOfInputs:2,numberOfOutputs:1,outputChannelCount:[1]});
  capture=node;
  const worker=new Worker(new URL('./trajectory/live-worker.mjs',import.meta.url),{type:'module'});liveWorker=worker;
  const channel=new MessageChannel();
  const ready=new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Pitch worker initialization timeout')),2500);
   worker.onmessage=({data})=>{
    if(data.type==='ready'){clearTimeout(timer);resolve()}
    else if(data.type==='model-ready'){calibrationWait?.resolve(data)}
    else if(data.type==='calibration-error'){calibrationWait?.reject(Error(data.message))}
    else if(data.type==='pitch'&&liveWorker===worker&&running)acceptPitch(data,data.centerSeconds,running);
    else if(data.type==='error'){clearTimeout(timer);reject(Error(data.message));if(running&&liveWorker===worker){if(echoMode==='calibrated'){stop(false);status('Echo processor failed; select Browser or Raw mode.')}else{closeCapture();attachAnalyser();showDiagnostics()}}}
   };
   worker.onerror=()=>{clearTimeout(timer);reject(Error('Pitch worker failed'));if(running&&liveWorker===worker){if(echoMode==='calibrated'){stop(false);status('Echo processor failed; select Browser or Raw mode.')}else{closeCapture();attachAnalyser();showDiagnostics()}}};
  });
  worker.postMessage({type:'connect',port:channel.port1,rate:ctx.sampleRate,mode:$('tracking').value},[channel.port1]);
  node.port.postMessage({type:'connect',port:channel.port2},[channel.port2]);
  await ready;
  if(ticket!==epoch)return;
  node.onprocessorerror=()=>{if(capture===node&&running){if(echoMode==='calibrated'){stop(false);status('Echo processor failed; select Browser or Raw mode.')}else{closeCapture();attachAnalyser();showDiagnostics()}}};
  input.connect(node,0,0);accompanimentBus.connect(node,0,1);node.connect(ctx.destination);liveTransport='AudioWorklet + worker';showDiagnostics();
 }catch(e){if(ticket===epoch){closeCapture();attachAnalyser();showDiagnostics()}}
}
async function begin(sing,check=false){if(starting||running||job)return;stop(false);const ticket=++epoch;starting=true;updateControls(true);status(sing?'Requesting microphone…':'Preparing guide…');try{doc.tonicHz=sa();await audio();if(ticket!==epoch)return;if(sing){if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone needs HTTPS or localhost');const choice=$('echoMode').value,playing=($('guide').checked&&!stage?.silent)||$('drone').checked||$('metronome').checked;echoMode=check&&choice==='calibrated'?'browser':choice==='auto'?(playing||check?'browser':'raw'):choice;echoReport=echoMode==='calibrated'?'Calibrated mode (pending)':echoMode==='browser'?'Browser echo cancellation requested':'Raw musical input';const acquired=await navigator.mediaDevices.getUserMedia(microphoneConstraints(echoMode));if(ticket!==epoch){acquired.getTracks().forEach(t=>t.stop());return}stream=acquired;for(const track of acquired.getAudioTracks())track.addEventListener('ended',()=>{if(stream===acquired&&(starting||running)){stop(false);status('Microphone disconnected. Reconnect and start again.')}});status('Microphone connected · preparing audio output…');if(!await readyAudio(ctx,()=>ticket===epoch))return;const settings=stream.getAudioTracks()[0]?.getSettings?.()||{};if(echoMode==='browser')echoReport=settings.echoCancellation===true?'Browser echo cancellation enabled':settings.echoCancellation===false?'Browser echo cancellation not enabled; use headphones':'Browser echo cancellation status unknown';if(echoMode==='calibrated'&&settings.echoCancellation===true)throw Error('Cannot disable browser echo processing; choose Browser mode');echoReport+=' · AGC '+(settings.autoGainControl===true?'on':settings.autoGainControl===false?'off':'unknown')+' · noise suppression '+(settings.noiseSuppression===true?'on':settings.noiseSuppression===false?'off':'unknown');$('inputLevel').textContent='Microphone level: waiting for singing';input=ctx.createMediaStreamSource(stream);await setupCapture(ticket);if(ticket!==epoch)return;if(echoMode==='calibrated'){if(volume($('outputVolume').value)<15)throw Error('Raise playback volume above 15% before echo calibration.');await calibrateCapture(ticket)}}
 if(ticket!==epoch||!await readyAudio(ctx,()=>ticket===epoch))return;if(ticket!==epoch)return;if(sing&&!check&&!stage?.piece){const rect=canvas.getBoundingClientRect();if(rect.top<0||rect.bottom>innerHeight)canvas.scrollIntoView({block:'center',behavior:'auto'})}starting=false;if(!check){frames=[];resetScore()}lastSample=-1;
 const vocalPCM=stage?.piece?.take&&!check&&(!sing||($('guide').checked&&!stage.silent))
   ?gameAudio(stage.piece,doc,Number($('speed').value)):null;
 const run=running={sing,check,vocalPCM,start:ctx.currentTime+(sing&&!check?COUNT_IN_SECONDS+COUNT_IN_LEAD_SECONDS:.15),speed:Number($('speed').value),tolerance:Number($('tolerance').value),tracking:$('tracking').value,exact:$('matchMode').value==='exact'?selectedPath:null,finished:false};if(check){for(let i=0;i<3;i++){const at=run.start+i*2,o=ctx.createOscillator(),v=ctx.createGain();o.frequency.value=440+110*i;v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(GUIDE_PEAK,at+.035);v.gain.setValueAtTime(GUIDE_PEAK,at+.55);v.gain.linearRampToValueAtTime(0,at+.63);o.connect(v).connect(accompanimentBus);o.start(at);o.stop(at+.65);nodes.push(o,v)}}else{if(sing)countIn(run);if(!sing||($('guide').checked&&!stage?.silent))scheduleGuide(run);if($('metronome').checked)scheduleBeats(run)}
 if(!check&&$('drone').checked){const o=ctx.createOscillator(),v=ctx.createGain();o.frequency.value=doc.tonicHz;v.gain.value=DRONE_PEAK;o.connect(v).connect(accompanimentBus);o.start(run.start);o.stop(run.start+doc.duration/run.speed);nodes.push(o,v)}
 let buffer=null,lastCountdown=null;status(check?'Audio check — listen for three tones and hum between them. Adjust playback volume.':sing?'':vocalPCM?'Listen to the recording. The gold line estimates the melody.':'Listen to the synthesized reference.');$('detail').textContent=check?'No score or recording':sing?'':vocalPCM?'Recorded performance':'Synthesized reference';function loop(){if(running!==run)return;let t=(ctx.currentTime-run.start)*run.speed;if(sing&&!check){const countdown=countdownLabel(run.start-ctx.currentTime);if(countdown!==lastCountdown){lastCountdown=countdown;status(countdown,Boolean(countdown))}}if(check?ctx.currentTime-run.start>=6:t>=doc.duration){run.finished=true;stop(true);return}if(t>=0&&sing&&analyser&&ctx.currentTime-lastSample>=.025){lastSample=ctx.currentTime;if(!buffer||buffer.length!==analyser.fftSize)buffer=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(buffer);const start=performance.now(),z=practicePitch(buffer,ctx.sampleRate,run.tracking);acceptPitch({...z,computeMs:performance.now()-start},ctx.currentTime-buffer.length/ctx.sampleRate/2,run)}
 draw();raf=requestAnimationFrame(loop)}loop();
 }catch(e){if(ticket===epoch){stop(false);sayError(e)}}}
$('listen').onclick=()=>begin(false);$('sing').onclick=()=>begin(true);$('audioCheck').onclick=()=>begin(true,true);$('stop').onclick=()=>stop(true);
$('exercise').onchange=()=>{try{load(E.exercise($('exercise').value,sa()));status('Original exercise loaded.')}catch(e){sayError(e)}};
$('tonic').onchange=()=>{try{doc.tonicHz=sa();frames=[];resetScore();draw()}catch(e){$('tonic').value=doc.tonicHz;sayError(e)}};
$('path').onchange=()=>{selectedPath=Number($('path').value);clearOrnamentView();draw()};
$('replay').onclick=()=>{if(!frames.length){status('Sing a performance first.');return}if(running||starting||job||replayStart)return;replayStart=performance.now();updateControls(true);function loop(){if(!replayStart)return;draw();if((performance.now()-replayStart)/1000>=doc.duration){replayStart=0;updateControls(false);draw();return}raf=requestAnimationFrame(loop)}loop()};
let reconstructionPreview=null;
function clearReconstruction(){reconstructionPreview=null;$('reviewPitch').disabled=!doc.raw?.length;$('applyPitch').disabled=true;$('pitchReview').textContent=doc.raw?.length?'Original pitch evidence available. Review before applying.':'No raw pitch evidence.'}
function beforeEdit(){undoStack.push(JSON.stringify(doc));if(undoStack.length>10)undoStack.shift();frames=[];resetScore()}
function applyEdit(fn){if(running||starting||job||replayStart)return false;try{beforeEdit();fn();if(doc.pedagogy?.id){doc.pedagogy={...doc.pedagogy,id:null};doc.provenance={...doc.provenance,kind:'local-edited',review:'Edited locally; not a cleared or original catalog target'}}S.document(doc);refresh();draw();return true}catch(e){if(undoStack.length)doc=JSON.parse(undoStack.pop());selectedPath=Math.min(selectedPath,doc.paths.length-1);refresh();draw();sayError(e);return false}}
$('edit').onchange=draw;
canvas.addEventListener('pointerdown',e=>{if(!$('edit').checked||running||starting||job||!view)return;const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,v=view;if(x<v.left||x>v.right||y<v.top||y>v.bottom)return;let t=Math.round((v.start+(x-v.left)/(v.right-v.left)*(v.end-v.start))*1000)/1000,p=Math.round((v.max-(y-v.top)/(v.bottom-v.top)*(v.max-v.min))/5)*5;applyEdit(()=>{let path=currentPath(),i=path.reduce((best,q,j)=>Math.abs(q.t-t)<Math.abs(path[best].t-t)?j:best,0),near=Math.abs(path[i].t-t)<(v.end-v.start)*10/(v.right-v.left);if(e.shiftKey){if(near&&i>0&&i<path.length-1)path.splice(i,1);return}if(near||t<=0||t>=doc.duration)path[i]={...path[i],p};else{path.push({t,p});path.sort((a,b)=>a.t-b.t)}})});
$('addPath').onclick=()=>applyEdit(()=>{if(doc.paths.length>=8)throw Error('Maximum eight paths');doc.paths.push(currentPath().map(q=>({...q})));selectedPath=doc.paths.length-1});
$('undo').onclick=()=>{if(!undoStack.length||running||starting||job||replayStart)return;doc=JSON.parse(undoStack.pop());selectedPath=Math.min(selectedPath,doc.paths.length-1);refresh();draw()};
$('simplify').onclick=()=>applyEdit(()=>doc.paths[selectedPath]=E.simplify(currentPath(),8));
$('reviewPitch').onclick=()=>{if(running||starting||job||replayStart)return;try{reconstructionPreview=R.apply(doc);const p=reconstructionPreview;$('pitchReview').textContent=p.changes.length+' proposed octave corrections · '+p.stats.uncertain+' uncertain voiced frames · '+p.stats.frames+' raw frames. '+p.changes.slice(0,20).map(q=>q.t.toFixed(3)+'s: '+Math.round(q.from)+' → '+Math.round(q.to)+'¢').join('; ')+(p.changes.length>20?' · additional corrections in exported record':'')+'. Original evidence remains unchanged.';$('applyPitch').disabled=!p.changes.length||doc.paths.length>=8;if(doc.paths.length>=8)$('pitchReview').textContent+=' Eight-path limit reached.'}catch(e){sayError(e)}};
$('applyPitch').onclick=()=>{if(!reconstructionPreview?.changes.length||running||starting||job||replayStart)return;const p=reconstructionPreview;if(applyEdit(()=>{if(doc.paths.length>=8)throw Error('Eight-path limit');doc.paths.push(p.path);selectedPath=doc.paths.length-1;doc.reconstruction={method:p.stats.method,changes:p.changes,stats:p.stats,pathIndex:selectedPath};doc.provenance={...doc.provenance,kind:'local-edited',review:'Heuristic octave reconstruction accepted by user'};}))status('Reconstructed alternative added. Raw evidence and original paths preserved. Undo is available.')};
$('rename').onclick=()=>applyEdit(()=>{doc.title=$('name').value.trim()||'Untitled'});
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
let stressReport=null;
$('vocalExport').onclick=()=>{try{if(running||starting||job||replayStart)return;download('svara-vocal-trajectory.json',JSON.stringify(vocalPlan(doc,selectedPath,sa()),null,2),'application/json');status('Vocal trajectory exported. Import into Svara Lab Vocal Scene.')}catch(e){sayError(e)}};
$('stressRun').onclick=()=>{if(job||running||starting||replayStart)return;try{vocalPlan(doc,selectedPath,sa());const id=++jobId;stressReport=null;$('stressExport').disabled=true;$('stressProgress').hidden=false;$('stressProgress').value=0;$('stressCancel').disabled=false;$('stressResult').textContent='Running synthetic train and held-out cases…';const worker=new Worker(new URL('./trajectory/adversarial-worker.mjs',import.meta.url),{type:'module'});job={kind:'stress',worker};updateControls(true);worker.onerror=()=>{if(id===jobId){finishJob();$('stressResult').textContent='Stress test worker failed.'}};worker.onmessage=({data:m})=>{if(id!==jobId)return;if(m.type==='progress')$('stressProgress').value=m.value;else if(m.type==='error'){finishJob();$('stressResult').textContent=m.message}else if(m.type==='done'){stressReport=m.result;finishJob();$('stressExport').disabled=false;$('stressResult').textContent='Training-selected policy: '+stressReport.selection+'\nPolicy | train overall | held-out overall\n'+stressReport.train.map((r,i)=>r.policy+' | '+(r.meanOverall*100).toFixed(1)+'% | '+(stressReport.holdout[i].meanOverall*100).toFixed(1)+'%').join('\n')+'\n'+stressReport.notice;}};worker.postMessage({doc,path:selectedPath,tonic:sa()})}catch(e){if(job?.kind==='stress')finishJob();$('stressResult').textContent=e.message}};
$('stressCancel').onclick=()=>{if(job?.kind==='stress'){finishJob();$('stressResult').textContent='Stress test canceled.'}};
$('stressExport').onclick=()=>{if(stressReport)download('svara-adversarial-report.json',JSON.stringify(stressReport,null,2),'application/json')};
$('export').onclick=()=>download('trajectory.stf.json',JSON.stringify(doc,null,2),'application/json');
$('exportCSV').onclick=()=>download('trajectory.csv','time,hz\n'+(doc.raw||currentPath()).map(q=>q.t+','+(q.p===null?0:E.frequency(q.p,doc.tonicHz))).join('\n'),'text/csv');
let conversionEpoch=0;
$('convertExcerpt').onclick=async()=>{if(running||starting||job||replayStart)return;const ticket=++conversionEpoch,session=epoch;try{const file=$('sourceF0').files[0];if(!file||file.size>10*1024*1024)throw Error('Choose a timestamped F0 file under 10 MB');const start=Number($('sourceStart').value),end=Number($('sourceEnd').value),maxGap=Number($('sourceGap').value),tonic=sa(),txt=await file.text();if(ticket!==conversionEpoch||session!==epoch||running||starting||job||replayStart)return;const d=X.f0(txt,{start,end,sa:tonic,maxGap,title:'Source F0 excerpt'});load(d);status('Private source excerpt imported. Original sample times and source offset retained.')}catch(e){if(ticket===conversionEpoch)sayError(e)}};
$('attachSourceAnnotations').onclick=async()=>{if(running||starting||job||replayStart)return;const ticket=++conversionEpoch,session=epoch,original=doc;try{const meta=doc.sourceExcerpt;if(!meta||Math.abs(meta.end-meta.start-doc.duration)>1e-6)throw Error('Load an aligned source excerpt first');const file=$('sourceAnnotations').files[0];if(!file||file.size>10*1024*1024)throw Error('Choose source annotations under 10 MB');const kind=$('sourceAnnotationKind').value,txt=await file.text();if(ticket!==conversionEpoch||session!==epoch||doc!==original||running||starting||job||replayStart)return;const annotations=X.annotations(txt,kind,meta.start,meta.end);if(applyEdit(()=>{doc.annotations=[...(doc.annotations||[]),...annotations];doc.provenance={...doc.provenance,kind:'private-import',rights:'unreviewed'};S.document(doc)}))status(annotations.length+' source annotations attached in local time.')}catch(e){if(ticket===conversionEpoch)sayError(e)}};
$('import').onclick=async()=>{const f=$('importFile').files[0];if(!f||f.size>10*1024*1024){status('Choose a JSON or CSV file no larger than 10 MB.');return}try{const ticket=epoch,text=await f.text();if(ticket!==epoch||running||starting||job||replayStart)return;let kind=$('importKind').value;if(['rod','sama','phrases'].includes(kind)){if(applyEdit(()=>{doc.annotations=[...(doc.annotations||[]),...D.intervals(text,kind,doc.duration)];doc.provenance={kind:'private-import',rights:'unreviewed',source:kind};A.validateMetadata(doc)}))status('Local annotation intervals attached.');return}let d=kind==='symbolic'?A.symbolic(text,sa(),Number($('bpm').value)):kind==='saraga'?D.saraga(text,sa()):f.name.toLowerCase().endsWith('.json')?S.importDocument(text):A.f0(text,sa());d.provenance={...d.provenance,kind:'private-import',rights:'unreviewed'};load(d);status('Private transcription imported.')}catch(e){sayError(e)}};
function finishJob(){if(job?.kind==='stress'){$('stressProgress').hidden=true;$('stressCancel').disabled=true}if(job?.kind==='benchmark'){$('benchProgress').hidden=true;$('benchCancel').disabled=true}if(job?.worker)job.worker.terminate();job=null;jobId++;$('progress').hidden=true;$('cancel').disabled=true;updateControls(false)}
$('cancel').onclick=()=>{finishJob();status('Transcription canceled.')};
$('transcribe').onclick=async()=>{if(job||running||starting)return;const f=$('audioFile').files[0];if(!f||f.size>50*1024*1024){status('Choose a supported audio/video file up to 50 MB.');return}const id=++jobId;job={};updateControls(true);$('cancel').disabled=false;$('progress').hidden=false;$('progress').value=0;status('Decoding audio locally…');
 try{const tonic=sa();await audio();const decoded=await ctx.decodeAudioData(await f.arrayBuffer());if(id!==jobId)return;if(decoded.duration>300)throw Error('Maximum duration is five minutes');const mono=new Float32Array(decoded.length);for(let c=0;c<decoded.numberOfChannels;c++){const a=decoded.getChannelData(c);for(let i=0;i<mono.length;i++)mono[i]+=a[i]/decoded.numberOfChannels}
 const worker=new Worker(new URL('./trajectory/worker.mjs',location.href),{type:'module'});job.worker=worker;worker.onerror=e=>{if(id===jobId){finishJob();status('Worker error: '+e.message)}};worker.onmessage=e=>{if(id!==jobId)return;const m=e.data;if(m.type==='progress'){$('progress').value=m.value;status('Extracting pitch · '+Math.round(m.value*100)+'%')}else if(m.type==='error'){finishJob();status(m.message)}else if(m.type==='done'){finishJob();try{load(m.doc,true);source=decoded;$('sourcePlay').disabled=false;status('Transcription ready. Review uncertain or unvoiced regions.')}catch(err){sayError(err)}}};worker.postMessage({samples:mono,sampleRate:decoded.sampleRate,tonic,mode:$('tracking').value==='fast'?'fast':'accurate'},[mono.buffer]);
 }catch(e){if(id===jobId){finishJob();sayError(e)}}};
$('sourcePlay').onclick=async()=>{if(!source||running||starting||job||replayStart)return;try{const ticket=epoch;await audio();if(ticket!==epoch||!source||running||starting||job)return;if(sourceNode){sourceNode.stop();sourceNode=null;return}const n=ctx.createBufferSource();n.buffer=source;n.connect(accompanimentBus);sourceNode=n;n.onended=()=>{if(sourceNode===n)sourceNode=null;n.disconnect()};n.start();status('Playing original local audio. Tap Play source again to stop.')}catch(e){sayError(e)}};
const libraryKey='svara.trajectory.library.v1';
let librarySession=[],libraryImportEpoch=0;
function readLibrary(){try{return S.localList(localStorage.getItem(libraryKey))}catch{return []}}
function libraryIdle(){if(job||running||starting||replayStart){status('Finish the current session first.');return false}return true}
function renderLibrary(){
 const host=$('library'),saved=readLibrary(),rows=M.catalog(saved,librarySession),matches=M.search(rows,{query:$('librarySearch').value,source:$('librarySource').value,level:$('libraryLevel').value});
 host.replaceChildren();
 $('librarySummary').textContent=matches.length+' of '+rows.length+' pieces · '+saved.length+'/20 saved · '+librarySession.length+'/10 session imports';
 if(!matches.length){const p=document.createElement('p');p.textContent='No matching pieces. Try another search or source.';host.append(p);return}
 for(const row of matches){
  const card=document.createElement('article');card.className='library-item';
  const detail=document.createElement('p');detail.className='muted';detail.textContent=[row.source==='academy'?'Original study · instructional':row.source==='saved'?'Saved local copy · unverified':'Session import · unverified',row.category,row.profile,row.tala,row.level?'Level '+row.level:null,Number.isFinite(row.duration)?row.duration.toFixed(2)+' s':null].filter(Boolean).join(' · ');
  const controls=document.createElement('div');controls.className='row';
  const open=(play)=>{if(!libraryIdle())return;try{load(M.open(row,row.source==='academy'?sa():undefined));tab('practice');status('Library piece loaded.');if(play)begin(false)}catch(e){sayError(e)}};
  const select=document.createElement('button');select.textContent=row.title;select.title='Load for practice';select.onclick=()=>open(false);
  const listen=document.createElement('button');listen.textContent='Listen';listen.setAttribute('aria-label','Listen to '+row.title);listen.onclick=()=>open(true);
  controls.append(select,listen);
  if(row.source!=='academy'){
   const remove=document.createElement('button');remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+row.title+' from '+row.source+' library');
   remove.onclick=()=>{if(!libraryIdle()||!confirm('Remove this '+(row.source==='saved'?'saved copy':'session import')+'?'))return;try{
    if(row.source==='saved'){const current=readLibrary();if(JSON.stringify(current[row.index])!==JSON.stringify(row.doc))throw Error('Library changed; refresh and try again');current.splice(row.index,1);localStorage.setItem(libraryKey,M.serializeSaved(current))}
    else {librarySession=librarySession.filter(d=>d!==row.doc)}
    renderLibrary();status('Library copy removed; the current workspace is unchanged.');
   }catch(e){renderLibrary();sayError(e)}};controls.append(remove);
  }
  card.append(controls,detail);host.append(card);
 }
}
$('save').onclick=()=>{if(!libraryIdle())return;try{const a=readLibrary();a.unshift(doc);localStorage.setItem(libraryKey,M.serializeSaved(a));renderLibrary();status('Saved locally. No audio stored.')}catch(e){sayError(e)}};
$('clear').onclick=()=>{if(libraryIdle()&&confirm('Delete all saved trajectory copies from this browser?')){try{localStorage.removeItem(libraryKey);renderLibrary();status('Local library cleared.')}catch(e){sayError(e)}}};
$('librarySearch').oninput=renderLibrary;$('librarySource').onchange=renderLibrary;$('libraryLevel').onchange=renderLibrary;
$('libraryImport').onclick=async()=>{
 if(!libraryIdle())return;const ticket=++libraryImportEpoch;
 try{const files=Array.from($('libraryFiles').files);if(!files.length||files.length>M.MAX_SESSION||files.reduce((sum,f)=>sum+f.size,0)>M.MAX_SESSION_BYTES)throw Error('Choose 1–10 STF files, at most 5 MB total');
  const texts=await Promise.all(files.map(f=>f.text()));if(ticket!==libraryImportEpoch)return;const batch=M.importBatch(texts);if(!libraryIdle())return;librarySession=batch;renderLibrary();$('libraryFiles').value='';status(batch.length+' private pieces imported for this session only.');
 }catch(e){if(ticket===libraryImportEpoch)sayError(e)}
};
$('libraryClearSession').onclick=()=>{if(!libraryIdle())return;libraryImportEpoch++;librarySession=[];$('libraryFiles').value='';renderLibrary();status('Session imports cleared; saved copies and current workspace are unchanged.')};
window.addEventListener('storage',e=>{if(e.key===libraryKey||e.key===null)renderLibrary()});
$('tala').replaceChildren(...Object.keys(A.tala).map(k=>new Option(k,k)));$('tala').value='Teental';$('profile').replaceChildren(...Object.keys(A.profiles).map(k=>new Option(k,k)));
$('adaptive').onclick=()=>{try{let k=A.adaptive(lastResult);$('exercise').value=k;load(E.exercise(k,sa()));status('Suggested exercise for your weakest graded skill.')}catch(e){sayError(e)}};
$('rebase').onclick=()=>{let hz=Number($('tonicCandidate').value);if(applyEdit(()=>{doc=A.rebase(doc,hz)}))status('Tonic updated without transposing source frequencies.')};
$('exportNotation').onclick=()=>download('sargam-events.csv','start,end,svara,cents\n'+A.events(currentPath(),doc.duration).map(q=>[q.start,q.end,q.label,q.pitch].join(',')).join('\n'),'text/csv');
let ornamentView=null;
function clearOrnamentView(){clearGrammarResult();ornamentView=null;$('ornamentSummary').textContent='Analyze a selected path to view its geometry.';$('ornamentOverlay').checked=false;$('comparePerformance').textContent='';$('ornamentRows').replaceChildren()}
function showOrnaments(analysis){ornamentView={path:selectedPath,analysis};$('ornamentOverlay').checked=true;$('ornamentSummary').textContent=analysis.voicedRuns+' voiced runs · '+analysis.segments.length+' analysis segments · '+analysis.notice;const root=$('ornamentRows');root.replaceChildren();for(const q of analysis.segments.slice(0,100)){let row=document.createElement('li');row.textContent=q.start.toFixed(2)+'–'+q.end.toFixed(2)+'s · '+q.kind+' · '+Math.round(q.rangeCents)+'¢ range · '+Math.round(q.medianAbsVelocity)+'¢/s · '+q.turns+' turns'+(q.rateHz===null?'':' · '+q.rateHz.toFixed(1)+' Hz · '+Math.round(q.amplitudeCents)+'¢ amplitude');root.append(row)}if(analysis.segments.length>100){let row=document.createElement('li');row.textContent='Remaining segments are available in the analysis export.';root.append(row)}draw()}
$('ornamentOverlay').onchange=draw;
$('performanceGeometry').onclick=()=>{try{if(running||starting||job||replayStart)throw Error('Finish the performance first');if(!frames.length)throw Error('Sing a performance before comparing');const a=frames.filter(q=>Number.isFinite(q.t)&&q.t>=0&&q.t<=doc.duration);if(!a.length)throw Error('No timestamped voice frames');const pts=[];if(a[0].t>0)pts.push({t:0,p:null});for(const q of a){if(pts.length&&q.t-pts.at(-1).t>.06)pts.push({t:pts.at(-1).t+.025,p:null});if(!pts.length||q.t>pts.at(-1).t)pts.push({t:q.t,p:q.p});}if(pts.at(-1).t<doc.duration)pts.push({t:doc.duration,p:null});const result=O.agreement(currentPath(),pts,doc.duration);$('comparePerformance').textContent=JSON.stringify(result,null,2)}catch(e){$('comparePerformance').textContent=e.message}};
let grammarModels=null,grammarSource=null,grammarResult=null,grammarEpoch=0;
function clearGrammarResult(){grammarResult=null;$('grammarResult').textContent='Analyze a phrase against a loaded example model.';$('grammarExport').disabled=true}
function setGrammar(examples,source){const model=G.train(examples);grammarModels=model;grammarSource=source;clearGrammarResult();$('grammarStatus').textContent=source+' · '+model.length+' labels · '+model.reduce((n,m)=>n+m.examples,0)+' examples · '+model.reduce((n,m)=>n+m.transitions,0)+' training transitions. Model stays in memory.'}
$('grammarDemo').onclick=()=>{grammarEpoch++;try{setGrammar(G.demo(),'Artificial demonstration, not real ragas')}catch(e){$('grammarStatus').textContent=e.message}};
$('grammarTrain').onclick=async()=>{const ticket=++grammarEpoch;try{const json=await readJSON('grammarFile');if(ticket!==grammarEpoch)return;if(!Array.isArray(json)||json.length<2||json.length>40)throw Error('Expected 2–40 labeled STF examples');const examples=json.map(e=>({label:e.label,doc:S.importDocument(JSON.stringify(e.doc))}));setGrammar(examples,'Private user-supplied examples')}catch(e){if(ticket===grammarEpoch)$('grammarStatus').textContent='Model not replaced: '+e.message}};
$('grammarClear').onclick=()=>{grammarEpoch++;grammarModels=null;grammarSource=null;clearGrammarResult();$('grammarFile').value='';$('grammarStatus').textContent='No model loaded.'};
$('grammarAnalyze').onclick=()=>{try{if(running||starting||job||replayStart)throw Error('Finish the current session first');if(!grammarModels)throw Error('Load examples or the artificial demo first');const result=G.rank(grammarModels,currentPath(),doc.duration);grammarResult={version:'phrase-grammar-1',source:grammarSource,target:doc.title,pathIndex:selectedPath,...result};$('grammarResult').textContent=(result.decision?'Best example fit: '+result.decision:'No confident relative match')+'\n'+result.reason+'\n'+result.notes+' note events · '+result.transitions+' transitions\n'+result.ranking.map(m=>m.label+' | mean log likelihood '+m.meanLogLikelihood.toFixed(3)+' | unseen '+Math.round(m.unseenTransitionFraction*100)+'% | matched motifs '+m.matchedMotifs.map(q=>q.pitchClasses.map(p=>E.svara(p*100)).join('–')+' ×'+q.count).join(', ')).join('\n')+'\n'+result.notice;$('grammarExport').disabled=false}catch(e){clearGrammarResult();$('grammarResult').textContent=e.message}};
$('grammarExport').onclick=()=>{if(grammarResult)download('phrase-analysis.json',JSON.stringify(grammarResult,null,2),'application/json')};
function inspect(){const geometry=O.analyze(currentPath(),doc.duration);showOrnaments(geometry);lastAnalysis={scale:A.grammar(currentPath(),doc.duration,$('profile').value),ornaments:geometry.segments,ornamentGeometry:geometry,annotations:doc.annotations||[],tonicCandidates:A.tonicCandidates(doc.raw||[],doc.tonicHz)};const {scale,ornaments,annotations,tonicCandidates}=lastAnalysis;$('analysisOut').textContent='Scale coverage: '+(scale.coverage??0).toFixed(1)+'% · '+scale.warning+'\nPitch events: '+scale.notes.length+' · Imported annotations: '+annotations.length+'\n'+ornaments.slice(0,40).map(q=>q.start.toFixed(2)+'s '+q.kind+' | '+Math.round(q.rangeCents)+'¢ | '+q.turns+' turns').join('\n')+(ornaments.length>40?'\nMore segments in export.':'')+'\nTransition counts: '+JSON.stringify(scale.transitions)+'\nTonic candidates: '+tonicCandidates.map(q=>q.hz.toFixed(2)+' Hz').join(', ');return lastAnalysis}
$('inspect').onclick=()=>{try{inspect()}catch(e){sayError(e)}};$('exportAnalysis').onclick=()=>{try{download('trajectory-analysis.json',JSON.stringify(inspect(),null,2),'application/json')}catch(e){sayError(e)}};
let audioBenchmarkReport=null;
const checkedNumber=id=>{const v=$(id).value;if(!v.trim()||!Number.isFinite(Number(v)))throw Error('Complete all benchmark time fields');return Number(v)};
function clearAudioBenchmark(){audioBenchmarkReport=null;$('benchExport').disabled=true;$('benchResult').textContent='No paired audio benchmark run.'}
function showAudioBenchmark(report){
 audioBenchmarkReport=report;const pct=x=>x===null?'n/a':(100*x).toFixed(1)+'%',num=x=>x===null?'n/a':x.toFixed(2);
 $('benchResult').textContent='Paired audio benchmark · '+report.settings.duration.toFixed(3)+' s · '+report.reference.evaluableSamples+' evaluable reference samples · '+report.reference.excludedUnknown+' unknown samples excluded\n'+report.results.map(({algorithm,metrics:m,analysisMs})=>algorithm+' | coverage '+pct(m.alignmentCoverage)+' ('+m.matched+'/'+m.referenceSamples+') | pitch ±25¢ '+pct(m.rawPitchAccuracy25Matched)+' | pitch ±50¢ '+pct(m.rawPitchAccuracy50Matched)+' | chroma ±50¢ '+pct(m.rawChromaAccuracy50Matched)+' | voicing F1 '+pct(m.voicing.f1)+' | median error '+num(m.medianAbsoluteCents)+'¢ | analysis '+Math.round(analysisMs)+' ms').join('\n')+'\n'+report.notice;
 $('benchExport').disabled=false;
}
async function sha256(bytes){if(!globalThis.crypto?.subtle)throw Error('Benchmark fingerprints require HTTPS or localhost');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
async function runAudioBenchmark(stress=false){
 if(!libraryIdle())return;clearAudioBenchmark();
 let id;
 try{
  const af=$('benchAudio').files[0],rf=$('benchReference').files[0];
  if(!$('benchConsent').checked)throw Error('Confirm authorization to process both files privately');
  if(!af||!rf||af.size>50*1024*1024||rf.size>10*1024*1024)throw Error('Choose audio up to 50 MB and reference up to 10 MB');
  const audioStart=checkedNumber('benchAudioStart'),referenceStart=checkedNumber('benchRefStart'),duration=checkedNumber('benchDuration'),tonic=sa(),kind=$('benchKind').value,nulls=$('benchNulls').value;
  if(audioStart<0||referenceStart<0||duration<.1||duration>B.MAX_SECONDS||audioStart+duration>300)throw Error('Choose valid starts and a 0.1–60 second audio excerpt within five minutes');
  stop(false);id=++jobId;job={kind:'benchmark'};updateControls(true);$('benchCancel').disabled=false;$('benchProgress').hidden=false;$('benchProgress').value=0;$('benchResult').textContent='Reading and fingerprinting private inputs…';
  const [ab,rb]=await Promise.all([af.arrayBuffer(),rf.arrayBuffer()]);
  if(id!==jobId)return;const [audioSha256,referenceSha256]=await Promise.all([sha256(ab),sha256(rb)]);
  if(id!==jobId)return;const refText=new TextDecoder('utf-8',{fatal:true}).decode(rb);
  $('benchResult').textContent='Decoding local audio…';
  const decoder=new OfflineAudioContext(1,1,B.RATE);
  const decoded=await decoder.decodeAudioData(ab);
  if(id!==jobId)return;
  if(decoded.duration>300||decoded.numberOfChannels>8||decoded.sampleRate!==B.RATE)throw Error('Decoded audio exceeds five minutes, eight channels, or expected sample rate');
  const i0=Math.round(audioStart*B.RATE),n=Math.round(duration*B.RATE);
  if(i0+n>decoded.length)throw Error('Audio excerpt exceeds file duration; shorten the selected interval');
  const mono=new Float32Array(n);
  for(let c=0;c<decoded.numberOfChannels;c++){const channel=decoded.getChannelData(c);for(let i=0;i<n;i++)mono[i]+=channel[i0+i]/decoded.numberOfChannels}
  const settings={audioStart:i0/B.RATE,referenceStart,duration:n/B.RATE,sa:tonic,kind,nulls};
  const worker=new Worker(new URL('./trajectory/benchmark-worker.mjs',import.meta.url),{type:'module'});job.worker=worker;
  worker.onerror=()=>{if(id===jobId){finishJob();$('benchResult').textContent='Benchmark worker failed.'}};
  worker.onmessage=e=>{if(id!==jobId)return;const m=e.data;if(m.type==='stress-progress'){$('benchProgress').value=m.value;$('benchResult').textContent='Stress testing imported PCM · '+Math.round(m.value*100)+'%'}else if(m.type==='stress-done'){finishJob();audioBenchmarkReport={...m.report,inputs:{audioSha256,referenceSha256},settings};$('benchResult').textContent='Training-selected policy: '+m.report.selection+'\n'+m.report.train.map((r,i)=>r.policy+' | train '+(r.meanOverall*100).toFixed(1)+'% | holdout '+(m.report.holdout[i].meanOverall*100).toFixed(1)+'%').join('\n')+'\n'+m.report.notice;$('benchExport').disabled=false}else if(m.type==='progress'){$('benchProgress').value=((m.mode==='fast'?0:1)+m.value)/2;$('benchResult').textContent='Analyzing '+m.mode+' · '+Math.round(m.value*100)+'%'}else if(m.type==='error'){finishJob();$('benchResult').textContent='Benchmark rejected: '+m.message}else if(m.type==='done'){finishJob();showAudioBenchmark({...m.report,inputs:{audioSha256,referenceSha256},decode:{channels:decoded.numberOfChannels,requestedAudioStart:audioStart,requestedDuration:duration,mix:'channel mean'}})}};
  $('benchResult').textContent='Running both detectors…';
  worker.postMessage({samples:mono,sampleRate:B.RATE,refText,settings,stress},[mono.buffer]);
 }catch(e){if(id===undefined||id===jobId){if(id!==undefined)finishJob();$('benchResult').textContent='Benchmark rejected: '+(e?.message||String(e))}}
}
$('benchRun').onclick=()=>runAudioBenchmark(false);$('benchStress').onclick=()=>runAudioBenchmark(true);
$('benchCancel').onclick=()=>{if(job?.kind==='benchmark'){finishJob();clearAudioBenchmark();$('benchResult').textContent='Benchmark canceled.'}};
$('benchClear').onclick=()=>{if(job?.kind==='benchmark')finishJob();clearAudioBenchmark();$('benchAudio').value='';$('benchReference').value='';$('benchConsent').checked=false};
$('benchExport').onclick=()=>{if(audioBenchmarkReport)download('svara-audio-benchmark.json',JSON.stringify(audioBenchmarkReport,null,2),'application/json')};
let corpusReport=null,corpusEpoch=0;
function corpusTemplate(){
 const examples=[['rise-train','rise','train',"S R G P D S'",90],['fall-train','fall','train',"S' D P G R S",90],['rise-test','rise','test',"S R G P D S'",110],['fall-test','fall','test',"S' D P G R S",110]];
 return {format:'SvaraCorpus',version:'0.1',kind:'synthetic',records:examples.map(([id,label,split,notes,bpm],i)=>{const d=A.symbolic(notes,220,bpm);return {id,artist:'synthetic-artist-'+i,composition:'synthetic-composition-'+i,recording:'synthetic-recording-'+i,label,split,doc:d,...(split==='test'?{estimates:[{method:'identity-fixture',doc:d},{method:'octave-error-fixture',doc:{...d,paths:d.paths.map(p=>p.map(q=>({...q,p:q.p===null?null:q.p+1200})))}}]}:{})}})};
}
function clearCorpus(){corpusEpoch++;corpusReport=null;$('corpusResult').textContent='No corpus evaluated.';$('corpusExport').disabled=true}
function runCorpus(bundle,ticket){if(ticket!==corpusEpoch)return;const prepared=C.prepare(bundle),result=C.evaluate(prepared);corpusReport=result;const pct=x=>x===null?'not applicable':(100*x).toFixed(1)+'%';$('corpusResult').textContent='Declared corpus: '+result.kind+' (unverified)\nTrain '+result.split.train+' · Held-out '+result.split.test+' · '+result.split.points+' combined points\nGrammar accuracy: '+pct(result.grammar.accuracy)+' · non-abstained coverage: '+pct(result.grammar.coverage)+'\n'+result.pitch.map(m=>m.method+' | pitch '+pct(m.microPitchAccuracy25)+' | chroma '+pct(m.microChromaAccuracy25)+' | voicing F1 '+pct(m.microVoicingF1)).join('\n')+'\n'+result.notice;$('corpusExport').disabled=false}
$('corpusTemplate').onclick=()=>download('svara-corpus-synthetic-example.json',JSON.stringify(corpusTemplate(),null,2),'application/json');
$('corpusDemo').onclick=()=>{clearCorpus();try{runCorpus(corpusTemplate(),corpusEpoch)}catch(e){$('corpusResult').textContent=e.message}};
$('corpusEvaluate').onclick=async()=>{clearCorpus();const ticket=corpusEpoch;try{const json=await readJSON('corpusFile');runCorpus(json,ticket)}catch(e){if(ticket===corpusEpoch)$('corpusResult').textContent='Corpus rejected: '+e.message}};
$('corpusClear').onclick=()=>{clearCorpus();$('corpusFile').value=''};
$('corpusExport').onclick=()=>{if(corpusReport)download('svara-corpus-report.json',JSON.stringify(corpusReport,null,2),'application/json')};
async function readJSON(id){const f=$(id).files[0];if(!f||f.size>10*1024*1024)throw Error('Choose JSON under 10 MB');return S.parse(await f.text())}
$('compare').onclick=async()=>{try{let ref=A.validateMetadata(await readJSON('reference')),rebased=A.rebase(ref,doc.tonicHz);if(Math.abs(rebased.duration-doc.duration)>.025)throw Error('Align duration before comparing');let result=A.evaluate(rebased.raw||rebased.paths[0],currentPath());$('benchmarkOut').textContent=JSON.stringify(result)+' · Reference quality is user-supplied; no expert verification.'}catch(e){$('benchmarkOut').textContent=e.message}};
$('checkRights').onclick=async()=>{try{$('rightsOut').textContent=JSON.stringify(S.rightsReview(await readJSON('manifest')),null,2)}catch(e){$('rightsOut').textContent=e.message}};
navigator.mediaDevices?.addEventListener?.('devicechange',()=>{if(echoMode==='calibrated'&&stream&&(starting||running)){stop(false);status('Audio device changed; restart to recalibrate.')}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||starting)){stop(false);status('Practice stopped because the page was hidden.')}});
window.addEventListener('pagehide',()=>{stop(false);if(job)finishJob();ctx?.close().catch(()=>{})});
const progressKey='svara.academy.progress.v1';
function progress(){try{const d=S.parse(localStorage.getItem(progressKey)||'{}');if(!d||Array.isArray(d)||typeof d!=='object')return {};return Object.fromEntries(L.catalog.filter(c=>Number.isFinite(d[c.id])&&d[c.id]>=0&&d[c.id]<=100).map(c=>[c.id,d[c.id]]))}catch{return {}}}
function recordProgress(d,result){const id=d.pedagogy?.id;if(!id||d.provenance?.kind!=='original-synthetic'||!L.catalog.some(c=>c.id===id)||!Number.isFinite(result.total))return;try{const p=progress();p[id]=Math.max(p[id]||0,result.total);localStorage.setItem(progressKey,JSON.stringify(p));if(!$('academyPanel').hidden)renderAcademy()}catch{}}
function chooseStudy(id){if(running||starting||job||replayStart){status('Finish the current session first.');return}try{load(L.make(id,sa()));status('Original instructional study loaded.');tab('practice')}catch(e){sayError(e)}}
function renderAcademy(){const list=$('academyList'),p=progress(),matches=L.search($('academySearch').value,Number($('academyLevel').value));list.replaceChildren();$('academyProgress').textContent=Object.values(p).filter(v=>v>=80).length+' / '+L.catalog.length+' studies at 80% or higher · private practice only';for(const c of matches){const button=document.createElement('button');button.textContent=c.title+' · Level '+c.level+(p[c.id]!==undefined?' · best '+Math.round(p[c.id])+'%':'');button.onclick=()=>chooseStudy(c.id);list.append(button)}}
for(const level of [...new Set(L.catalog.map(c=>c.level))])$('academyLevel').add(new Option('Level '+level+' · '+L.catalog.find(c=>c.level===level).category,String(level)));
$('academyClear').onclick=()=>{if(confirm('Delete all private Academy progress from this browser?')){localStorage.removeItem(progressKey);renderAcademy();status('Academy progress cleared.')}};
$('academySearch').oninput=renderAcademy;$('academyLevel').onchange=renderAcademy;$('academyNext').onclick=()=>{const p=progress(),next=L.catalog.find(c=>(p[c.id]||0)<80)||L.catalog[0];chooseStudy(next.id)};
$('excerptApply').onclick=()=>{if(running||starting||job||replayStart)return;try{const d=L.slice(doc,Number($('excerptStart').value),Number($('excerptEnd').value));excerptParent=excerptParent||doc;load(d,false,true);status('Excerpt ready for practice.')}catch(e){sayError(e)}};
$('excerptRestore').onclick=()=>{if(!excerptParent||running||starting||job||replayStart)return;try{load(excerptParent);status('Full piece restored.')}catch(e){sayError(e)}};
refresh();draw();resetScore();

// Recital borrows Studio's live engine. Park the working document and trace
// while in recital so unsaved edits, excerpts and analysis survive a round trip.
stage=initStage({
 sa,draw,tab,start:begin,stop:()=>stop(true),
 idle:()=>!(running||starting||job||replayStart||sourceNode),
 swap:()=>{epoch++;return {doc,frames,lastResult,selectedPath,tonic:$('tonic').value,speed:$('speed').value,
   guide:$('guide').disabled,level:$('guideVolume').disabled,
   readings:['pitch','rhythm','intonation','pronunciation','total','status','detail'].map(k=>[k,$(k).textContent])}},
 set(d){doc=d;frames=[];selectedPath=0;lastResult=null},
 restore(saved){
   ({doc,frames,lastResult,selectedPath}=saved);
   $('tonic').value=saved.tonic;$('speed').value=saved.speed;
   $('guide').disabled=saved.guide;$('guideVolume').disabled=saved.level;
   for(const [k,v] of saved.readings)$(k).textContent=v;
 }
});
stage.open();
if(stage.piece?.take){
  window.frameElement.addEventListener('stopgame',()=>stop(false));
  window.frameElement.dispatchEvent(new Event('gameready'));
}
