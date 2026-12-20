const MODEL = "@cf/meta/llama-3.1-8b-instruct";
const REPORT_TTL_SECONDS = 604800;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return corsResponse(null, 204);
    }

    if (url.pathname === "/api/audit" && request.method === "POST") {
      return handleAudit(request, env);
    }

    if (url.pathname.startsWith("/api/report/") && request.method === "GET") {
      const id = url.pathname.slice("/api/report/".length);
      return handleGetReport(id, env);
    }

    if (url.pathname.startsWith("/report/") && request.method === "GET") {
      const indexUrl = new URL("/", request.url);
      return env.ASSETS.fetch(new Request(indexUrl, request));
    }

    return env.ASSETS.fetch(request);
  }
};

async function handleAudit(request, env) {
  try {
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const docType = normalizeDocType(body.docType);

    if (text.length < 20) {
      return jsonResponse({ error: "Please paste at least 20 characters of contract text." }, 400);
    }

    const aiResult = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      messages: [
        { role: "system", content: buildSystemPrompt(docType) },
        { role: "user", content: text.slice(0, 6000) }
      ],
      max_tokens: 1800,
      temperature: 0.2
    });

    const rawResponse = typeof aiResult.response === "string"
      ? aiResult.response
      : JSON.stringify(aiResult.response);
    const report = normalizeReport(parseAiJson(rawResponse));
    const id = crypto.randomUUID().slice(0, 8);
    const record = {
      id,
      docType,
      originalText: text.slice(0, 6000),
      report,
      createdAt: new Date().toISOString()
    };

    await env.REPORTS.put(id, JSON.stringify(record), {
      expirationTtl: REPORT_TTL_SECONDS
    });

    return jsonResponse({ id, report });
  } catch (error) {
    console.error("ClauseGuard audit failed", error);
    return jsonResponse({ error: "Audit failed. Please try again." }, 500);
  }
}

async function handleGetReport(id, env) {
  if (!id || id.includes("/") || id.length > 64) {
    return jsonResponse({ error: "Invalid report ID." }, 400);
  }

  try {
    const data = await env.REPORTS.get(id);
    if (!data) {
      return jsonResponse({ error: "Report not found or expired." }, 404);
    }

    const record = JSON.parse(data);
    if (!record || typeof record !== "object" || !record.report) {
      throw new Error("Saved report was malformed");
    }

    return jsonResponse(record);
  } catch (error) {
    console.error("ClauseGuard report lookup failed", error);
    return jsonResponse({ error: "Report could not be loaded." }, 500);
  }
}

function buildSystemPrompt(docType) {
  return `You are ClauseGuard, an expert Indian legal-tech auditor protecting college students from predatory ${docType} terms.
Return ONLY valid JSON matching this exact shape:
{
  "risk_score": 0,
  "verdict": "Short 4-6 word verdict",
  "summary": "2 concise sentences",
  "clauses": [
    {
      "quote": "Exact short snippet from the text",
      "severity": "red" | "yellow" | "green",
      "title": "2-5 word clause title",
      "explanation": "Plain-English impact on the student",
      "suggestion": "What to negotiate instead"
    }
  ],
  "negotiation_email": "Polite, ready-to-send email asking to revise red/yellow clauses"
}
Rules:
- risk_score is an integer from 0 to 100.
- quote must be copied exactly from the supplied text and be under 25 words.
- Include 3 to 6 clauses, sorted red, yellow, then green.
- Use red for serious financial, legal, or safety risks, yellow for important caveats, and green for student-friendly terms.
- Be precise, practical, and concise.
- Output no markdown, code fences, prose, or commentary.`;
}

function parseAiJson(rawResponse) {
  const cleaned = rawResponse
    .replace(/```(?:json)?/gi, "")
    .trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("AI response did not contain JSON");
  }

  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

function normalizeReport(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid AI report");
  }

  const riskScore = Number(value.risk_score);
  const clauses = Array.isArray(value.clauses) ? value.clauses : [];
  const severityOrder = { red: 0, yellow: 1, green: 2 };

  const normalizedClauses = clauses
    .filter((clause) => clause && typeof clause === "object")
    .map((clause) => ({
      quote: stringValue(clause.quote),
      severity: ["red", "yellow", "green"].includes(clause.severity)
        ? clause.severity
        : "yellow",
      title: stringValue(clause.title),
      explanation: stringValue(clause.explanation),
      suggestion: stringValue(clause.suggestion)
    }))
    .filter((clause) => clause.quote && clause.title)
    .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  if (!Number.isFinite(riskScore) || normalizedClauses.length === 0) {
    throw new Error("AI report was incomplete");
  }

  return {
    risk_score: Math.max(0, Math.min(100, Math.round(riskScore))),
    verdict: stringValue(value.verdict) || "Review before signing",
    summary: stringValue(value.summary) || "This document needs a careful review.",
    clauses: normalizedClauses,
    negotiation_email: stringValue(value.negotiation_email)
  };
}

function normalizeDocType(value) {
  return value === "PG Lease Agreement"
    ? "PG Lease Agreement"
    : "Internship Offer";
}

function stringValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function corsResponse(body, status) {
  return new Response(body, {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
