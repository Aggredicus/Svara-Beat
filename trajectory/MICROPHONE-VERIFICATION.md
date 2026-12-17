# Microphone reliability and adversarial evaluation

## Behavior and acceptance
- Default original Accurate ensemble (unboosted), guide enabled with an independent 55% guide level, and 80% saved media output slider.
- Optional ungraded six-second mic/route check plays three separated tones and
  shows input level, allowing a physical device check before singing.
- Guide peak is .28 before the independent mix and master gain; output is bounded and
  gain transitions are smoothed. Mic is never routed to the speakers.
- After permission, audio clock must actually progress, then count-in clicks
  precede the target by three seconds from one pre-rendered .34-peak PCM buffer (3–2–1 on the scale, then blank). Interrupted output stops the session.
- Mic constraints request mono, no speech AGC or noise suppression; diagnostics
  report actual browser settings where exposed. Optional Quiet voice DSP gain is capped at
  12×; signals below RMS .0015 are withheld instead of amplifying silence.
- Volume remains adjustable during practice; experimental calibrated mode must
  restart after any gain change. No private PCM is retained or uploaded.

## Measured original fixture (Node 24, Dec 17 2026)

Eight synthetic situations, two train and two held-out seeds, first three
seconds of an original Meend exercise. Overall accuracy is mean per scenario,
with correct unvoiced and pitch within 50 cents both counted. The 0.5 normalized policy was the earlier default; physical phone-speaker feedback reported worse recognition, so the original Accurate policy is restored. Normalized modes remain experimental and the comparison is retained; the tiny synthetic advantage of 0.65 did not generalize to the actual Lab renderer.

| Candidate | Train | Held out |
|---|---:|---:|
| Legacy Fast | 75.00% | 74.95% |
| Legacy Accurate | 74.90% | 74.90% |
| Normalized Accurate (0.5) | 87.40% | 87.40% |
| Normalized Accurate (0.65) | 87.50% | 87.45% |

Quiet synthetic input: legacy missed all frames; normalized recovered them.
Guide-only leakage: false-alarm rate 100% for both normalized thresholds in
this deliberately uncancelled mixture. Do not interpret the algorithm as
speaker identification or validated echo cancellation.

## Actual Svara Lab round trip
The existing Lab `makePCM` formant engine (not a replacement oscillator)
rendered the original 4.5 s Meend plan, using continuous pitch and a single
ā vowel at 32 kHz. Downsampled to 16 kHz by pair averaging. Against its
commanded F0 CSV the baseline raw pitch-within-50-cent accuracy was 97.22% in
both modes; median absolute error 2.02 cents Fast and 1.10 cents Accurate.
Perturbed actual PCM: held-out overall Fast 61.35%, legacy Accurate 64.22%,
normalized Accurate 0.5 73.44%, normalized Accurate 0.65 70.57%. Quiet
normalized pitch accuracy 73.33% and 74.17% on two holdout seeds; both legacy
modes 0%. These are synthetic control-score comparisons, not human vocal or
phone playback validation.

Reproduce with `node trajectory/verify.mjs` and, after checking out the Lab
vocal-score branch, `node trajectory/chimera-roundtrip.mjs /path/to/Svara-Lab/index.html`.
The latter reads local Lab source for a test only; it imports no external
network code at runtime. Browser tests include delayed mic permission, scheduled
count-in, default settings and live slider; a real Android media route must
still be checked on-device. No data from external corpora is included.

## Physical phone feedback and regression correction (Dec 17)

Reported by the owner: pitch recognition worsened on a phone speaker, short
count-in tones were intermittently inaudible, and the numbers were below the
scale rather than over it. The fix restores exact legacy Accurate and Fast
detector output; Quiet voice boost is explicit opt-in. The speaker-protection
route remains Auto by default, while the separate guide mix reduces the
backing level without reducing the count-in. A single three-second PCM
buffer contains three longer, stronger tones with gaps; the count is centered
on the scale view, disappears at the downbeat, and starts only after audio
readiness. None of this proves actual acoustic output or echo separation on
a real device. Browser echo cancellation may still distort sung pitch; try
lower guide level, or disable Guide to use raw Auto input without backing.
