// Publisher references only. Never copy remote media into the distribution.
export const keys = [
  ['F', 'F-4', 174.61], ['F♯', 'Fsharp-4.5', 185],
  ['G', 'G-5', 196], ['G♯', 'Gsharp-5.5', 207.65],
  ['A', 'A-6', 220], ['A♯', 'Asharp-6.5', 233.08]
];
const geetams = [
  ['sri-gananatha', 'Sri Gananatha · Lambodara', 'Malahari', 'Lambodhara'],
  ['kunda-goura', 'Kunda Goura', 'Malahari', 'KundaGoura'],
  ['kereya-neeranu', 'Kereya Neeranu', 'Malahari', 'KereyaNeeranu'],
  ['padumanabha', 'Padumanabha', 'Malahari', 'Padumanabha'],
  ['vara-veena', 'Vara Veena', 'Mohanam', 'VaraVeena'],
  ['kamalajadala', 'Kamalajadala', 'Kalyani', 'Kamalajadala'],
  ['aanale-kara', 'Aanale Kara', 'Shuddha Saveri', 'AanaLekara']
].map(([id, title, raga, file]) => ({
  id, title, raga, group: 'Gītam', credit: 'Deepa Krishnamurthy · Shivkumar archive',
  page: 'https://www.shivkumar.org/music/varnams/index.html',
  takes: keys.map(([key, suffix, hz]) => ({
    key, hz, url: 'https://www.shivkumar.org/music/basics/deepa/' + file + '-' + suffix + '.mp3'
  }))
}));

const bandishes = [
  ['Yaman', 'Piya ki najariya jaadu bhari', 'B', '8-AFF0t9yL0'],
  ['Bhupali', 'Naman kar chatur shri guru charana', 'A', 'tjPSSkPXRgk'],
  ['Durga', 'Gaavat durga ragini', 'A', 'JHJXLCFZzqE'],
  ['Kafi', 'Aaj khelo shaam sang hori', 'A♭', '0cVeMABxLR8'],
  ['Bhairav', 'Jaago mohan pyaare', 'A', 'vW3kpxeRVJ0'],
  ['Bhairavi', 'Bhairavi kahi manmani', 'B', 'srvYPIvN1-o'],
  ['Bilawal', 'Ladli suhagan gori dulhan', 'B♭', '8qJZ0Hd93LI'],
  ['Malkauns', 'Mukha mor mor muskaat jaat', 'A♭', 'lrHYRLlCuzU'],
  ['Bhimpalasi', 'Bhimpalasi ragini', 'A', 'PbxDhiAEPVk']
].map(([raga, title, key, video]) => ({
  id: 'raag-' + raga.toLowerCase().replace('kafi','kaafi'), title, raga, key,
  group: 'Bandish', credit: 'Raag Hindustani by Sadhana',
  page: 'https://raag-hindustani.com/' + raga + '.html',
  embed: 'https://www.youtube-nocookie.com/embed/' + video + '?rel=0'
}));

const lessons = [
  ['Durga', '2/29', '13:24'], ['Bhimpalasi', 'd/d0', '15:10'],
  ['Poorwi', 'b/bc', '8:45'], ['Khamaj', '3/30', '7:51'], ['Malkauns', '5/51', '9:16']
].map(([name, path, length]) => {
  const file = 'Rag_' + name + '_-_NCERT.ogg';
  return {
    id: 'ncert-' + name.toLowerCase(), title: 'Rag ' + name, length,
    raga: name === 'Poorwi' ? 'Purvi' : name, group: 'Lesson', credit: 'NCERT OFFICIAL',
    page: 'https://commons.wikimedia.org/wiki/File:' + file,
    license: 'https://creativecommons.org/licenses/by/3.0/',
    url: 'https://upload.wikimedia.org/wikipedia/commons/' + path + '/' + file
  };
});

export const catalog = [...geetams, ...bandishes, ...lessons];
export function forStudy(id) {
  return catalog.find(item => item.id === id || item.id ===
    ({'raag-khamaj':'ncert-khamaj','raag-purvi':'ncert-poorwi'})[id]);
}
export function filterCatalog(term, group) {
  const clean = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[- ]/g,'');
  return catalog.filter(item => (!group || item.group === group) &&
    clean([item.title,item.raga,item.id,item.credit,item.group].join(' ')).includes(clean(term)));
}
