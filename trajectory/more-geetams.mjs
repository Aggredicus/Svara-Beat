// Historical melody outlines, independently arranged for one voice.
// See MORE-GEETAMS.md for source comparisons, editorial choices and review status.
const adi = ['Adi', [4, 2, 2]];
const rupaka = ['Rupaka', [2, 4]];
const triputa = ['Tisra Triputa', [3, 2, 2]];
const dhruva = ['Chaturasra Dhruva', [4, 2, 4, 4]];

function song(id, title, raga, [tala, groups], bpm, lines, composer = 'Traditional') {
  const beats = groups.reduce((a, b) => a + b, 0);
  return {
    id, title, raga, composer, tala, groups, beats, bpm,
    phrases: lines.map(([name, notes]) => ({ name, notes }))
  };
}

const janaka = song('janaka-suta', 'Janaka Suta', 'Saveri', rupaka, 118, [
  ['Low Dha entry', 'd, S r m m . m G G . r S'],
  ['Ga pairs', 'G . r r G . r r S d, S .'],
  ['Dha answer', 'd d P m P . P m G r S r'],
  ['Kanchi', 'P m G r r m G r S . S .'],
  ['Lower turn', 'S r S . N, d, S r m . G r'],
  ['Pa exchange', 'm . P d P m P d P . P P'],
  ['Ri pickup', 'r r m m P . d P d P P m'],
  ['Upper Sa', "P d S' . N d N d P d m ."],
  ['Karigiri', 'd P P m G r r m G r S .']
], 'Purandara Dasa');

const mandaraCall = "S' . N P D D S' .";
const mandaraDescent = [
  ['Daitya', "S' R' S' S' n n D P"],
  ['Pavana', 'D D P m G m P .'],
  ['Pa ascent', "G P D S' n n D P"],
  ['Mayura', 'D D P P m G R S']
];
const mandara = song('mandara-dhara', 'Mandara Dhara', 'Kambhoji', adi, 132, [
  ['Mandara', mandaraCall],
  ['Upper Ma', "D S' R' G' m' G' G' R'"],
  ...mandaraDescent,
  ['Open vowel', "G P P D D S' S' R'"],
  ['Upper Pa', "R' P' m' G' R' G' R' S'"],
  ...mandaraDescent,
  ['Opening return', mandaraCall]
]);

const arabhiCall = [
  ['Re re', 'P . P m m P . m G R S R m G'],
  ['Long Ri', 'R R S S D, R S R . . . . S R'],
  ['Raghuvamsha', 'm G R R S S .']
];
const arabhi = song('re-re-sri-rama', 'Re Re Sri Rama', 'Arabhi', triputa, 140, [
  ...arabhiCall,
  ['Raghavendra', 'P m m P . P .'],
  ['First descent', 'P m P m G R R m G R S R S S'],
  ['Lower echo', 'S D, R S R S S D, S . D, D, D, P,'],
  ['Low Ma', 'P, m, P, D, S S . R S R m G R R'],
  ['Pa reply', 'm G R m m P m P . P P . P .'],
  ['Upper Ma', "P m P D S' S' R' m' G' R' S' R' S' S'"],
  ['High echo', "S' D R' S' R' S' S' D S' . D D D P"],
  ['Upper Sa holds', "P m P D S' S' . S' . S' D D P ."],
  ['Mamava', 'P m P m G R R'],
  ...arabhiCall
]);

const kamalaTail = [
  ['Vimala', "g' R' S' n n D P m"],
  ['Marala', 'P P P D n D P m'],
  ['Karihara', 'm P m P g R S .'],
  ['Bimba', 'S . n, . S g g m'],
  ['Vidhu', 'g m P m g R S .']
];
const sulocana = song('kamala-sulochana', 'Kamala Sulochana', 'Anandabhairavi', adi, 128, [
  ['Kamala', "n D n S' S' . n S'"],
  ...kamalaTail,
  ['Descending pairs', 'P . m g m . g R'],
  ['Lower Ni', 'g . R n, S . S .'],
  ['Quick answer', 'P P m g m m g R'],
  ['Tilaka', 'g g R n, S . S .'],
  ['Jaji', 'S g R g m g m .'],
  ['Return to Sa', "P n D n P D n S'"],
  ...kamalaTail
], 'Purandara Dasa');

const bhairavi = song('sri-rama-bhairavi', 'Sri Ramachandra', 'Bhairavi', dhruva, 124, [
  ['Sri Rama', 'g R g m P . m g R g m P m .'],
  ['Two Dhas', 'P D n n d P m n d P m g R S'],
  ['Kalyana', 'S R S P m P g R g m g g R S'],
  ['Sita', 'R R g g m m g g R g m P m m'],
  ['Upper Ga', "P D D n n S' P D n S' R' g' R' S'"],
  ['Mangala', "n R' S' g' R' S' n n d m P D n S'"],
  ['Closing descent', "P d P S' n S' P d m P g . R S"]
]);

const meenakshiCall = 'm m P . P . n P n n S\' . S\' .';
const meenakshi = song('meenakshi-jaya', 'Meenakshi Jaya', 'Sri', dhruva, 138, [
  ['Meenakshi', meenakshiCall],
  ['Kankatika', "g' R' S' S' n P m P n n S' . S' ."],
  ['High turn', "R' . g' R' S' . R' . S' . S' S' n P"],
  ['Madhura', "P S' n P S' n P m P n P P m ."],
  ['Omkara', "R . m . P . n S' R' . R' g' R' S'"],
  ['Upper Pa', "R' . P' m' . P' R' P' P' m' R' g' R' S'"],
  ['First landing', "g' R' S' S' n P n P P m R g R S"],
  ['Meenakshi · return', meenakshiCall],
  ['Lower Pa', 'S n, P, n, n, S R m m P n P P m'],
  ['Kartikeya', 'R . P P m R R g R S S . S .'],
  ['Katyayani', 'R . R g R S n, S R g R R S n,'],
  ['Veena', 'P, . n, . S . m, P, n, n, S . S .'],
  ['Ascending answer', 'n, S R g R S S R m P n P m P'],
  ['Pa holds', 'P n P . m . P P m . R g R S'],
  ['First pattern', 'R P m R P m R m m P n P P m'],
  ['Second pattern', "R m P n S' n P n S' R' R' g' R' S'"],
  ['Lower answer', 'R m P n P m P P m . R g R S'],
  ['Final landing', "S' . S' S' n P n P P m R g R S"],
  ['Meenakshi · close', meenakshiCall]
]);

export default [janaka, mandara, arabhi, sulocana, bhairavi, meenakshi];
