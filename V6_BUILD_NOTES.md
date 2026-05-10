# The Longevity Kit — V6 Preview Build

## What V6 is building

V6 is a preview-ready pilot demo, not only a prettier UI. It is designed to show the full institutional product loop:

1. **Pilot Command Center** — one screen that explains the platform to M42, insurers, employers, and government partners.
2. **Citizen Action Loop** — one daily action, clear reason, verified reward, privacy boundary.
3. **Clinical Review Layer** — biomarker concerns move to a physician queue with approve/modify/decline lifecycle.
4. **Reward Infrastructure** — sponsor, amount, status, evidence, and data-sharing boundary for each reward row.
5. **Dr. Nour Safety Boundary** — context-aware mock coaching that routes urgent or clinical decisions away from autonomous AI.
6. **Persona Preview** — Mohammed, Reem, and subsidized workforce user to demonstrate equity and segmentation.

## New in V6

- Added `components/V6PreviewApp.tsx`.
- Root `app/page.tsx` now opens the V6 preview directly.
- Removed Anthropic SDK dependency from the preview API routes.
- Added mock API responses for `nour-chat` and `nour-analyse` so preview does not require an API key.
- Updated metadata to V6 Preview.
- Added a dedicated `preview` npm script.

## V6 priority

V6 is built for **preview, sales conversation, pilot demonstration, and design validation**.

V7 should move from mock preview to backend-connected pilot infrastructure:

- Auth
- Postgres schema
- Report upload + OCR
- Audit logs
- Consent layer
- Physician dashboard
- Reward verification service
- Fraud confidence score
- Partner reporting dashboard
