# Research acquisition status (2026-12-16)

## Source releases and intended use

| Collection | Primary source | Published contents | Rights boundary |
|---|---|---|---|
| ROD | https://zenodo.org/records/17851882 | DATA.zip, 2.4 GB, expert ornament annotations and audio | Source declares CC BY 4.0; verify contributor and component rights before public inclusion |
| SargamBench | https://zenodo.org/records/21904267 | 22 listed files, 2.7 MB; 1,026 lyric/Sargam pairs; ten profiles; no audio or tala | Verify released-file license and underlying lyric/notation rights before use |
| Saraga 1.5 | https://zenodo.org/records/4301737 | Carnatic 14.4 GB; Hindustani 4.1 GB; recordings, pitch, tonic and annotations | CC BY-NC 4.0 per https://github.com/MTG/saraga/blob/master/LICENSE.md; authorized noncommercial work only |
| Carnatic Varnam 1.1 | https://zenodo.org/records/7726167 | 247.6 MB; 28 vocal recordings, seven varnams, notation and tala | mirdata loader specifies CC BY-NC-ND 4.0; no commercial use or distribution of adaptations under that license |
| Sanidha | https://ccml.gtcmt.gatech.edu/data/Sanidha/ | Eight hours across five Carnatic sessions; stems and video | CC BY 4.0 declared; Georgia Tech guest VPN access required |
| IDTAP | https://swara.studio/ | Annotation/transcription platform, user/project-specific exports | Confirm access and rights for each recording and transcription; code license is not music clearance |

## Actual retrieved evidence

The upstream Saraga static tree at bd103295689ad11a5ed19038b7469e91b5c3c124 contains 2,930 files under dataset/ (359 JSON, 1,279 TXT, 1,290 MD5 and 2 CSV; not 2,930 recordings). Its published organization page lists 357 recordings (249 Carnatic and 108 Hindustani), including 168 Carnatic vocal stems. Actual pitch/audio archives are not mirrored in the static tree. The source tree contains 170 manual phrase annotation files.

Two original annotation files were retrieved: Aahir Bhairon (24 rows, blob 76583e83d3aa23dc950ec70668ec6b1ca1e282bd) and Bairagi (45 rows, blob c0d71a5ec788f9fbf69080aa4c963e97aa1d855a), performed by Ajoy Chakrabarty. Their unmodified bytes were checked against Git blob hashes and packaged separately for noncommercial research with attribution. Neither file is committed here. Both share a lead artist, so they cannot form an artist-disjoint train/test pair.

Source format https://mtg.github.io/saraga/organization.html documents flag 1 and 2; actual source files include flag 0. Preserve flag 0 as an undocumented value; do not assign a semantic class. A synthetic regression row covers it. Existing duration limits apply: select aligned excerpts of at most five minutes. A phrase string is not frame-level F0 or individual note timing. Do not invent these measurements.

## Acquisition and storage

Download official archives into a private folder outside any Git checkout. Preserve original archives, exact release IDs, source checksums, SHA-256, attribution, license and acquisition receipt. Verify integrity before extraction; review downloaded code without automatically executing it. Keep noncommercial and no-derivatives sources separate from commercial/public examples. See https://creativecommons.org/licenses/by-nc/4.0/ and the source-specific license. No manifest or checksum establishes legal permission. Avoid storing user credentials or VPN tokens.

Direct Zenodo HTTP/DNS downloads were unavailable in the current execution environment; no complete external audio archive or SargamBench release was retrieved. A separate local Python acquisition utility was supplied to the owner, with 26 pinned release file names and checksums, plan-only default, explicit authorization and NC opt-in, verified-file receipts, and mocked local tests. Its real network transfer is unverified. Sanidha and IDTAP remain access-dependent. This checkpoint does not claim authentic audio benchmark results, native complete corpus conversion, or clearance for public content.

Production release remains blocked by the existing policy. Only source code and documentation are added here.
