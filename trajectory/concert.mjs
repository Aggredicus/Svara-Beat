// Svara Beat singing arrangements. See CONCERT.md for sources and editorial choices.
// Each argument after the phrase name is one complete cycle. A dot extends a note.
function phrase(name, ...cycles) {
  return {name, notes: cycles.join(' ')};
}

const triputa = {tala: 'Tisra Triputa', beats: 7};
const opening = ['G G P . P .', "D P S' . S' ."];
const veena = {
  id: 'vara-veena', title: 'Vara Veena', composer: 'Traditional',
  raga: 'Mohanam', tala: 'Rupaka', beats: 6, bpm: 132,
  phrases: [
    phrase('Vara veena', ...opening),
    phrase('Vanaruha', "R' S' D D P .", 'D P G G R .'),
    phrase('Suruchira', "G P D S' D .", 'D P G G R .'),
    phrase('Suranuta', 'G G D P G .', 'P G G R S .'),
    phrase('Nirupama', 'G G G G R G', 'P G P . P .'),
    phrase('Nirata', 'G G D P D .', "D P S' . S' ."),
    phrase('Varadapriya', "D G' R' R' S' S'", "D S' D D D P"),
    phrase('Vanchita', "G P D S' D P", 'D P G G R S'),
    phrase('Sarasijasana', 'S R G . G .', 'G R P G R .'),
    phrase('Jaya', 'S R S G R S'),
    phrase('Vara veena · return', ...opening)
  ]
};

// The two halves share a descent and the same low-register refrain.
const descent = 'N D P D P M P';
const answer = ['G M P P D D N', 'D P M P G R S'];
const refrain = ['D, D, D, G G G .', 'M P . M G R S'];
const resolution = 'R . . S . . .';
const kamala = {
  id: 'kamalajadala', title: 'Kamalajadala', composer: 'Traditional',
  raga: 'Kalyani', ...triputa, bpm: 126,
  phrases: [
    phrase('Kamalajadala', "S' S' S' N D N S'", descent),
    phrase('Kari varada', ...answer),
    phrase('Karuna', ...refrain),
    phrase('Kantha', resolution),
    phrase('Keshi', 'G M P M P D P', descent),
    phrase('Varada', ...answer),
    phrase('Karuna · return', ...refrain),
    phrase('Kantha · close', resolution)
  ]
};

function saveriVerse() {
  return [
    phrase('Sakala', "D D S' D . D P", 'P m R D D D P'),
    phrase('Tala', 'P . P D . D P', 'P . P m P D P'),
    phrase('Re re', 'P m R S R S R', 'P m P S R S R'),
    phrase('Setu vaha', 'P P D P P m R', 'R S R m . m .'),
    phrase('Parigatam', "D P D S' . S' .")
  ];
}

const aanale = {
  id: 'aanale-kara', title: 'Aanale Kara', composer: 'Purandara Dasa',
  raga: 'Shuddha Saveri', ...triputa, bpm: 140,
  phrases: [
    phrase('Aanale kara', "R' m' R' R' S' D S'", "S' . S' D P m P"),
    ...saveriVerse(),
    phrase('Jata juta', "R' R' S' D P m P"),
    ...saveriVerse()
  ]
};

export default [veena, kamala, aanale];
