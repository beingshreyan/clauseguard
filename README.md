# ClauseGuard

ClauseGuard is a red-flag auditor built for **college students in Kolkata** who are signing PG leases and internship offers. It turns dense legal language into a clear risk score, plain-English clause explanations, highlighted document excerpts, and a ready-to-send negotiation email.

## Live demo flow

1. Open the application and choose **Internship Offer** or **PG Lease Agreement**.
2. Paste your document, or use one of the realistic one-click samples.
3. Select **Audit Contract**. Workers AI analyzes the text and returns a structured report.
4. Review the risk gauge, highlighted preview, sorted clause cards, and negotiation email.
5. Copy the shareable `/report/:id` link. Reports remain available through KV for seven days.

## Architecture

- **Cloudflare Worker:** `src/index.js` serves API routes and delegates static assets to the `ASSETS` binding.
- **Static frontend:** `public/` contains plain HTML5, CSS3, and Vanilla JavaScript with no frontend framework.
- **Cloudflare Workers AI:** `@cf/meta/llama-3.1-8b-instruct` produces the structured audit report.
- **Cloudflare KV:** The `REPORTS` namespace stores report records with a seven-day TTL.
- **Shareable reports:** `GET /report/*` serves the frontend, while `GET /api/report/:id` loads the saved record.

## Local development

```bash
npm install
npx wrangler login
npx wrangler kv namespace create REPORTS
```

Replace `REPLACE_WITH_KV_ID` in `wrangler.toml` with the namespace ID returned by Wrangler. Then run:

```bash
npm run dev
```

Workers AI and KV bindings are available through Wrangler when the project is configured for your Cloudflare account.

## Deployment

```bash
npm run deploy
```

Deploy from the repository root after configuring the `REPORTS` KV namespace ID.

## Tools used

- GitHub Copilot
- Cloudflare Workers AI
