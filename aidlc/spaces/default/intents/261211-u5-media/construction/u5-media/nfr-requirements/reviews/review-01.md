## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Verdict Dictated:** no
**Date:** 2026-12-12T05:16:44Z

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-u5-media/construction/u5-media/nfr-requirements/traceability.json > coverage NFR16 (N/A) | NFR16 (accessibility of the Media screen) is marked N/A with the reason "Unit service", but U5 builds the admin Media screen and its dialogs (BR2.4 in rules.md carries NFR16 as its source; tech-stack-decisions lists shadcn/ui and Playwright for this unit). The justification contradicts the unit's own scope, and no derived NFR holds the measurable target (axe serious errors = 0, keyboard use, dialog focus behaviour). | Replace N/A with a derived NFR16.x (for example in performance or a new usability section) that restates the target (axe serious/critical = 0, keyboard and dialog focus rules as in BR2.4) and trace NFR16 to it. Otherwise rewrite the N/A reason so it is true for this unit. | New |
| R-02 | Major | construction/u5-media/nfr-requirements/performance-requirements.md > NFR13.2 and scalability-requirements.md > NFR9.1/NFR9.2 | The memory-safety target is not measurable or reconciled. 40 million pixels decoded is roughly 160 MB per image in RGBA, so 2 concurrent images plus resize buffers can reach several hundred MB, yet no memory limit for the API container is stated and "không làm cạn bộ nhớ" has no number. The 448 MB RustFS and Umami budget (NFR9.1) does not cover the API. The third image "chờ hàng đợi hoặc bị từ chối" is left undecided, and the NFR13.1 p95 5 s target is measured "một ảnh một lúc", so latency under 2 concurrent images is undefined. | State the API container memory ceiling and the peak working-set estimate for 2 x 40 MP, and add a test pass criterion (for example no OOM and RSS below X MB). Pick one behaviour for the third image (queue with a timeout, or reject with a named error code). State whether the 5 s p95 applies under 2 concurrent uploads. | New |
| R-03 | Minor | construction/u5-media/nfr-requirements/*.md > derived ID scheme | Derived IDs are inconsistent. NFR13 (image-decoding safety) is used as a prefix for unrelated topics: capacity (13.4), pagination (13.5, sourced to C6), outage behaviour (13.6/13.7), orphan consistency (13.8), backup (13.9) and observability (13.10-13.13). NFR13.3 exists only as an inline mention in the "Tài nguyên" paragraph of performance-requirements.md and is not in any table. Rows NFR6.7, NFR13.10-13.13 are not tied to a requirement that says they belong to NFR13. | Give NFR13.3 its own table row, and move non-NFR13 items to the fitting parent (pagination to a scalability ID, outage and backup to NFR12 or a new ID). Keep the IDs in traceability.json in step. | New |
| R-04 | Minor | construction/u5-media/nfr-requirements/performance-requirements.md > NFR2.1; reliability-requirements.md > NFR13.6 | NFR2.1 (10 s publish) is traced only to the "ghi ảnh bìa" path and has no measurement point for the cache-revalidation call failing (BR4.3 says a refresh failure must not break the save). It also does not say how the 10 s relates to the long-lived image Cache-Control in NFR13.3. No real contradiction with the 5 s processing target (different operations), but the cache-busting mechanism is unspecified. | Add one line that the cover reference (not the image bytes) is what is refreshed within 10 s, and that long-lived caching is safe because image IDs are immutable. | New |
| R-05 | Minor | construction/u5-media/nfr-requirements/scalability-requirements.md > NFR13.4 | The capacity target (200 images, 200 MB) is an assumption with no threshold link: the 80% volume alert (NFR13.12) is not tied to a volume size, so it cannot be evaluated. | Record the volume size or quota the 80% refers to, or mark it TBD with an owner. | New |
| R-06 | Minor | construction/u5-media/nfr-requirements/security-requirements.md > NFR6.4, NFR15.1 | Compliance with project rules was checked: no AWS service is proposed (AWSSDK.S3 is used only as a generic S3 client), no published ports (NFR6.4), and no secrets in the repo (NFR6.3). However, CSP `img-src` and the media hostname choice are left open (tech-stack-decisions "Mở"), so NFR15.1 cannot be verified until Infrastructure Design decides it. | Keep the open item tracked and make it an explicit input to Infrastructure Design. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Manual ID cross-check (traceability.json vs requirement tables) | All inception NFR2, 6, 9, 12, 13, 14, 15 resolve to existing derived IDs; NFR13.3 resolves only to an inline mention; NFR16 is N/A | Matches the findings above. No validation tool was run for this advisory pass. |

### Summary

The targets are mostly numeric, and no AWS, port or secret rule is broken. The two Major items are the weakly justified NFR16 N/A, which U5's own Media screen contradicts, and the memory-safety target with no stated memory ceiling or defined concurrent behaviour. With two Major findings the verdict stays READY, but the human should weigh both before approving.
