# Svara Beat

[Play Svara Beat](https://svara-beat.satguna.chatgpt.site/) · [Save the standalone HTML](https://svara-beat.satguna.chatgpt.site/SvaraBeat.html)

A microphone rhythm game for learning Indian solfège. Pick a comfortable Sa, listen once, then sing with headphones. The orange marker follows your pitch. Move higher when it falls below the target. The live readout shows the nearest svara, frequency, and cents sharp or flat.

## Try Day 16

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

## Scoring

Pitch accuracy contributes 50%, rhythm 20%, intonation 20% and pronunciation 10%. Pitch measures cents from the target, rhythm measures attack timing and intonation measures within-note stability. Pronunciation estimates vowel and onset similarity from the spectrum. You can calibrate with your own samples, including separate Ri and Re. This cannot verify diction. One clear voice and headphones work best. Change mic delay in Settings if attacks consistently register late.

A hit requires 65% overall and at least 52% pitch. Hits build a combo. Grades start at S 97%, A 90%, B 80%, C 70%, D 60% and F below 60%. Each scored note has the same weight. The four rounded metrics determine points out of 100,000.

## Run and verify

The root `index.html` contains the full client, artwork, charts and Web Audio engine. Open it directly for offline playback or use `python3 -m http.server 8000 --bind 127.0.0.1` and open http://localhost:8000. Use HTTPS for microphone access on a phone. Static copies can keep local history. The live link above also supports public rankings.

Run `node verify.mjs` with Node 24 or later. The tests use built-in SQLite and synthetic signals. They cover pitch tracking, scoring, timing landmarks, unison counts, speed changes, song boundaries, and leaderboard transactions.

For an independent scoreboard, run `npx wrangler d1 migrations apply DB --local` and `npx wrangler dev` from the repository root. To deploy your own instance, create a D1 database, replace the placeholder ID in `wrangler.jsonc`, apply the migrations to that database and deploy the Worker. The hosted game uses its own database and publishing workflow. Pushing this repository alone does not change it.

The server issues short-lived run tokens and generates a per-song alias from a random browser key. Posting sends the four metrics and run credentials. Only the best result for a browser and song is public. Clearing browser storage loses the link to that identity. Scores are computed on the client, so rankings are for casual competition.
