# Svara Trajectory Studio — checkpoint specification

## Run
Serve repository root via HTTPS or localhost. Open studio.html. No remote inference or credentials required. The classic game is separate. Use headphones and calibrate Sa manually. Upload decoding depends on browser codecs; worker is local. Cancel terminates analysis. Saved trajectories are limited by browser storage; audio remains in memory.

## STF 0.1
JSON: format "STF", version "0.1", title (up to 160 chars), tonicHz (55–880), duration (0–300 seconds, positive), paths (1–8 arrays of 2–20,000 time-ordered control points spanning 0 to duration). A point is {t: seconds, p: cents or null, confidence?: 0–1}. Null marks unvoiced/unknown, not zero cents. Optional raw array preserves measured F0 using the same representation and required confidence. Optional provenance and pedagogy metadata are descriptive, not authentication. Imports are private/unreviewed. This version does not yet define tala, lyrics, phonemes or graph branches beyond whole-path alternatives. Interpolation is linear only between voiced endpoints. CSV import/export: time,hz with zero Hz meaning unvoiced; Sa is supplied by user. Exported CSV uses raw samples when available; otherwise selected path. STF retains all paths and raw samples. Compression preserves sampled-point vertical tolerance and silence transitions, not unseen intermediate acoustic detail.

## Algorithms
YIN-style cumulative mean normalized difference with parabolic lag refinement; heuristic confidence. Offline frames: 75 ms centered windows, 25 ms hop, local worker, manually selected tonic, channel averaging. Live: Web Audio analyser, causal windows and approximate half-window compensation. Synthesized guide uses interpolated frequency automation. Score: 45/25/20/10 rubric; pronunciation ungraded; remaining metrics renormalized to 90% graded weight. Rhythm is voiced onset matching only; intonation measures pitch-increment similarity, not expert gamaka quality. Alternative paths are scored globally and best path selected. Practice-only grades, no public verified rank. Original exercise contours are illustrations, not authoritative raga or ornament definitions.

## Source registry (candidates only; no bulk ingestion or redistribution performed)
| Source | Proposed adapter/use | Rights status / release gate |
| --- | --- | --- |
| [IDTAP](https://swara.studio/) | JSON trajectory interoperability | verify each transcription/recording |
| [ROD](https://zenodo.org/records/17851882) | ornament timing benchmarks | verify release license and underlying rights |
| [Saraga](https://mtg.github.io/saraga/) | F0/tala/phrase research | NC restrictions; segregate |
| [SargamBench](https://zenodo.org/records/21904267) | symbolic grammar/lyrics | verify release and composition rights |
| [Sanidha](https://ccml.gtcmt.gatech.edu/data/Sanidha/) | clean vocals / stems | access and rights confirmation |
| [Carnatic Varnam](https://zenodo.org/records/7726167) | multi-rendition YAML | NC/ND restrictions; segregate |
| [SwarLekh](https://github.com/rishavpunatar/swarlekh) | benchmark pitch and notation | code/weights/content separate |
| [SBT](https://mtg.github.io/IAM-tutorial-ismir22/melodic_analysis/melodic-transcription.html) | reversible descriptive notation | verify code and data |
| [SANGEET](https://github.com/cmisra/Sangeet) | XML import | verify annotations and composition |
| [Bandish-to-Notation](https://github.com/GovindaMadhava/Bandish-to-Notation) | aligned lyrics/beats | verify rights |
| [SwarGanga](https://www.swarganga.org/) | repertoire discovery | no scraping or redistribution assumed |
| [Bandish Bank](https://baithak.org/the-bandish-bank-project/) | contributor outreach | individual permission |
| [Raga recognition](https://zenodo.org/records/7278506) | model evaluation | verify rights |
| [Melodic similarity](https://zenodo.org/records/16631794) | phrase matching benchmark | verify rights |
| [compIAM](https://github.com/MTG/compIAM) | algorithm baselines | separate model/data rights |
| Riyaz | consumer UX benchmark | no proprietary assets/code |

Public releases must independently clear compositions, lyrics, recordings, annotations, code and model weights. Existing classic charts are untouched; their redistribution documentation remains unresolved. New exercises generated in code; no external audio or corpus added.

## Evidence
Run node trajectory/verify.mjs (no packages). During implementation, 186 synthetic assertions passed on the exact engine source; 129 harmonic tone tests, worst absolute error 1.4524 cents. Compression 300 to 35 samples, 5-cent sampled tolerance. Classic regression prefix (before SQLite) passed 3685 assertions using existing test logic in a JS sandbox. Full Node SQLite suite and real browser/microphone tests not executed in that sandbox. No real-singer accuracy, device latency or superiority benchmark yet.

## Remaining work
- Real browser, phone and microphone tests; measure latency/FPS.
- AudioWorklet, neural/ensemble pitch, automatic tonic and source separation; compare against real data.
- Formal STF schema, migration, broader adapters, tala/phoneme/ornament annotations, uncertainty and grammar-aware recognition.
- Expert-approved exercises, raga pedagogy, verified alternative paths, adaptive lessons.
- Rights manifest validation and authorized corpus ingestion; actual research benchmark runner, artist/composition-disjoint splits.
- Full rhythm and language assessment; robust scoring calibration; verified opt-in leaderboard backend.
- Offline caching, IndexedDB for larger projects, accessibility testing, security review.
- Resolve classic chart rights before approving a production release.

Manual ownership plan: audio/DSP owns engine and worker; format/data owns STF validation and adapters; gameplay/UX owns studio and integration; research/QA owns regression and rights registry. These were fixed responsibilities, not independently executed agents. Review and human approval required before merging.

## Academy and preview release policy

Svara Academy adds 36 repository-generated studies in six progressive groups. The catalog is illustrative and is not a collection of authoritative raga renditions. Study completion and best scores remain in browser local storage; a passage excerpt or edited/imported target cannot earn full-study credit. Clear progress and library controls remove their respective stored records. No vocal audio is stored or uploaded by Studio.

Quality gate: `node trajectory/quality-gate.mjs`; for changed-file checks use `--base <40-character base commit SHA>`. The PR workflow runs this gate, mathematical regression and Chromium smoke tests. It rejects known credential patterns, credential filenames, symlinks, whitespace errors, and changed media/dataset/model paths or legacy chart source pending rights review. These are limited checks, not a complete secret scan, dependency audit or historical repository audit. GitHub Actions use read-only repository permissions, immutable action SHAs and checkout without persisted credentials. See [SECURITY.md](../SECURITY.md).

The structured rights checker is deliberately not a legal authorization mechanism. `content-policy.json` records current distribution boundaries. Imported claims are untrusted; evidence and attribution must be independently reviewed. External data/model approvals are empty. New instructional content is limited to source previews of generated studies and repository-authored teaching arrangements of historical melodies. See [GEETAM](GEETAM.md) and [CONCERT](CONCERT.md). The proposed arrangements require musical and rights review before release. Existing classic charts have unresolved composition, arrangement and transcription rights; a public preview does not remove those obligations. Resolve or remove that material before a production release. `node trajectory/quality-gate.mjs --production` intentionally fails until the rights policy is reviewed. The repository code license alone does not license third-party musical content. See [CC BY 4.0 legal code](https://creativecommons.org/licenses/by/4.0/legalcode) for attribution obligations; each source's actual license and rights holder still need verification.

## Live audio engineering checkpoint

Live capture prefers an AudioWorklet with 75 ms windows and 25 ms hops, timestamped against the Web Audio sample clock. A dedicated worker runs YIN or the existing DSP ensemble; a single outstanding frame and acknowledgment protocol bound the PCM queue. Captured audio is not played through the speakers or persisted. Unsupported or failed worklet/worker initialization falls back to the previous AnalyserNode path. Low-confidence frames below the heuristic 0.5 threshold are treated as unvoiced. This is not a calibrated confidence probability. The app stops active capture when its page is hidden. Diagnostic p95 analysis computation time and frame delivery age are internal timing measures, not microphone-to-display or acoustic latency. Real-device and real-vocal benchmarks are still required. The existing rights policy is unchanged. CI action revisions now use verified Node 24 action runtimes.

## Accompaniment echo control

See [Issue #6 engineering record](./ECHO-CONTROL.md) for mathematics, modes, acceptance tests, privacy and rollback. Auto requests browser echo cancellation with accompaniment. Experimental calibrated subtraction uses the actual mix and freezes its fitted acoustic path during singing. No score alignment correction is applied.

## Review-only octave reconstruction

The editor's Review pitch errors control uses a bounded minimum-cost three-state octave lattice (0, ±1200 cents) on short low-confidence voiced islands bounded by reliable observations. It requires confidence <0.75 inside, ≥0.75 at both anchors, span ≤150 ms, anchor difference ≤350 cents, and every proposed point within 100 cents of interpolated anchor trend after an octave shift. It preserves silence, timestamps, raw measurements and reliable or sustained leaps; it never snaps to a target/raga or changes live scores. Accepting creates an additional path (max eight) and records correction evidence; undo restores the prior document. Costs/confidence are heuristics, not calibrated posterior probabilities. A short intentional low-confidence octave excursion can still be misidentified; review before accepting. Synthetic tests are not expert-vocal validation. No external model or corpus introduced.

## Ornament geometry laboratory

Research analysis now splits at every explicit unvoiced boundary, resamples within voiced runs at 25 ms, and measures nonoverlapping approximately one-second windows. Very short runs (<8 grid samples) are not classified. Descriptors: range and net displacement (cents), median/max absolute velocity (cents/s), RMS second derivative (cents/s²), turning points (15-cent hysteresis), monotonicity, and a detrended least-squares sinusoid fit (1–8 Hz, ≥2 cycles) for periodicity/rate/amplitude. Threshold-based geometric labels are sustain, ascending/descending glide, oscillation-like, turn-like and mixed; they are not trained or expert-validated meend/gamak/andolan/murki classes. No pitch alteration or changes to grading. Research tab displays color-coded segments, optional chart bands, and an export of all measurements. Last-performance comparison uses common timestamps, voiced-overlap Jaccard, absolute pitch and velocity error; missing samples are not filled across long gaps, and no DTW/time shifting is used. Synthetic tests cover known glides, 4 Hz oscillation, short gaps, offsets, silence, and input validation. Real-vocal accuracy and classifier generalization remain unknown. No external content or model added.

## Local phrase grammar laboratory

The research tab supports example-relative sequence modeling from 2–40 locally supplied labeled STF documents (first path, up to 12 labels, 100,000 control points, and a minimum of three within-phrase transitions per label). It extracts stable note events at 25 ms intervals within voiced runs, splits at silence, and uses additive-smoothed pitch-class unigram, bigram and trigram terms, relative direction and initial/final note distributions. Mean weighted log likelihood ranks example labels; observed trigram motifs are shown as evidence. The heuristic abstention gate requires at least three transitions, a top-two mean log likelihood margin of 0.15 and no more than 40% unseen transitions. The model is private and memory-only. The artificial rising/descending demo shares the same pitch-class collection; it is not a raga corpus. No claim of real raga identification, calibrated probability, learned ornament grammar, or musician-validated generalization. Quantized short events and continuous ornament detail can be lost. Analysis is separate from scoring, never changes source pitch or timing, and does not establish rights to publish supplied examples. Synthetic regression tests cover order discrimination, tonic/octave invariance, motifs, silence, unknown phrases, ties and malformed corpora. External corpus/model rights restrictions are unchanged.

## Private corpus and held-out evaluation (SvaraCorpus 0.1)

The research tab accepts a local JSON bundle, or generates an explicitly synthetic example:

```json
{"format":"SvaraCorpus","version":"0.1","kind":"user-supplied","records":[{"id":"unique-excerpt","artist":"pseudonymous-performer","composition":"composition-id","recording":"recording-id","label":"example-class","split":"train","doc":"replace with STF 0.1 object","estimates":[{"method":"algorithm-version","doc":"replace with aligned STF 0.1 object"}]}]}
```

Use 2–40 records, both train and test partitions, at least two training labels, three transitions per training label, and known labels for test. Max 100,000 combined contour/raw points, eight estimate methods per record, 10 MB JSON. Every compared method must cover the same test records. Artist, composition and recording identifiers must be disjoint across splits; exact matching reference path samples are also checked across splits. IDs are supplied by the user: aliases and near duplicates are not independently detected. There is no automatic dataset splitting or scraping. Train phrase grammar only on train records and report test accuracy counting abstentions as errors, coverage, and per-label results. Optional paired pitch metrics use raw reference samples if present (otherwise path points), selected first estimate path, absolute-Hz-equivalent cents with tonic conversion, ±25-cent raw pitch and chroma accuracy, voicing F1, median absolute error on jointly voiced frames, per-record metrics and frame-count-weighted aggregation. Sampling density affects aggregate results; use consistent reference sampling and alignment. No time warping or tuning to the answer. No audio inference is performed by this evaluator. It is not a leaderboard or a verified scientific result. Private input is memory-only, and imported rights claims are stripped. Explicit report export can include supplied record IDs and labels; use pseudonyms.

Source interoperability references: [IDTAP Python API](https://idtap-python-api.readthedocs.io/en/stable/user-guide.html) describes trajectory/JSON exports; [SargamBench](https://zenodo.org/records/21904267) describes symbolic lyric/melody data; [Carnatic Varnam](https://zenodo.org/records/7726167) describes tala-cycle and YAML structure. These sources have different semantics; use a documented conversion into STF only after verifying version, time units, tonic, voicing, authorship and relevant permissions. Native full IDTAP/SargamBench/YAML adapters and real corpus downloads are not included in this checkpoint. Existing local Saraga/F0/ROD importers remain available. No corpus assets bundled. Preview rights policy unchanged.

## Timestamped source excerpt conversion

Select local seconds/Hz source text (up to 10 MB/500,000 rows), confirmed tonic, original source start/end (0.1–300 s), and maximum intersample gap (0.02–1 s). The converter selects at least two actual samples, keeps raw values and relative times, records original source window and missing intervals, and inserts null path markers at missing spans/edges, without inventing raw observations. Unknown confidence uses STF placeholder zero, not measured uncertainty. Null path markers for missing data are not confirmed silence; evaluate only actual aligned source samples. Source annotation files can be clipped and rebased against the original window, preserving original endpoints, undocumented flag 0 and a clipped flag. Sama events outside the interval are excluded. No audio inference, note timing fabrication, automatic tonic identification or public distribution. Source path length capped at 20,000 points. For imported metadata, user-supplied source provenance remains unverified. Native IDTAP, symbolic SargamBench and Carnatic Varnam adapters still pending. No real F0 archive retrieved in this session.


## Paired audio benchmark protocol (v0.1)

In the Research tab select an authorized local audio/video file and reference F0 (two columns: source seconds/Hz, including Saraga-style whitespace text) or STF JSON with **raw** sample frames. Specify independently aligned audio and reference starts plus a common 0.1–60 s duration; for STF the start is relative to the STF document, not its original source offset. Select zero/null semantics explicitly: unknown samples are excluded by default, annotated unvoiced samples are counted only when the user confirms the meaning. Missing time spans never become fabricated reference observations. This is a paired single-excerpt runner, not the existing held-out corpus evaluator.

Audio is decoded locally at a fixed 16 kHz, averaged over up to eight channels, and sliced to the rounded sample indices. Both existing transcription methods (YIN and YIN/autocorrelation ensemble) process exactly the same PCM, 75 ms windows and 25 ms hops. Compare only actual raw detector frames, without compression/interpolation or the synthetic terminal endpoint, to observed reference samples using nearest frame within half a hop. Ties use the earlier frame; multiple native reference samples can match a single frame. Coverage is matched/evaluable reference samples, and unmatched samples are reported separately. Matched-only raw pitch accuracy at 25/50 cents and chroma accuracy at 50 cents divide correct estimates by matched voiced reference samples; voicing recall/false-alarm/F1 and overall pitch+silence accuracy use matched confusion counts. Median absolute/signed and RMS cents errors use co-voiced pairs. Empty denominators are null. The pitch difference uses absolute frequency, regardless of reference tonic. Reported analysis time is local computation time, not acoustic latency. These sample-weighted metrics are not automatically comparable to a time-resampled evaluation or a different alignment protocol.

The report includes protocol version, exact input SHA-256 hashes, source offsets, settings, coverage, observed/evaluable counts, both method metrics, and no original filenames, audio, reference series or identities. The content remains in memory and is exported only explicitly by the user; use HTTPS/localhost for fingerprints, no externally fetched media. File limits: 50 MB audio, 10 MB reference, decoded audio up to five minutes. Compressed media decoding is browser-dependent and can consume memory before duration checks. Cancel terminates the benchmark worker; any asynchronous decode already started may finish before being discarded.

The synthetic regression measures steady harmonic tones and silence, deliberately omitting transition regions; it is not a real-vocal benchmark. Before scientific comparisons, verify reference alignment, sample semantics, rights, singer/composition independence, recording quality and multiple held-out performances. No external audio, F0 archive, IDTAP, Varnam or SargamBench conversion assets are supplied. The production rights gate remains blocked.

## Recital architecture

The Perform view in `studio.html` uses `trajectory/stage.mjs` to switch between the setlist and the parked Studio document. It shares the AudioContext, gain controls, microphone worklet, pitch worker and cancellation path. The cover artwork in `landscape.mjs` is drawn only on selection or resize. The two source modules describe phrases and beat tokens. The compiler in `recital.mjs` turns them into STF points with short cosine joins and annotated attacks. The same pitch path drives the animated roll, oscillator and grader. An amplitude envelope separates repeated attacks. Rupaka accents fall on 1 and 3, Tisra Triputa accents on 1, 4 and 6. The display uses Carnatic syllable variants, upper primes and lower dots.

Run `node trajectory/recital-test.mjs` for isolated regressions. The main verification script also runs it. Chromium smoke tests exercise Listen, phrase selection, hidden cues, microphone capture using an explicit synthetic fixture, result replay and a round trip back to an unsaved edit. The CI screenshot artifact includes the three opening layouts. Before approving publication, check real speaker bleed, octave tracking, output latency, contrast in bright light and touch targets on physical devices.
