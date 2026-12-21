// This module is shared by the two performance shelves.
const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
export function initCatalog(){
  const filter=document.getElementById('filter'), shelf=document.getElementById('setlist');
  let records=[];
  function search(){
    const query=fold(filter.value).split(/\s+/);
    let count=0;
    Array.from(shelf.children).forEach((button,i)=>{
      button.hidden=!query.every(q=>records[i].includes(q));
      if(!button.hidden)count++;
    });
    document.getElementById('noMatches').hidden=count!==0;
  }
  filter.addEventListener('input',search);
  const name=document.getElementById('song');
  function resizeTitle(){
    name.classList.toggle('long-title',name.textContent.length>16);
  }
  new MutationObserver(resizeTitle).observe(name,{childList:true});
  resizeTitle();
  return pieces=>{
    records=pieces.map(p=>fold([p.title,p.composer,p.raga,p.tala,p.type||'Gītam',p.aliases,p.thaat].join(' ')));
    filter.value='';
    filter.placeholder=pieces[0].thaat?'Find a rāga or thaat':'Find a piece, raga or tala';
    shelf.scrollTop=0;
    search();
  };
}
