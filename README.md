# CRM-Customer Relationship Management System

To share or install on another Windows PC, start with **RUN-ON-ANOTHER-PC.md**. It uses the included Docker Compose file and requires no separate Node.js installation.

A small CRM for the 20 fictional BIAI enquiries. It captures sender, phone, source, programme, status and original message; extracts details with Gemma; suggests an English, Banglish or Bangla reply; and displays New → Contacted → Interested → Paid → Lost.

## Open the installed demo

- Dashboard: http://localhost:8787
- Main workflow: http://localhost:5678/workflow/BIAICRMTask1Demo
- Optional Sheets workflow: http://localhost:5678/workflow/BIAICRMSheetsSync

The main workflow is imported and published in your local `n8n` Docker container. The local Sheets workflow is configured and published for the dashboard button. On a fresh install, configure the Sheets workflow before publishing it. Ollama was started from your installed executable and `gemma4:31b-cloud` was registered and tested. The local Ollama API forwards inference requests to Ollama's cloud service, which requires internet access and Ollama sign-in.

The dashboard is a dependency-free Node.js companion served on **127.0.0.1:8787**. Start it again with `./Start-CRM.ps1` in PowerShell, or `node server.cjs` from this folder. Keep its terminal running. Start Docker Desktop and the existing n8n container if stopped. Start the Ollama app if port 11434 is unavailable. Do not run a second dashboard process while one already owns port 8787.

## Use it

1. Choose a supplied sample or paste a fictional enquiry with any known sender metadata.
2. Click **Extract & draft reply**. Review and edit the programme, name, phone, queue, priority and reply.
3. Click **Save reviewed enquiry**. AI preview alone never saves a contact. Saving never sends a reply.
4. Open a pipeline card to see every message and draft. Select a stage and click **Update contact**. Only tick the follow-up checkbox after an actual human follow-up. Moving to Paid requires independent payment verification.
5. Use programme filtering or text search. The service queue keeps support, spam, job enquiries and other requests visible outside sales stages.
6. **Load all 20 samples with AI** runs the supplied samples sequentially. Already saved sample IDs are skipped. **AI snapshot** creates a manual summary of saved contacts; **Export JSON** downloads a backup.

Sample dates are in October 2026. A 48-hour overdue badge is calculated from the last actual contact, or the last received message when never contacted. Old sample enquiries will therefore appear overdue. Paid/Lost and spam are excluded. This is an on-screen reminder, not an email or WhatsApp notification.

## Main workflow: each node explained

| Node | What it does |
|---|---|
| AI preview request | Production POST webhook `/webhook/biai-crm-ai`; accepts the pasted message plus optional sender/source metadata, or `action: summary`. |
| Validate input and build prompt | Rejects empty/oversized input. Builds a low-temperature Gemma request. The prompt treats the message as untrusted data, uses metadata, and prohibits invented prices, dates, guarantees, accreditation and payment confirmations. For a snapshot, reads saved contacts and asks for a factual summary. |
| Valid request? | Routes valid requests to Ollama and invalid requests directly to an error response. |
| Ollama — Message a model | Native Ollama text/message node. Uses the local Ollama connection at `http://host.docker.internal:11434`, model `gemma4:31b-cloud`, dynamic system/user prompts and temperature, with thinking off. Raw output is kept for validation. Retries provider failures once, then passes errors to the validator. |
| Validate AI response | Normalizes native Ollama or Gemini output, then parses the JSON draft, verifies enum values and required text, preserves supplied sender metadata, and adds missing-phone/programme/support warnings. Bangla-script inputs receive replies in Bengali letters; Romanized Banglish also receives replies in Bengali letters; English receives English. Replies without Bengali letters are rejected for both Bangla and Banglish enquiries. Invalid model output becomes an explicit retryable error without saving. Summary responses are returned as text. |
| Return AI preview | Responds with the editable draft or a clear AI failure. |
| Return input error | Responds with the input validation error without invoking the model. |
| CRM state request | Production POST webhook `/webhook/biai-crm-state`; accepts `list`, `save`, and `update`. |
| Contact store and pipeline | Stores contacts and enquiry history in n8n workflow global static data. Normalizes phone digits, including Bangla digits and the +880 prefix. Matches contacts by phone; if absent, by sender name plus source; unnamed messages remain separate. Uses stable sample/event IDs to prevent duplicate saves. Stores programme, category, priority, timestamps, drafts and original messages. Restricts stages to the five required values and blocks Paid without payment verification. |
| Return CRM state | Returns the saved contact list and enquiry count to refresh the dashboard. |
| Read me first | Canvas documentation; does not execute. |

The dashboard/server contain no AI logic. `server.cjs` serves the page and samples and proxies two POST routes to n8n. All extraction, draft generation, routing, saving and stage validation happen inside the workflow. Browser content is escaped before rendering, including original messages and model output.

## How sample edge cases work

- Samples 1 and 12 share `01711000001`: one Rafi contact, two immutable enquiry entries. Re-imports do not reset stages.
- Missing phones are left empty and highlighted. Names and phone numbers are never fabricated.
- Generic questions about classes, add-ons, location, certificates and refund policies keep programme `unknown` until clarified.
- Samples 3, 10 and 18 are corporate training enquiries.
- Samples 7 and 16 are existing-customer support. A payment claim does not set Paid; an angry refund request gets high priority.
- Sample 11 is spam with no reply. Sample 20 goes to careers (`job`). Sample 13's free masterclass question goes to `other`.
- Samples 2 and 7 retain the Bangla original, with a Bangla-script reply draft. No message is automatically translated over the original.

## Sync to Google Sheets

Click **Sync to Google Sheets** in the dashboard to copy the current CRM contacts to the configured spreadsheet. The sync updates matching rows by `id` and adds new contacts. The dashboard shows a count when the workflow completes or an error if it fails.

1. Create a Google spreadsheet with a tab named **Contacts**.
2. Paste the header row from `sheets-headers.csv` into row 1. Set the phone column to **Plain text** so leading zeroes survive.
3. Open **BIAI CRM — Optional Google Sheets Sync (configure first)**.
4. In **Upsert Google Sheets by contact ID**, select your Google Sheets OAuth credential and replace `REPLACE_WITH_SPREADSHEET_ID` with your spreadsheet ID. Confirm the Contacts tab, automatic column mapping and matching column `id`.
5. Publish the Sheets workflow, open the dashboard, and click **Sync to Google Sheets**. With the supplied sample data, check for 19 rows and two history messages for Rafi. You can also execute the workflow manually from n8n.

| Sheets node | Purpose |
|---|---|
| Sync manually after setup | Starts a snapshot when you explicitly execute it. |
| Dashboard sync request | Accepts the dashboard's POST request through the published webhook. |
| Valid sync request? / Reject invalid sync request | Accepts a JSON request with `action: sync` and rejects other requests. |
| Read saved CRM contacts | Calls the main workflow's state webhook over the container's localhost. |
| One row per contact | Flattens contacts and serializes complete message history to `history_json`. |
| Any contacts to sync? | Skips the Google Sheets call when the CRM is empty. |
| Upsert Google Sheets by contact ID | Appends or updates by stable contact `id`. The portable export requires its own credential and spreadsheet setup. |
| Return sync result / Return sync failure | Reports the contact count or directs you to the failed workflow execution. |
| Setup required | Explains configuration on the canvas. |

Keep both workflows published when syncing from the dashboard. The CRM is the source of truth, and each sync can overwrite edits in matching spreadsheet rows.

## Files and validation

- `biai-crm.workflow.json`: portable main n8n workflow export.
- `google-sheets-sync.workflow.json`: optional Sheets workflow export, without credentials.
- `dashboard.html`, `server.cjs`, `Start-CRM.ps1`: local dashboard and launcher. Node 24 was used; no npm install needed.
- `sample-enquiries.csv`, `samples.json`: only the supplied fictional Task 1 data.
- `verification.json`: actual model results and end-to-end checks on the supplied data.
- `TODO.md`: project checklist and user setup items.
- `SUBMISSION-NOTE.md`, `DEMO-SCRIPT.md`: draft half-page note and presentation outline.

## Limits and next fixes

This is a **small local, single-operator demo**. n8n static data persists after successful production webhook executions in its configured database, not when testing nodes manually in the editor. It is not a transactional CRM database: concurrent operators can overwrite each other's static-data changes. Use serial saves/imports, back up with Export JSON, and migrate to an n8n Data Table or transactional database before real multi-user use. Do not re-import the initial workflow over a populated deployment without a backup. Preserve the n8n data volume when recreating its container.

The local demo webhooks have no additional authentication. The dashboard binds only to loopback, but your existing Docker n8n port is published on all interfaces. Do not publish these endpoints to the internet or enter real customer data. Shared hosting needs authentication, authorized server-side access, and transactional storage.

AI interpretation can vary, even with low temperature. Review every draft, particularly policies, Banglish phrasing and uncertain programmes. The cloud service may rate-limit or require sign-in; errors are shown and failed samples can be retried. Unknown programmes are intentional. This prototype drafts replies; it does not integrate WhatsApp/Facebook inboxes, send messages, verify payments, send scheduled reminders, or schedule weekly summaries. The AI snapshot is manually requested and includes the saved pipeline with historical sample dates, not a scheduled weekly report.

Technical references: [n8n static data](https://docs.n8n.io/code/cookbook/builtin/get-workflow-static-data/), [n8n CLI](https://docs.n8n.io/hosting/cli-commands/), [Ollama API](https://docs.ollama.com/api), [Ollama cloud](https://docs.ollama.com/cloud).

### Reply language update
Both Bangla-script and Romanized Banglish enquiries receive replies in Bengali letters. English enquiries receive English replies. The language field records the original enquiry language, not the reply script. Existing Banglish sample drafts were regenerated; see `banglish-verification.json`.

## Native AI nodes and optional Gemini

The active AI call now uses n8n’s native **Ollama → Message a model** node. The local connection contains only the Windows Ollama base URL, with no API key. On another n8n installation, create an Ollama credential with `http://host.docker.internal:11434` (for Docker Desktop), or import `ollama-connection.json`, and select it in the node. The workflow export references this local connection; it contains no secret.

The native **Gemini — Optional alternative (add credential)** node is preconfigured and completely disconnected, without any credential. It uses `models/gemini-3.8-flash`, the same dynamic system and user prompts, low temperature, a 4096-token output limit, no tools, raw output, and JSON mode for extraction only (plain text for snapshots). No requests have been sent to Gemini. Its API behavior is untested until you provide credentials. Free-tier availability and quotas depend on your Google AI Studio project; see [Google’s pricing](https://aistudio.google.com/docs/pricing).

To switch later:
1. Add your Google Gemini API credential to the Gemini node. Confirm the model is available to your account.
2. Disconnect `Valid request?` → `Ollama — Message a model` and `Ollama — Message a model` → `Validate AI response`.
3. Connect the TRUE output of `Valid request?` → Gemini → `Validate AI response`.
4. Publish and test an English, Bangla and Banglish enquiry plus the AI snapshot. Connect only one provider at a time.

Both providers use the same input/output validation and human review. Gemini uses Google AI API credentials, which are separate from Google Sheets OAuth credentials. Bengali-script replies for Bangla and Banglish enquiries are preserved.
