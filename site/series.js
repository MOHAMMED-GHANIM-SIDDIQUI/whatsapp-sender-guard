// The footer that links the eight projects together.
const HOME = "https://mohammed-ghanim-siddiqui.github.io/";
const SERIES = [
  ["glass-cut-planner", "Glass cut planner", "Cut an order with less waste", "green"],
  ["gate-ledger", "Gate ledger", "Attendance on a broken network", "blue"],
  ["whatsapp-sender-guard", "WhatsApp sender guard", "Never message anyone twice", "clear"],
  ["order-intake-ai", "Order intake AI", "Every value traced to its source", "bronze"],
  ["solar-gap-finder", "Solar gap finder", "A missing reading is not zero", "blue"],
  ["resume-evidence-match", "Resume evidence match", "Every score shows its proof", "grey"],
  ["lead-audit-desk", "Lead audit desk", "60,000 leads, checked in seconds", "frost"],
  ["safe-publish", "Safe publish", "No half-finished releases", "bronze"],
];
const here = document.documentElement.dataset.repo;
const footer = document.createElement("footer");
footer.className = "series";
footer.innerHTML = `<div class="wrap"><h2>More from this series</h2><ul>${SERIES.map(
  ([id, name, text, tint]) => `<li><a style="--t:var(--${tint})" href="${HOME}${id}/"${id === here ? ' aria-current="page"' : ""}><b>${name}</b><span>${text}</span></a></li>`,
).join("")}</ul><p class="lead" style="margin:1.6rem 0 0">Built by <a href="https://github.com/MOHAMMED-GHANIM-SIDDIQUI">Mohammed Ghanim Siddiqui</a>, forward deployed AI engineer, with AI coding agents. The data is made up. <a href="https://github.com/MOHAMMED-GHANIM-SIDDIQUI/${here}">Read the code</a></p></div>`;
document.body.append(footer);
