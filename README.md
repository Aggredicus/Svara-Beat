# Svara Beat

**[Play Svara Beat on GitHub Pages](https://aggredicus.github.io/Svara-Beat/studio.html)** · [Classic game](https://aggredicus.github.io/Svara-Beat/) · [Classic standalone HTML](https://github.com/Aggredicus/Svara-Beat/raw/refs/heads/main/index.html)

## [Practice with vocal recordings](https://aggredicus.github.io/Svara-Beat/recordings.html)

Tap **Vocals** in Studio to open the matching selection when available, or **Browse all** to search 21 selections. Choose **Play in game** to build a timed score from a recording on this device. In Perform, press **Listen** to hear the recording, then **Sing** for the three-beat count-in, pitch feedback, streaks, a letter grade and a replay. Pick a line from the phrase menu to repeat it. **From memory** hides the melody and mutes the guide while you sing. Headphones help keep the guide out of your microphone.

The recording sets the timing. A pitch-preserving stretch supports 0.75× and 0.5×. The gold line is an estimate, and the names track stable pitches. The app doesn't infer lyrics, tala or exact ornament boundaries. Short gaps remain in the target. The best score for a complete take is kept separately from the written piece and rāga study. Practice lines do not overwrite the full score.

| Collection | Playback | Practice |
| --- | --- | --- |
| 7 gītams sung by Deepa Krishnamurthy, [Shivkumar archive](https://www.shivkumar.org/music/varnams/index.html) | Select F through A♯, then **Play recording** | **Play full score** opens the written gītam. Recorded timing requires browser access to the audio or an authorized local copy. |
| 9 bandishes from [Raag Hindustani by Sadhana](https://raag-hindustani.com/Yaman.html) | Load the publisher's YouTube player, then press play | For song scoring use an authorized recording or sing your own reference. The rāga link opens a separate warm-up. YouTube is listening only. |
| 5 NCERT OFFICIAL lessons via Wikimedia Commons, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Play the original audio from each linked source | **Play in game** opens the first minute. For a specific sung passage, set A and B first. |
| Your own authorized audio for any selection | Choose an audio file up to 40 MB | Play up to 5 minutes per game. Longer selections default to the first minute from A. |

**Record a sung example** replaces the current player. Sing up to 60 seconds, choose **Use my take** and then **Play in game**. A self-recorded reference measures how closely you repeat yourself. It cannot tell you whether you matched a video. Only the selected take is analyzed. The game never records the video player. Audio stays in this tab.

For example, open [Rag Durga](https://aggredicus.github.io/Svara-Beat/recordings.html#ncert-durga), play the lesson and find a clear sung phrase. Press **Set A** at its start, then **Set B** at the end. Set **Sa** in Hz to the singer's tonic (220 Hz is a starting point for these lessons). Choose **Play in game** to score that selection, or **Trace phrase** then **Play phrase** for quick feedback outside Perform. Try **Loop** at 0.75×, put on headphones, and tap **Sing along**. Pause or switch songs to release the microphone.

Tracing decodes the file in memory (up to 20 minutes, one passage of 0.5–60 seconds at a time). The gold curve and sliding note names estimate the dominant pitch. They can follow instruments or speech. Lavender tracks your voice. The percentage counts sampled target frames within 50 cents, including missed notes in the denominator. It is sensitive to speaker bleed, octave and device latency. It does not affect recital grades. Only the current practice session holds your audio and estimates. Use a local file for tracing a gītam or bandish you have permission to analyze.

The [catalog](trajectory/recordings.mjs) lists the source and credits for every entry. No external media is bundled. Providers can see requests when you load their player, choose a remote recording for playback or game analysis, or follow their links and may change links or restrict playback. If playback fails, use the source link or a compatible local recording. The original Studio keeps its offline network policy. This remains a preview pending musical and rights review.

## [Train with rāgas](https://aggredicus.github.io/Svara-Beat/studio.html#ragas)

Open **Rāgas** and tap the title to switch studies. The list also searches by thaat and common alternative spellings. Choose **Opening** for a short phrase, **Rise** or **Return** for directional practice, or **Full study** for all three. Loop with **Listen** at 0.5×, 0.75× or 1×. Then choose **Sing**. **Perform** returns to the seven gītams.

The gold label above the moving target shows what to sing. The next syllable slides into place at the new attack, even when the name repeats. A dash sustains the previous note. Re♭, Ga♭, Dha♭ and Ni♭ are komal, Ma♯ is tivra. A dot below marks the lower octave and a prime the upper octave. Reduced motion disables sliding. From memory hides both cues while singing. Guided and memory bests are stored separately per study.

The first ten openings follow a supplied ten-thaat teaching mnemonic (Yaman, Bilawal, Khamaj, Bhairav, Purvi, Marwa, Kaafi, Asavari, Bhairavi and Todi). Added studies include Bhupali, Durga, Malkauns and Bhimpalasi. Each line has eight pulses at 84 BPM before speed adjustment. Rhythm, register where ambiguous, holds and connecting slides are practice choices. The guides use synthesized equal-tempered pitch centers. They illustrate selected phrases and cannot teach every aspect of a rāga's intonation, ornamentation or melodic grammar. See [parent scales and melodic movement](https://raag-hindustani.com/Scales3.html). No source video, audio or performer likeness is included. Musical and rights review remain pending.

Run `node trajectory/ragas-test.mjs` for the focused arrangement, timing and cue tests. Browser checks in `trajectory/browser-smoke.mjs` exercise playback, recall, search and navigation in three layouts.

## Sing a gītam from memory

Perform opens on **Sri Gananatha**. Choose a comfortable Sa in the sound settings. Tap **Listen**, then **Sing** with headphones. The gold line carries the melody. The lavender dot follows your voice. Sing a little higher when your pitch reads negative cents.

| Setlist | Raga | Tala | Phrases |
| --- | --- | --- | ---: |
| Sri Gananatha | Malahari | Rupaka | 15 |
| Vara Veena | Mohanam | Rupaka | 11 |
| Kunda Goura | Malahari | Rupaka | 12 |
| Kamalajadala | Kalyani | Tisra Triputa | 8 |
| Kereya Neeranu | Malahari | Tisra Triputa | 10 |
| Aanale Kara | Shuddha Saveri | Tisra Triputa | 12 |
| Padumanabha | Malahari | Tisra Triputa | 22 |

1. Tap a segment on the time bar or choose a phrase from **Full piece**. The arrows step through the phrases. Slow down to 0.75× or 0.5× and use the loop button to repeat the listening pass. Sing repeated notes separately and hold through a dash.
2. Choose **From memory**. Listen still plays the tune. Singing hides the notes and silences the melody, keeping the beat and your own trace. A completed attempt offers a replay and a shortcut to the first missed phrase when available.
3. Return to **Full piece**. Earn at least 80% in memory mode to mark a piece memorized. **Next piece** moves through the set. This threshold is a practice goal. All tempos and tolerances qualify. A phrase or an interrupted take never replaces a whole-piece score.

Setlist letters show a memory best (M) if available, otherwise a guided best. Clear scores removes both. This local preview stores these personal records, last selection, tempo and Sa on this device. The microphone is requested only for singing or an explicit Studio check. No recital recording or audio upload is made. Use HTTPS or localhost. To run from a checkout, start `python3 -m http.server 8000 --bind 127.0.0.1` and visit [the player](http://127.0.0.1:8000/studio.html).

### How the performance is scored

Recital v1 uses the Studio pitch and rhythm calculations. Pitch carries 45 points, timing of sustained pitch changes 25 and intonation 20. Pronunciation is ungraded and the available 90 points are normalized to 100%. Rhythm cannot infer every repeated syllable. Intonation combines short-term pitch motion (25%) with the accuracy of sung intervals between distinct consecutive pitches (75%). Median deviations are compared within the central 20–70% of each note. A missing pair earns zero. The interval kernel has a 50-cent standard deviation. A steady pitch alone earns little credit across a moving melody.

Perfect and Good indicate at least 85% and 60% mean pitch agreement on that note. Other notes count as Miss and break the streak. The letter grade uses the whole rubric independently of the streak. These are private practice results. Studio and Classic retain their own scoring.

See [the four Malahari readings](trajectory/GEETAM.md) and [the other three arrangements](trajectory/CONCERT.md) for musical choices, evidence and variant readings. These synthesized settings keep the form and repeated passages while simplifying ornamentation. They are pending teacher and rights review. No external recording, edition or film soundtrack is bundled with the new player.

## Trajectory Studio (preview)

Select **Studio** from Perform to resume editing, or **Academy** for exercises. · [STF specification and research roadmap](./trajectory/README.md)

The Studio is a separate local-first workspace for original exercises, live pitch tracking, synthesized guides, editable continuous trajectories, alternate-path practice scoring, local audio/video transcription, STF/CSV import/export, and private trajectory storage. It does not upload vocal recordings or publish imported files. On GitHub Pages use HTTPS; locally use a static HTTP server (ES modules do not reliably work under file://). The classic game remains available.

The Music Library brings together 36 original Academy studies, up to 20 explicitly saved device-local trajectories, and up to 10 temporary STF imports (5 MB combined). Search titles, scale, tala or category, filter by source and level, load for practice, or listen to the synthesized target. Temporary imports are discarded on reload; they never establish public rights or verified Academy completion. Saved copies can be removed individually. No recordings are saved in the library.

The research tab also runs a paired local-audio accuracy benchmark against timestamped F0 or STF raw reference frames, comparing YIN and the DSP ensemble on the same 16 kHz excerpt. Reports distinguish alignment coverage from pitch/chroma and voicing accuracy, retain input fingerprints, and do not publish audio or reference data. See the protocol in the trajectory README.

Run `node trajectory/verify.mjs` for the independent synthetic trajectory regression suite; `node verify.mjs` remains the classic regression suite. Studio rhythm currently measures voiced phrase entrances, not full tala or syllable timing. Pronunciation is ungraded; scoring is provisional and private. No claim of real-singer validation, device latency, or verified global competition is made.

## Classic game · Try Day 16

1. Start with **London Thumakda** and **0.5×**. Use Contour for a scrolling pitch trace or Note bars for discrete targets. The two scripts below the graph highlight each syllable as it arrives.
2. Take the pink or cyan part. Listen on the other singer’s phrases and join the shared passages. The 40 unison notes are included in either part. Pink practice grades 74 notes and cyan practice grades 114.
3. Select **Both parts** at **1×** to compete. The full chart counts each shared note once, giving 148 targets. The guide continues through the closing glide and chorus while your score stays fixed.
4. Review each note and export a CSV. Public posting is optional. Pick the calendar icon to choose another day. Completing a whole chart with at least 50% pitch lights that day, including at slower speeds.

## What the recording shows

The reference is a screen recording of [dev247.dhun](https://www.instagram.com/dev247.dhun/), Sargam December, Day 16. This is a hand-timed practice arrangement with a synthesized guide. Timings are approximate. An equal-tempered center represents each svara, so expressive slides can differ from the singers.

| Recording time | Musical cue | Game behavior |
| --- | --- | --- |
| 0–3.2 s | Pink opening and cyan answer | Two passes of each eight-note phrase, octave marks, colored trace and future outlines |
| 3.2–8.3 s | High Sa arches, climb to Ga and descending pairs | Bilawal targets, moving guide, semitone jumps and phrase boundaries |
| 8.3–11.8 s | Three Sa–Pa climbs and a joint cascade | Repeat numbers and two simultaneous traces for unison |
| 11.8–16 s | Three-part tihai | Repeated nine-note pattern with held landings |
| 16–17.9 s | Full octave out and back | Counter settles at 114 cyan and 34 pink. Peak 10/s, span 17 semitones |
| 17.9–26.7 s | Sustained vowel and chorus | Gliding targets with timed Devanagari and Roman lyric cues |
| 27–33 s | December recap, Day 16 reveal, next day prompt | Calendar, completion meter, next-day practice and replay |
| Remainder | Reel loops | Replay controls. Social gestures belong to the original platform |

**Sync video** uses a local file picker. Choose a copy of the Day 16 screen recording to show its performance strip. The crop fits the supplied portrait layout. Disable cropping for other formats. The default delay is 0.33 s because the recording starts near the fourth note. A larger positive delay starts the video later. Original audio keeps the recorded key, so match Sa by ear or use the transposable guide. Mic audio and video stay on the device. No footage or commercial sound recording is distributed here.

**Video calendar** records the 16 revealed titles. Only Day 16 was supplied as a performance. **My practice** cycles through the seven playable charts for 31 days and tracks your own results separately. The six earlier studies are Vara Veena, Sri Gananatha, Kunda Goura, Kereya Neeranu, Kamalajadala and Aanale Kara. Their notation references are in How to play.

## Classic scoring

Pitch accuracy contributes 50%, rhythm 20%, intonation 20% and pronunciation 10%. Pitch measures cents from the target, rhythm measures attack timing and intonation measures within-note stability. Pronunciation estimates vowel and onset similarity from the spectrum. You can calibrate with your own samples, including separate Ri and Re. This cannot verify diction. One clear voice and headphones work best. Change mic delay in Settings if attacks consistently register late.

A hit requires 65% overall and at least 52% pitch. Hits build a combo. Grades start at S 97%, A 90%, B 80%, C 70%, D 60% and F below 60%. Each scored note has the same weight. The four rounded metrics determine points out of 100,000.

## Run and verify

The root `index.html` contains the Classic client, artwork, charts and Web Audio engine. Open it directly for offline playback or use `python3 -m http.server 8000 --bind 127.0.0.1` and open http://localhost:8000. Use HTTPS for microphone access on a phone. GitHub Pages publishes the root of the main branch. No other host or API key is needed. Download the game in Settings to practice offline. The six earlier studies and the Day 16 chart are bundled.

Run `node verify.mjs` on Node 24 or later. Tests cover synthetic pitch tracking, grading, timing, singer parts, public score validation and the earlier database implementation.

## Classic GitHub leaderboards

Your performance history stays in the current browser. After a qualifying full-speed run, **Review score on GitHub** opens a prefilled issue. Check it and submit only if you want your username, song and four scores publicly visible. This can notify repository subscribers. Never include a recording or personal details. No issue is created automatically. Reuse the same issue by updating its first line to the new score data if you prefer.

Choose **Leaderboard → Public** to read GitHub on demand. For each song the game takes the best self-reported result per GitHub username from the latest 500 open issues and pull requests, ignoring pull requests and invalid scores. Closing an issue removes it from standings after refresh, although its GitHub history remains public. Read requests are cached briefly and subject to GitHub rate limits. Old hosted scores and local data from other domains are separate. The legacy Worker and SQL are retained as source only and are unused by GitHub Pages.

### Microphone reliability and Svara Lab vocal loop

Studio now opens with Accurate tracking and the guide enabled. Use **Check mic & playback** to hear three tones with the microphone active; hum between them and inspect the dBFS indicator. The check does not score or record audio. The media-output
slider (0–100%, stored on this device) controls guide, count-in, drone, tala
clicks and local source playback; it never monitors or amplifies the microphone.
After microphone permission, Studio resumes and observes the AudioContext clock
and schedules a three-beat ungraded 3–2–1 count-in. The microphone RMS indicator is
dBFS (not SPL); the default Accurate detector is the original unboosted DSP ensemble. Experimental Quiet voice mode uses bounded analysis-only normalization. The independent Guide level defaults to 55% to reduce leakage on phone speakers; Master volume still controls the full output. Three stronger pre-rendered tones play before the downbeat and the large numbers appear over the scale. If playback is
still quiet, check OS media volume, try wired headphones and choose Raw; browser
and Bluetooth communication routes can affect physical output. Changing volume
during experimental calibrated echo stops the run so the calibration cannot be
silently reused at the wrong gain.

In Research, export **Svara Lab vocal score** from a selected path (up to 60 s,
65–1100 Hz). Use Practice a passage for longer songs. In the matching Svara Lab
Vocal Scene update, import the score, select a vowel, sing it, and download WAV
and commanded F0 CSV. Back in Studio's paired benchmark, use the same Sa, zero
offsets, correct duration and "Annotated unvoiced"; authorize private processing
then run the paired or imported-WAV stress benchmark. No lyrics are inferred;
the reference is commanded pitch, not measured human ground truth.

The local stress laboratory selects among legacy Fast, legacy Accurate and
normalized Accurate policies using two training seeds; it reports separate
two-seed holdout results, not independent singers. It covers quiet voice, noise,
modulation, harmonics, delayed onset, speaker bleed and guide-only leakage.
External PCM cases use level/noise/tremolo/first-difference perturbations rather
than resynthesizing exact vibrato. Results never auto-change settings. Real
speaker bleed can still masquerade as voice; use headphones for clean scoring.
See [microphone verification](trajectory/MICROPHONE-VERIFICATION.md).
