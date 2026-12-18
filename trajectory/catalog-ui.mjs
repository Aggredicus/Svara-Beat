import {pieces} from './recital.mjs';

const byId = id => document.getElementById(id);
const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const records = pieces.map(piece => fold([piece.title,piece.composer,piece.raga,piece.tala,piece.type||'Gītam'].join(' ')));
const filter = byId('filter'), shelf=byId('setlist');
function search(){
  const query=fold(filter.value).split(/\s+/);
  let count=0;
  Array.from(shelf.children).forEach((button,i)=>{
    button.hidden=!query.every(q=>records[i].includes(q));
    if(!button.hidden)count++;
  });
  byId('noMatches').hidden=count!==0;
}
filter.addEventListener('input',search);
const name=byId('song');
function resizeTitle(){
  name.classList.toggle('long-title',name.textContent.length>16);
}
new MutationObserver(resizeTitle).observe(name,{childList:true});
resizeTitle();
search();
