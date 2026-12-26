// The footer that links the eight projects together.
const HOME = "https://mohammed-ghanim-siddiqui.github.io/";
const SERIES = [
  ["glass-cut-planner", "Glass Cut Planner", "Cutting plans for glass orders", "green"],
  ["gate-ledger", "Gate Ledger", "Offline attendance tracking", "blue"],
  ["whatsapp-sender-guard", "WhatsApp Sender Guard", "Prevents duplicate messages", "clear"],
  ["order-intake-ai", "Order Intake AI", "Order extraction with source checking", "bronze"],
  ["solar-gap-finder", "Solar Gap Finder", "Separates plant faults from missing readings", "blue"],
  ["resume-evidence-match", "Resume Evidence Match", "Resume matching with evidence", "grey"],
  ["lead-audit-desk", "Lead Audit Desk", "Follow-up audit for sales leads", "frost"],
  ["safe-publish", "Safe Publish", "Website publishing with rollback", "bronze"],
];
const here = document.documentElement.dataset.repo;
const footer = document.createElement("footer");
footer.className = "series";
footer.innerHTML = `<div class="wrap"><h2>Related projects</h2><ul>${SERIES.map(
  ([id, name, text, tint]) => `<li><a style="--t:var(--${tint})" href="${HOME}${id}/"${id === here ? ' aria-current="page"' : ""}><b>${name}</b><span>${text}</span></a></li>`,
).join("")}</ul><p class="lead" style="margin:1.6rem 0 0">Built by <a href="https://github.com/MOHAMMED-GHANIM-SIDDIQUI">Mohammed Ghanim Siddiqui</a> with AI coding agents. The demo uses sample data. <a href="https://github.com/MOHAMMED-GHANIM-SIDDIQUI/${here}">View the code</a></p></div>`;
document.body.append(footer);
