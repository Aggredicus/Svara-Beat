# Issue #6 — voice-preserving acoustic echo control

## Reproduction and diagnosis
User reports speaker accompaniment picked up by microphone on Android Studio. Meend 4.50 s, Sa 220 Hz, 1×, Easy 75 cents, Accepted variation, Fast YIN, guide + Teental clicks (90 BPM). Screenshot shows an apparent 0.2–0.3 s contour lag in parts, pitch 44%, rhythm 61%, intonation 74%, overall 55% F. No raw audio was supplied; no precise delay or root cause is established by the screenshot. The screenshot was not published.

## Model and design
Let microphone sample m[n] = v[n] + sum_k h[k] x[n-k] + noise[n]. x is the actual digital accompaniment mix (guide, drone and metronome); v is independent voice. Estimate signed delayed coefficients h from a quiet calibration, then subtract only predicted leakage: e[n] = m[n] - sum_k h[k] x[n-k]. Delays encode frequency-dependent phase, not a single universal phase angle. Signed taps handle inversion and reflections. A sparse matching-pursuit fit uses FFT cross-correlation and autocorrelation on the first noise burst, with the second burst held out. Maximum delay 450 ms, maximum 32 taps, absolute gain sum bounded at 8. Require >=6 dB held-out suppression, reject silence/clipping/unstable paths. Freeze coefficients during singing; no adaptive learning from the singer, no voice-band notches. No timestamp shifts or target-based score correction. Same-frequency vocal energy remains in the residual when the model matches the real echo path.

## User instructions
- Auto (default): requests browser acoustic echo cancellation when guide, drone or tala is on; otherwise raw. Browser mode explicitly requests it. Speech noise suppression and automatic gain control are requested off; settings depend on browser/device.
- Raw: best with headphones; no requested echo processing.
- Calibrated music echo (experimental): select mode, enable guide/clicks, set a comfortable normal speaker volume, press Start singing, stay silent for the two quiet noise bursts. After calibration passes, sing at the normal prompt. Recalibrates per session. Keep device position and volume unchanged. Stop at any time. If calibration fails, select Browser or Raw with headphones. No silent fallback to uncorrected scoring in calibrated mode.
- Diagnostics show selected transport, browser AEC status when exposed, dominant acoustic delay and held-out suppression for a successful calibration. Internal frame age is not acoustic latency. No user voice recording or calibration signal is uploaded or retained beyond the session. Stop/hidden page/device change release active capture (devicechange support varies).

## Verification and limitations
Run node trajectory/verify.mjs for deterministic fixtures: delayed/inverted/multipath echo at 8, 16, 44.1 and 48 kHz, independent same-pitch voice, voice-only input, discontinuity, clipping/silence and changed-path rejection. Browser CI tests native mode selection, calibration abort, microphone cleanup, no network traffic, and prior functionality. These do not validate a real loudspeaker, browser AEC effectiveness, changing routes, nonlinear distortion, long reverberation, or physical latency. The sparse model may reject realistic broad impulse responses; browser AEC can suppress overlapping vocal energy. Do not claim perfect cancellation. Physical Android validation remains required.

## Manual acceptance checklist
1. Raw with guide on, remain silent; observe orange leakage baseline. Repeat Auto/Browser and then Calibrated at unchanged device/volume. Compare voiced-frame leakage and diagnostic delay/suppression.
2. Sing sustained Sa simultaneously with guide, then Meend. Compare with headphones/Raw. Ensure voice trace and glides remain present, not merely a better score; no timing shift.
3. Repeat with clicks, drone, changed volume and device position; stop/recalibrate when changed. Verify denied mic permission, failed calibration and stop. Report mode, device/browser, diagnostic text and observed behavior, without uploading raw audio by default.
4. Keep issue open until real-device verification. Rollback via reverting the linked PR if regression; immediate workaround Raw + headphones or disable guide/clicks.

Manual role split: DSP owns echo.mjs/worklet/worker; UX owns Studio mode/status; QA owns fixtures/browser checks/documentation. No isolated agents or independent expert review performed. Existing content-rights gates remain unchanged.
