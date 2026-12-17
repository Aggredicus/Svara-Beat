import E from './engine.mjs';
const MAX_SECONDS=60;
// Portable Svara Lab vocal control score; no lyrics or source audio copied.
// Selected path and tonic remain exactly as authored, including nulls.
export function vocalPlan(doc,pathIndex=0,tonic=doc.tonicHz){
 E.validate(doc);
 if(!Number.isInteger(pathIndex)||!doc.paths[pathIndex]||!Number.isFinite(tonic)||tonic<55||tonic>880)throw Error('Select a valid vocal path and tonic');
 if(doc.duration>MAX_SECONDS)throw Error('Use Practice a passage to export a vocal trajectory up to 60 seconds.');
 const path=doc.paths[pathIndex].map(({t,p})=>({t,p}));
 if(path.some(q=>q.p!==null&&(E.frequency(q.p,tonic)<65||E.frequency(q.p,tonic)>1100)))throw Error('Vocal synthesis supports 65–1100 Hz. Adjust Sa or select a passage within range.');
 return {format:'SvaraVocalTrajectory',version:1,tonicHz:tonic,duration:doc.duration,title:doc.title,path};
}
