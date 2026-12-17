# Security and privacy

Please report suspected vulnerabilities privately to the repository owner through GitHub's private vulnerability reporting if enabled, or a private owner contact. Do not post credentials, recordings or personal data in public issues.

## Studio threat model

- Studio uses locally decoded user-selected audio, local pitch processing, and local browser storage for trajectories and course progress. Microphone tracks are stopped at the end of a run. Explicit exports create local files. The classic app has separate optional score-sharing behavior.
- A restrictive Studio meta Content Security Policy blocks external connections and inline scripts. This is a page-level defense, not an HTTP response-header guarantee or isolation of other pages. Scripts and browser storage are shared by origin; other apps on the same GitHub Pages origin, browser extensions and a compromised browser are outside this protection. Do not store secrets or sensitive recordings on this origin.
- The paired audio benchmark uses explicit local-file authorization, bounded file and decoded-window sizes, an isolated analysis worker and no external network connections. SHA-256 fingerprints in explicitly exported reports can identify matching files and are not anonymization. Reference semantics/alignment are user-supplied. Clear discards the report and file selections; cancel invalidates pending decoding and terminates the active worker, though browser decoding may complete before it is discarded.
- JSON imports are bounded and validated; unsafe object keys, non-finite values and malformed annotations are rejected. User titles are rendered as text. Imported rights and Academy completion claims are not trusted. No public ranking is verified.
- CI checks the Studio regression tests, browser smoke tests, bounded content-policy gate and limited changed-file secret patterns. It does not certify absence of vulnerabilities or perform a complete historical secret scan. Any detected credential must be revoked and rotated, not just deleted.
- Do not add new third-party audio, charts, datasets or model weights until their relevant rights are independently documented. A manifest's completeness is not proof of permission. Production release remains blocked pending review of legacy classic charts. Current GitHub Pages is a preview, not legal clearance.

## Before release

Run both workflows; review the PR's exact head SHA and changed-file policy. Keep dependencies pinned and review updates; perform dependency and full-history secret audits as appropriate. Test actual mobile hardware and browser versions, privacy controls, and real recordings with consent. Require human review for external content, model licenses, and deployment changes. Configure branch protection/required checks and private security reporting in repository settings when available; the workflow files alone cannot enforce those settings.
