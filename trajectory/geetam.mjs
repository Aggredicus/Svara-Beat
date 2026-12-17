// Four traditional Malahari gītams. See GEETAM.md for readings and review status.
// Each line spans two tala cycles. Keep repeated attacks distinct from holds.
const rupaka = {tala: 'Rupaka', beats: 6};
const triputa = {tala: 'Tisra Triputa', beats: 7};

function piece(id, title, meter, bpm, lines, composer = 'Purandara Dasa') {
  return {
    id, title, composer, raga: 'Malahari', ...meter, bpm,
    phrases: lines.map(([name, notes]) => ({name, notes}))
  };
}

// One trip through the caranam and pallavi for each verse.
const lambodara = 'S r m . G r S r G r S .';
const answer = 'r m P d m P d P m G r S';
function gananatha(opening, reply) {
  return [
    [opening, "m P d S' S' r' r' S' d P m P"],
    [reply, answer],
    ['Lambodara', lambodara],
    ['Amba suta', answer],
    ['Lambodara · return', lambodara]
  ];
}

function kunda(opening, reply) {
  return [
    [opening, 'd P m G r S r m P d m P'],
    [reply, "d r' r' S' d P d P m G r S"],
    ['Mandara', 'S . r . r . d P m G r S'],
    ['Makarandam', lambodara]
  ];
}

function kereya(opening, reply) {
  const hariya = 'S r r S r S r d d P m G r S';
  return [
    [opening, "d S' S' d P m P d d P m m P ."],
    [reply, "d d S' d P m P d d P m G r S"],
    ['Hariya', hariya],
    ['Hari samarpane', "d P d S' . d P d d P m G r S"],
    ['Hariya · return', hariya]
  ];
}

// Padumanabha revisits the low-register opening between the higher sections.
const low = 'r S d, S . S . m G r m m P .';
const descent = 'S d . d P m P d d P m G r S';
const pallavi = [
  ['Padumanabha', low],
  ['Param jyoti', descent],
  ['Vidura', low],
  ['Vihanga', descent]
];
const arch = "P m P d S' d S' r' S' d d S' d P";
const landing = 'd d P P . P m r . m m G r S';
const close = 'S . S d d d P P . P m G r S';
const salute = "d S' . d P m P d d P m G r S";

export default [
  piece('sri-gananatha', 'Sri Gananatha', rupaka, 112, [
    ...gananatha('Sri Gananatha', 'Karuna'),
    ...gananatha('Siddha charana', 'Siddhi Vinayaka'),
    ...gananatha('Sakala vidya', 'Sarvottama')
  ]),
  piece('kunda-goura', 'Kunda Goura', rupaka, 120, [
    ...kunda('Kunda Goura', 'Mandiraya'),
    ...kunda('Hemakuta', 'Virupaksha'),
    ...kunda('Chandamama', 'Mandiraya')
  ]),
  piece('kereya-neeranu', 'Kereya Neeranu', triputa, 126, [
    ...kereya('Kereya Neeranu', 'Varava'),
    ...kereya('Sri Purandara', 'Charana kamala')
  ]),
  piece('padumanabha', 'Padumanabha', triputa, 132, [
    ...pallavi,
    ['Udadhi', arch],
    ['Unnatonnata', 'd d P P . P m r m m P . . .'],
    ['Yadukulottama', landing],
    ['Yajna', close],
    ...pallavi,
    ['Vibhishana', salute],
    ['Ibha', salute],
    ['Shubhaprada', arch],
    ['Surendra', 'd d P P . P m r m m P . P .'],
    ['Abhinava', landing],
    ['Vitthala', close],
    ...pallavi
  ], 'Traditional')
];
