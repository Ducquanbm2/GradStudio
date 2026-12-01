# PA#3 Development Guidelines — GradStudio

## 1. Technology Stack and Project Structure

- **Frontend (`client/`):** React + Vite (JavaScript/JSX).
- **Routing:** `react-router-dom` using `BrowserRouter`. Every route specified in `FRONTEND.md` must open directly and survive browser reloads without breaking; unknown paths render a Not Found screen.
- **Styling:** Tailwind CSS (bundled locally into the build, no external CDN).
- **Forms:** `react-hook-form` for all main-flow forms (sign-in, chat messaging & booking requests, clash checks & booking creation, preview upload, photo selection, booking modifications / cancellations & photo delivery links, Admin accounts & system settings).
- **API Mock (`mock/`):** `mock/server.mjs` with seed data in `mock/data/`. Uses Node.js built-in modules only (`node:http`, `node:fs`...), running directly via `node mock/server.mjs` on port `PORT` (default `3001`), requiring no `npm install`. Fully supports all 4 `MOCK_MODE` modes: `normal`, `slow`, `error`, `empty`.
- **Proxy:** `client/vite.config.js` forwards `/api` to `http://localhost:3001` in both `server.proxy` and `preview.proxy`.
- **Contract (`docs/api/`):** `docs/api/README.md` and individual resource specification files (`docs/api/*.md`) serve as the single source of truth for all API requests and responses.
- **Frontend Directory Structure (`client/src/`):** Standard modular structure:
  - `pages/` (or `screens/`): Route view components corresponding to routes declared in `FRONTEND.md`.
  - `components/`: Reusable UI components (shells, navigation, form controls, modals, badges, icons).
  - `contexts/`: React context providers for shared state (`AuthContext` for user session and token management).
  - `hooks/`: Reusable custom hooks (e.g., `useAuth`, data fetching hooks).
  - `api/` (or `services/`): Centralized API client modules calling relative `/api/...` endpoints with headers and error handling.
  - `assets/`: Local static assets (images, SVGs) bundled directly without external CDN dependencies.
- **Language Conventions:**
  - **Code:** Use English for all source code (variables, functions, components, filenames), code comments, Git commit messages, branch names, and pull requests.
  - **Technical Documentation** Use Vietnamese for all technical documentation.  
  - **User Interface (UI Labels):** Use Vietnamese for all customer-facing and staff-facing text (navigation labels, headings, buttons, form placeholders, status badges, validation errors, and notifications), strictly matching the project brief and business fixtures.


## 2. Rules for Contract, API, and State Management

- **Contract before code:** Every endpoint must be documented and committed in `docs/api/` (and implemented in `mock/`) before any front-end commit that calls it.
- **Strict contract compliance:** Call only endpoints declared in `docs/api/` using relative paths `/api/...` (never `http://localhost:3001/...`). If an endpoint or schema is missing or inconsistent, **stop immediately and notify the user** rather than guessing or modifying the contract/mock.
- **No hard-coded business data:** Packages, conversations, booking schedules, staff assignments, and preview/final delivery photos must all come from the API. Do not hard-code mock business data into components.
- **Three mandatory data states:** Every screen fetching API data must explicitly handle `loading`, `error` (with a **Retry** button that reloads data without reloading the page), and `empty` (a clear empty-state message, never a blank area). Do not issue duplicate requests while waiting.
- **Authentication and Authorization:** Store the signed-in user and token in a single Auth Context, accessed via a custom hook. Every request after sign-in must attach `Authorization: Bearer <token>`. Signing out completely clears all authentication state. Protected routes redirect unauthenticated users to the sign-in screen and return to the intended route upon sign-in; unauthorized roles are turned away.
- **In-place updates:** After completing actions (sending messages, creating bookings, processing payments, updating statuses), update the UI directly from the API response without reloading the page.
- **Standardized forms:** Every input must have an associated visible `<label>`. Validate fields client-side according to contract limits before submission; display inline error messages adjacent to each field (accessible via keyboard/Tab navigation); map API `400` field-level errors to the corresponding inputs; retain entered input values upon error; disable the submit button during in-flight requests to prevent duplicate submissions; validate preview file types and size limits prior to upload.
- **Standardized API error shape:** Every API error response (`400`, `401`, `403`, `404`, `409`, `500`) adheres to a single unified JSON structure:
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Dữ liệu gửi lên không hợp lệ.",
      "fields": {
        "email": "Vui lòng nhập email hợp lệ."
      }
    }
  }
  ```
  - `error.code` (`string`): Upper snake_case identifier (e.g., `VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `SCHEDULE_CLASH`, `SELECTION_LIMIT_EXCEEDED`, `INTERNAL_ERROR`).
  - `error.message` (`string`): General user-facing message in Vietnamese, displayed directly to users.
  - `error.fields` (`object`): Key-value map (`{ <fieldName>: <errorMessage> }`) for field-level validation errors at HTTP `400` (allowing `react-hook-form` to map errors to input fields via `setError`). For errors without field specificity (`401`, `403`, `404`, `409`, `500`), `fields` is an empty object `{}`.
- **Essential HTTP error codes to handle:**
  - `400 Bad Request`: Payload validation errors, missing required fields, format mismatches, or file size/type violations. The frontend must extract `error.fields` and display inline errors adjacent to the corresponding input fields.
  - `401 Unauthorized`: Missing/invalid `Authorization: Bearer <token>`, or invalid login credentials (`INVALID_CREDENTIALS`). The frontend must clear authentication state from `AuthContext` and redirect unauthenticated users to the sign-in screen.
  - `403 Forbidden`: Authenticated user lacks permission for the endpoint (e.g., non-superadmin accessing Admin account management) or tries to access another user's resources. The frontend must display an access-denied state or redirect away.
  - `409 Conflict`: Business logic conflicts (schedule resource clash during booking creation/rescheduling, creating a booking before customer agreement, payments in invalid booking status, selecting photos beyond package limits, duplicate admin email, or re-confirming finished transactions). The frontend must display the explanation from `error.message` without refreshing the page.


## 3. Interface, Accessibility, and Business Consistency

- **Mobile-first & Responsive:** Fully functional at `360px`, `768px`, and `1280px` without horizontal scroll, truncated content, or clipped form/calendar labels.
- **Semantics and Accessibility:** Use proper landmark elements (`header`, `nav`, `main`, `footer`), exactly one `<h1>` per screen, continuous heading hierarchy, descriptive `alt` text for images, clear focus indicators, minimum font size of `16px`, and at least 4.5:1 text/button contrast. Standalone buttons and links must have a minimum tap target height of `44px` at `360px`. Use `<Link>`/`<a href>` for navigation and `<button>` for actions.
- **Consistent Business Fixtures:** Strictly adhere to GradStudio fixtures (Linh, Admin Thảo, make-up artist Mai, photographer Tuấn, Studio Room B, booking `GS-1024`, `Gói Tốt nghiệp Premium`, `1.800.000đ`, 30% deposit `540.000đ`, remainder `1.260.000đ`) and exact status names from the brief's Fix these list.
- **Explanations in words, not color alone:** Clash checks must state in words whether a clash exists, why (e.g., Mai is busy 08:00–12:00, so 09:00 clashes), and suggest alternative available time slots. Never promise to hold a slot before the 30% deposit is successfully paid.
- **Disabled buttons:** Disable buttons only when required by the business flow itself (e.g., `Tạo booking` before customer agreement), and always display the reason on screen.
- **Demo Accounts Quick Reference:** Seeded in `mock/data/seed.mjs` and declared in `docs/api/01-auth.md` / `FRONTEND.md`:

| Role | Display Name | E-mail / Username | Password | User ID | Demo Bearer Token |
|---|---|---|---|---|---|
| `customer` | Linh | `linh@gradstudio.test` | `linh-demo` | `u-linh` | `token-u-linh` |
| `admin` | Thảo | `thao@gradstudio.test` | `thao-demo` | `u-thao` | `token-u-thao` |
| `staff` | Mai (Make-up) | `mai@gradstudio.test` | `mai-demo` | `u-mai` | `token-u-mai` |
| `staff` | Tuấn (Chụp ảnh) | `tuan@gradstudio.test` | `tuan-demo` | `u-tuan` | `token-u-tuan` |
| `superadmin` | Quản trị viên cấp cao | `superadmin@gradstudio.test` | `superadmin-demo` | `u-superadmin` | `token-u-superadmin` |

*(Note: Role switching requires signing out and signing in with the designated demo account; quick role-switch shortcuts are strictly prohibited).*

- **Hard Business Invariants & Contract Rules:**
  - **Booking Creation Prerequisite:** Creating a booking (`POST /api/bookings`) requires the conversation to be in `Đã chốt lịch` with customer acceptance (`proposal.status === 'accepted'`). Attempting to create a booking prior to agreement returns `409 Conflict`.
  - **Slot Hold Policy:** Time slots and resources are never held before the 30% deposit is successfully paid (`depositAmount: 540.000đ` for `Gói Tốt nghiệp Premium`). A new booking starts at `Chờ cọc 30%`; staff jobs and calendar assignments are created only after deposit confirmation.
  - **Resource Clash Checks:** Rescheduling or creating a booking on overlapping staff or room schedules returns `409 Conflict` (e.g., Mai busy 08:00–12:00 on `2026-10-24`). Clash checks must explain conflicts in words and provide alternative available slots.
  - **Retouched Photo Selection Limit:** Customers can select photos for retouching (`PUT /api/bookings/:id/gallery/selection`) only up to the package limit (`editedPhotosLimit: 30` photos for `Gói Tốt nghiệp Premium`). Selecting more photos or preview IDs not belonging to the booking returns `400 Bad Request` or `409 Conflict`.
  - **Photo Delivery & Completion:** Marking a booking as received (`POST /api/bookings/:id/receive` to set status `Hoàn thành`) requires full payment (`paymentStatus === 'Đã thanh toán đủ'`) and an attached `finalLink` (set by Admin via `PATCH /api/bookings/:id/final-link`). Incomplete payment or missing link returns `409 Conflict`.
  - **Superadmin Scope Restriction:** Managing Admin accounts (`GET`/`POST /api/admin/accounts`) and updating system settings (`PUT /api/admin/settings`) are exclusively restricted to `superadmin`. Requests from any other role (including `admin`) return `403 Forbidden`.
  - **Data Scope & Ownership:** Customers can only access their own bookings, conversations, and notifications; staff can only access assigned jobs; unauthorized cross-user access returns `403 Forbidden`.


## 4. Strict Prohibitions (Never List)

- **Do NOT** edit `docs/api/` or `mock/` to accommodate front-end code. Any modification to `docs/api/` or `mock/` after front-end integration requires user approval and a documented entry in `## Changes` (date, change description, reason).
- **Do NOT** add other JavaScript frameworks (Next.js, Remix, etc.), **do NOT** install new dependencies without prior approval and documentation in `FRONTEND.md`, and **do NOT** load fonts or assets from external CDNs.
- **Do NOT** create demo links or buttons to quickly switch roles (switching roles requires signing out and signing in with the respective demo account).
- **Do NOT** use identifiable photos of real people without permission, **do NOT** use floating chat widgets that obscure content at `360px`, **do NOT** use `!important` or `overflow-x: hidden` to mask layout overflow, and **do NOT** create dead links or non-functional controls.
- **Do NOT** alter business test facts, **do NOT** squash multiple major milestones into a single commit, **do NOT** rewrite Git history, **do NOT** push to remote repositories unless explicitly instructed, **do NOT** commit real credentials or personal information, and **do NOT** report unverified test results.

- **Trường's task PRs:** Push the task branch and open/update its PR; another teammate must review and merge it. Do not merge these PRs yourself or enable auto-merge.

## 5. Protocol for Automatic Updates to `AI-LOG.md`

After completing every code or documentation task, the AI assistant **must automatically update `AI-LOG.md`**:

- Retain all existing **PA#2** log entries above untouched.
- Append new entries under the `## PA#3` heading.
- Record entries using the standard template:

```markdown
### YYYY-MM-DD — <Short Task Name>
Tool: <AI Tool Name>
Request: <Summary of prompt/instruction>
Kept: <Items satisfying requirements that were retained>
Changed: <Modifications made; if an error occurred, describe the fault, which verification step caught it (e.g., MOCK_MODE, mock log, direct route access, git diff -- docs/api mock, viewport widths 360/768/1280px) and how it was fixed; if no error, state the verification checks executed>
Rejected: <Approaches, code, or ideas discarded and reasons, or explicit statement of none discarded with checks performed>
```

- Avoid vague descriptions (e.g., "fixed API calls"); entries must be sufficiently specific to correspond with Git commits.
- **Git conflict avoidance & resolution for `AI-LOG.md`:**
  - All new log entries must be appended strictly at the end of the `## PA#3` section. Never insert new entries in the middle or overwrite previous log entries.
  - When encountering a Git merge conflict in `AI-LOG.md` between member branches (caused by concurrent log appends), always preserve all log entries from both branches arranged in chronological order; never discard, drop, or truncate either branch's logs.
- **Automatic Prompt Logging in `brief.md`:**
  - After every task, append the exact user prompt(s) used for PA#3 to the end of `brief.md` under a sequential `## Prompt N (<Short Title>)` heading, keeping `brief.md` focused strictly on PA#3 prompts.
  - When resolving Git merge conflicts in `brief.md`, preserve prompts from both branches in chronological order.


## 6. Commit and Verification Workflow

- Commit prior to issuing major assistant tasks so each AI modification yields a clean, isolated diff. Always review `git diff -- docs/api mock` after every assistant code modification.
- Run contract validation tests against a freshly started mock:
  - Terminal 1: `node mock/server.mjs`
  - Terminal 2: `node docs/PA#3/contract-check.mjs --base http://localhost:3001` (or `tools/contract-check.mjs`).
- In `client/`, run `npm run build` and `npx vite preview`. Open all routes declared in `FRONTEND.md` directly at `360px`, `768px`, and `1280px` with JavaScript enabled and external network blocked.
- Verify complete flows G1–G11 across all 4 roles and all 4 `MOCK_MODE` modes (`normal`, `slow`, `error`, `empty`).
- Verify rendered HTML (captured from DevTools post React mount) using W3C / Nu HTML Checker with 0 errors.
- Ensure `client/dist/` is rebuilt following the final change and all `node_modules/` directories are excluded when packaging the final submission.
