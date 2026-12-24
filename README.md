# AfterBuy

A single-user local purchase vault. Prices are in INR. Sample dates and purchases are fictional.

## Run

On Windows, double-click Start.cmd with uv or Python 3.14 installed. The first run downloads dependencies. Open http://127.0.0.1:8743 once Uvicorn reports startup. Stop with Ctrl+C. Alternatively run `docker compose up --build` from this folder. Use only one server at a time.

The dashboard starts with five examples. Select the profile circle to remove them, or set DEMO=0 before the first start. The SQLite file in data persists purchases, receipts, drafts and events. Keep this directory private and back it up with the server stopped. Files are not encrypted by the app.

## Try a claim

1. Open the Sony headphones. Enter "The left side stopped working" and prepare a draft.
2. Check the recorded warranty date and the actual terms. The date alone cannot establish eligibility.
3. Edit and approve. Approval saves the text. Open your email client, add the verified recipient and any invoice, then send yourself. Skip sending for sample data.
4. Mark as sent to schedule a reminder for three days later. Open Upcoming to snooze or close the claim. Closing preserves the draft in Claims.
5. Ask AfterBuy "What deadlines are coming up?" or "Show Sony". In local mode it matches keywords and uses templates.

Try Add purchase with example.txt. Text receipts and text-based PDFs up to 5 MB are supported. Only the first five pages are parsed. Check each field before saving. Local extraction expects labeled lines and ISO dates. Multiple items, scanned documents, and unsupported layouts require manual entry. Import trusted files only.

## Optional connections

Set environment variables before starting the server. Changing them requires restarting. No bundled secrets.

- OPENAI_API_KEY enables model calls. OPENAI_MODEL defaults to gpt-4.1-mini. With AI enabled, importing sends receipt text to OpenAI, including selected Gmail text. Questions and claims can send issue text, product details and MCP results including claim bodies. Use local mode for private records. Failed AI requests surface an error.
- For Gmail, enable Gmail API in your own Google Cloud project, configure the OAuth consent screen and desktop client, and save its JSON at data/client.json. Run `.venv\Scripts\python.exe gmail.py` on the host after installation and authorize the read-only scope in your browser. The local token is stored in data/token.json. Add purchase can then search recent subjects and import a selected plain text message or snippet. It does not sync automatically, download attachments or send mail. Revoke access in Google and remove the token to disconnect.
- Set AFTERBUY_PASSWORD for optional browser HTTP Basic authentication using any username. Keep the app on loopback. Other programs on your machine may access an unprotected server. This is not a multi-user deployment. Only give trusted MCP clients access.

## How it works

React → FastAPI → Python agent functions → MCP client → FastMCP tools → SQLite

- app.py owns writes and validates state transitions. The API is under /api/v1. Browse /docs for schemas. For writes include the header X-AfterBuy with value 1. Example PowerShell request

```powershell
Invoke-RestMethod http://127.0.0.1:8743/api/v1/ask -Method Post -Headers @{'X-AfterBuy'='1'} -ContentType application/json -Body '{"issue":"Show deadlines"}'
```

- agents.py coordinates receipt extraction, routing, resolution drafting and tool selection. The assistant selects an allowlisted tool. Claim drafting always checks coverage via MCP. The model cannot approve, send, change dates or run arbitrary tools.
- vault.py runs MCP in memory for the app. For external stdio clients set command to the absolute path of .venv/Scripts/python.exe and args to a one-element array containing the absolute path to vault.py. Tools are purchases, coverage(product_id), cases and reminders. Browser authentication does not apply to local stdio.
- A unique database index prevents concurrent open claims for one item. Transitions run under a write lock. The minute worker scans recorded dates and logs reminders within seven days, deduplicated by product, event type and date. Upcoming lists the next 30 days and outstanding follow-ups. These are in-app reminders only. No worker runs when the server is stopped. Past purchase deadlines drop off the schedule.
- Current limits include one local user, one currency, no live merchant policy checks, no background inbox polling, no automatic dispute submission and no remote notification service. Upload storage follows purchase creation in a second request. If it fails, check the saved purchase before retrying.

## Development

The compiled static site is bundled. To rebuild from ui run `npm ci` then `npx vite build`. From the project root install requirements.txt and pytest into a Python environment, then run `python -m pytest -q`. The test uses a temporary database and disables model calls.

Notices for bundled frontend dependencies are in third-party-notices/.
