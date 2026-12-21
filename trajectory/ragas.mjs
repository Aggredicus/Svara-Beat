// Short practice contours. The first ten opening lines follow the supplied
// ten-thaat mnemonic. Timing, holds and additional drills are teaching choices.
// S r R g G m M P d D n N: uppercase R/G/D/N natural, M raised, comma low.
const spelling = {S:'Sa', r:'Re♭', R:'Re', g:'Ga♭', G:'Ga', m:'Ma', M:'Ma♯',
  P:'Pa', d:'Dha♭', D:'Dha', n:'Ni♭', N:'Ni'};

// Name, parent scale, opening, upward study, return study, search aliases.
// These are practice phrases, not exhaustive aroha/avaroha rules.
const lines = [
  ['Yaman', 'Kalyan', "N, R G M D N S'", "N, R G M P D N S'", "S' N D P M G R S", 'Iman'],
  ['Bilawal', 'Bilawal', "G R G P D N S'", "S R G m P D N S'", "S' N D P m G R S", 'Bilaval'],
  ['Khamaj', 'Khamaj', 'n D m P D m G', "S G m P D N S'", "S' n D P m G R S", 'Khamaj'],
  ['Bhairav', 'Bhairav', 'S d P d m P', "S r G m P d N S'", "S' N d P m G r S", 'Bhairava'],
  ['Purvi', 'Purvi', 'G M P G m G', "S r G M P d N S'", "S' N d P M G r S", 'Poorvi Purabi'],
  ['Marwa', 'Marwa', 'S D M D M G r', "N, r G M D N S'", "S' N D M G r S", 'Marva'],
  ['Kaafi', 'Kafi', 'S S R R g g m m', "S R g m P D n S'", "S' n D P m g R S", 'Kafi'],
  ['Asavari', 'Asavari', 'R m P n d P', "S R m P d S'", "S' n d P m g R S", 'Aasavari Asawari'],
  ['Bhairavi', 'Bhairavi', 'm g S r S', "S r g m P d n S'", "S' n d P m g r S", 'Bhairvi'],
  ['Todi', 'Todi', 'd, N, S r g', "S r g M d N S'", "S' N d P M g r S", 'Miyan ki Todi'],
  ['Bhupali', 'Kalyan', 'G R S D, S R G', "S R G P D S'", "S' D P G R S", 'Bhoopali Bhopali Bhup'],
  ['Durga', 'Bilawal', 'S R m P D m R S', "S R m P D S'", "S' D P m R S", 'Durgaa'],
  ['Malkauns', 'Bhairavi', 'n, S g m d m g S', "S g m d n S'", "S' n d m g S", 'Malkosh Malkaush'],
  ['Bhimpalasi', 'Kafi', 'n, S g m P m g m', "n, S g m P n S'", "S' n D P m g R S", 'Bheempalasi Bhimpalashi'],
];

function study(name, line) {
  const count = line.split(' ').length;
  if (count < 1 || count > 8) throw Error('Study exceeds eight pulses');
  return {name, notes: line + ' .'.repeat(8 - count)};
}

export const ragas = lines.map(([title, thaat, opening, rise, back, aliases]) => ({
  id: 'raag-' + title.toLowerCase(), title, raga: title, thaat, aliases,
  type: 'Rāga', tradition: 'Hindustani', composer: 'Svara Beat practice study',
  spelling, bpm: 84, tala: '8 pulses', beats: 8, groups: [4,4],
  phrases: [study('Opening', opening), study('Rise', rise), study('Return', back)],
}));
