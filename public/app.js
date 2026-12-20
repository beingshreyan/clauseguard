const SAMPLE_INTERNSHIP = `OFFER LETTER — NEXUSBYTE TECHNOLOGY PRIVATE LIMITED

Dear Candidate,

We are pleased to offer you a three-month internship as a Junior Growth Associate at our Kolkata office. You will work Monday to Friday from 10:00 AM to 7:00 PM and may be asked to support campaigns on weekends. The stipend is ₹12,000 per month, payable after successful completion of the internship.

Your probation period is three months and is unpaid. If your performance is not satisfactory, the company may terminate the internship immediately without notice or compensation. On joining, you must sign a two-year employment bond of ₹1,50,000. If you leave before completing two years of employment, the full bond amount becomes payable to the company.

All ideas, designs, campaigns, photographs, code, and content created during or outside working hours belong exclusively to the company, including work created on your personal devices. The company may use your name, image, and work samples for promotion without additional consent.

You must give 90 days written notice before resigning. The company may change your role, reporting manager, work location, or stipend at its discretion. Travel expenses are reimbursed only if pre-approved in writing. This offer may be withdrawn at any time before joining.

The company also reserves the right to change internship duration without consulting you. You must keep all internal information confidential even after the internship ends. No separate written employment contract will be provided unless the company chooses to issue one.

Please sign and return the offer letter within 48 hours.`;

const SAMPLE_PG = `PG RENTAL AGREEMENT — SALT LAKE, KOLKATA

This agreement is made between the landlord and the tenant for occupancy of a shared room at 14/B Salt Lake Sector 2. Monthly rent is ₹11,500, payable by the 5th of every month. A security deposit of ₹23,000 is payable at move-in and is non-refundable under every circumstance, including move-out before the agreed term.

The landlord may revise rent at any time by giving seven days notice. The tenant may not sublet, host visitors, or use the room for online classes after 8:00 PM. Entry into the property after 8:00 PM attracts a ₹500 fine for each occasion. The gate may be locked without prior notice.

The tenant must pay a monthly maintenance charge of ₹1,200. The landlord is not responsible for water leakage, electrical faults, broken furniture, pest control, or any loss of personal property. No repair or maintenance request is required to be completed within a specific period.

The tenant must give 60 days written notice to vacate. The landlord may ask the tenant to leave immediately for any conduct considered inappropriate, without refund of rent or deposit. The tenant is responsible for all damages regardless of fault.

Agreement renews automatically every eleven months. Electricity is billed at ₹18 per unit, and cooking is prohibited in rooms. The tenant must obtain written permission before installing a fan, router, or personal appliance. Common-area use may be restricted at any time, and the landlord may introduce new charges without prior agreement.

Jurisdiction: Kolkata.`;

const elements = {
  auditPanel: document.getElementById("audit-panel"),
  resultsPanel: document.getElementById("results-panel"),
  textArea: document.getElementById("contract-text"),
  charCount: document.getElementById("char-count"),
  auditButton: document.getElementById("audit-btn"),
  formError: document.getElementById("form-error"),
  shareButton: document.getElementById("share-btn"),
  anotherButton: document.getElementById("another-btn"),
  copyEmailButton: document.getElementById("copy-email-btn"),
  toast: document.getElementById("toast"),
  riskGauge: document.getElementById("risk-gauge"),
  riskScore: document.getElementById("risk-score"),
  verdictBadge: document.getElementById("verdict-badge"),
  summary: document.getElementById("summary-text"),
  documentType: document.getElementById("document-type"),
  documentPreview: document.getElementById("document-preview"),
  clauseList: document.getElementById("clause-list"),
  emailText: document.getElementById("email-text")
};

let currentReport = null;
let currentText = "";
let currentDocType = "Internship Offer";
let currentReportId = "";
let toastTimer;

document.getElementById("sample-internship").addEventListener("click", () => {
  loadSample(SAMPLE_INTERNSHIP, "Internship Offer");
});

document.getElementById("sample-pg").addEventListener("click", () => {
  loadSample(SAMPLE_PG, "PG Lease Agreement");
});

elements.textArea.addEventListener("input", () => {
  elements.charCount.textContent = `${elements.textArea.value.length} characters`;
  elements.formError.textContent = "";
});

elements.auditButton.addEventListener("click", runAudit);
elements.shareButton.addEventListener("click", copyShareLink);
elements.copyEmailButton.addEventListener("click", copyEmail);
elements.anotherButton.addEventListener("click", resetAudit);

async function runAudit() {
  const text = elements.textArea.value.trim();
  const docType = getDocType();

  if (text.length < 20) {
    elements.formError.textContent = "Please paste at least 20 characters of contract text.";
    elements.textArea.focus();
    return;
  }

  setLoading(true);
  elements.formError.textContent = "";

  try {
    const response = await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, docType })
    });
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || "Audit failed.");
    }

    currentReportId = payload.id;
    currentReport = payload.report;
    currentText = text;
    currentDocType = docType;
    renderReport();
    history.replaceState(null, "", `/report/${payload.id}`);
  } catch (error) {
    elements.formError.textContent = error.message || "Audit failed. Please try again.";
  } finally {
    setLoading(false);
  }
}

async function loadSavedReport() {
  const match = window.location.pathname.match(/^\/report\/([^/]+)$/);
  if (!match) {
    return;
  }

  const id = match[1];
  elements.auditPanel.hidden = true;
  elements.resultsPanel.hidden = false;

  try {
    const response = await fetch(`/api/report/${encodeURIComponent(id)}`);
    const record = await response.json();

    if (!response.ok) {
      throw new Error(record.error || "Report not found.");
    }

    currentReportId = record.id;
    currentReport = record.report;
    currentText = record.originalText;
    currentDocType = record.docType;
    renderReport();
  } catch (error) {
    elements.resultsPanel.hidden = true;
    elements.auditPanel.hidden = false;
    elements.formError.textContent = error.message;
  }
}

function loadSample(text, docType) {
  elements.textArea.value = text;
  elements.charCount.textContent = `${text.length} characters`;
  const radio = document.querySelector(`input[name="doc-type"][value="${docType}"]`);
  if (radio) {
    radio.checked = true;
  }
  elements.formError.textContent = "";
  elements.textArea.focus();
  elements.textArea.scrollIntoView({ behavior: "smooth", block: "center" });
}

function getDocType() {
  return document.querySelector('input[name="doc-type"]:checked').value;
}

function setLoading(isLoading) {
  elements.auditButton.disabled = isLoading;
  elements.auditButton.classList.toggle("loading", isLoading);
}

function renderReport() {
  const report = currentReport;
  const score = report.risk_score;
  const gaugeColor = score <= 35 ? "var(--green)" : score <= 69 ? "var(--yellow)" : "var(--red)";

  elements.riskScore.textContent = score;
  elements.riskGauge.style.setProperty("--score", score);
  elements.riskGauge.style.setProperty("--gauge-color", gaugeColor);
  elements.riskGauge.setAttribute("aria-label", `Risk score ${score} out of 100`);
  elements.verdictBadge.textContent = report.verdict;
  elements.summary.textContent = report.summary;
  elements.documentType.textContent = currentDocType;
  elements.emailText.textContent = report.negotiation_email;

  renderDocumentPreview();
  renderClauses();

  elements.auditPanel.hidden = true;
  elements.resultsPanel.hidden = false;
  elements.resultsPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderDocumentPreview() {
  const clauses = currentReport.clauses;
  const ranges = [];

  clauses.forEach((clause) => {
    const start = currentText.toLowerCase().indexOf(clause.quote.toLowerCase());
    if (start >= 0) {
      ranges.push({
        start,
        end: start + clause.quote.length,
        severity: clause.severity
      });
    }
  });

  ranges.sort((a, b) => a.start - b.start);
  const merged = [];

  ranges.forEach((range) => {
    const prior = merged[merged.length - 1];
    if (prior && range.start <= prior.end) {
      if (severityRank(range.severity) < severityRank(prior.severity)) {
        prior.severity = range.severity;
      }
      prior.end = Math.max(prior.end, range.end);
    } else {
      merged.push({ ...range });
    }
  });

  const fragment = document.createDocumentFragment();
  let cursor = 0;

  merged.forEach((range) => {
    fragment.append(document.createTextNode(currentText.slice(cursor, range.start)));
    const mark = document.createElement("mark");
    mark.className = range.severity;
    mark.textContent = currentText.slice(range.start, range.end);
    fragment.append(mark);
    cursor = range.end;
  });

  fragment.append(document.createTextNode(currentText.slice(cursor)));
  elements.documentPreview.replaceChildren(fragment);
}

function renderClauses() {
  const fragment = document.createDocumentFragment();

  currentReport.clauses.forEach((clause) => {
    const card = document.createElement("article");
    card.className = `clause-card ${clause.severity}`;

    const top = document.createElement("div");
    top.className = "clause-top";
    const badge = document.createElement("span");
    badge.className = `severity ${clause.severity}`;
    badge.textContent = clause.severity;
    top.append(badge);

    const title = document.createElement("h3");
    title.textContent = clause.title;

    const quote = document.createElement("blockquote");
    quote.className = "clause-quote";
    quote.textContent = `“${clause.quote}”`;

    const explanation = document.createElement("p");
    explanation.className = "clause-body";
    explanation.textContent = clause.explanation;

    const suggestion = document.createElement("p");
    suggestion.className = "suggestion";
    const suggestionLabel = document.createElement("strong");
    suggestionLabel.textContent = "Negotiate: ";
    suggestion.append(suggestionLabel, document.createTextNode(clause.suggestion));

    card.append(top, title, quote, explanation, suggestion);
    fragment.append(card);
  });

  elements.clauseList.replaceChildren(fragment);
}

function severityRank(severity) {
  return severity === "red" ? 0 : severity === "yellow" ? 1 : 2;
}

async function copyShareLink() {
  const url = new URL(`/report/${currentReportId}`, window.location.origin).toString();
  await copyText(url, "Shareable link copied");
}

async function copyEmail() {
  await copyText(currentReport.negotiation_email, "Email copied");
}

async function copyText(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMessage);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    showToast(copied ? successMessage : "Copy failed — please select the text manually");
  }
}

function showToast(message) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2400);
}

function resetAudit() {
  currentReport = null;
  currentReportId = "";
  currentText = "";
  elements.textArea.value = "";
  elements.charCount.textContent = "0 characters";
  elements.formError.textContent = "";
  elements.resultsPanel.hidden = true;
  elements.auditPanel.hidden = false;
  history.replaceState(null, "", "/");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

loadSavedReport();
