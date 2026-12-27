import { scoreRisk } from "./score.ts";
import type { Answer, Match, Product, Source } from "./types.ts";

export const HOST_ID = "willitbrick-card";

const VALUE_TEXT = {
  worksOffline: { yes: "Yes", partly: "Partly", no: "No", unknown: "Unknown" },
  accountRequired: { yes: "Yes", no: "No", unknown: "Unknown" },
  subscription: { no: "No", optional: "Optional", required: "Yes", unknown: "Unknown" },
  afterShutdown: { most: "Most functions", some: "Some functions", none: "Nothing useful", unknown: "Unknown" },
} as const;

const CSS = `
:host { all: initial; }
.card {
  --bg: #ffffff; --fg: #1b1f24; --muted: #59636e; --line: #dfe3e8; --link: #0a5bc4;
  --low: #1a7f37; --medium: #955800; --high: #c4232b; --unknown: #59636e;
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483000; box-sizing: border-box;
  width: min(340px, calc(100vw - 32px)); max-height: min(480px, calc(100vh - 32px));
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--bg); color: var(--fg); border: 1px solid var(--line); border-radius: 12px;
  box-shadow: 0 8px 28px rgb(0 0 0 / 0.2);
  font: 13px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; text-align: left;
}
.card.left { right: auto; left: 16px; }
@media (prefers-color-scheme: dark) {
  .card {
    --bg: #1c2026; --fg: #eceff3; --muted: #a3adb8; --line: #363d46; --link: #82b8ff;
    --low: #57c274; --medium: #e5a742; --high: #ff8182; --unknown: #a3adb8;
  }
}
header { display: flex; gap: 8px; align-items: flex-start; padding: 9px 6px 8px 14px; border-bottom: 1px solid var(--line); }
.heading { flex: 1; min-width: 0; }
.app { color: var(--muted); font-size: 11px; }
h2 { margin: 1px 0 0; font-size: 14px; line-height: 1.3; font-weight: 650; }
button {
  all: unset; box-sizing: border-box; flex: none; width: 32px; height: 32px; border-radius: 8px;
  display: grid; place-items: center; font-size: 20px; line-height: 1; color: var(--muted); cursor: pointer;
}
button:hover { background: var(--line); color: var(--fg); }
button:focus-visible, a:focus-visible, summary:focus-visible { outline: 2px solid var(--link); outline-offset: 1px; }
.body { overflow-y: auto; overscroll-behavior: contain; padding: 0 14px 12px; }
.risk { margin: 8px 0 0; font-size: 16px; font-weight: 700; }
.risk[data-risk="Low"] { color: var(--low); } .risk[data-risk="Medium"] { color: var(--medium); }
.risk[data-risk="High"] { color: var(--high); } .risk[data-risk="Unknown"] { color: var(--unknown); }
.note { margin: 0; color: var(--muted); }
.rows { margin: 6px 0; }
details { border-top: 1px solid var(--line); }
summary { display: flex; gap: 10px; align-items: baseline; padding: 5px 0; cursor: pointer; list-style: none; }
summary::-webkit-details-marker { display: none; }
summary::after { content: "+"; width: 9px; color: var(--muted); text-align: center; }
details[open] summary::after { content: "\\2212"; }
.question { flex: 1; color: var(--muted); }
summary:hover .question { color: var(--fg); }
.value { font-weight: 650; text-align: right; }
.more { padding: 0 19px 9px 0; }
.tag { display: inline-block; margin-bottom: 3px; padding: 0 5px; border: 1px solid var(--line); border-radius: 4px; color: var(--muted); font-size: 11px; font-weight: 400; }
.source { color: var(--muted); font-size: 11.5px; margin-top: 2px; }
a { color: var(--link); text-decoration: underline; text-underline-offset: 2px; }
.possible { margin: 12px 0 6px; } ul { margin: 0 0 8px; padding-left: 18px; }
`;

function el(tag: string, className = "", ...children: (Node | string)[]): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function sourceLink(source: Source): HTMLElement {
  const link = el("a", "", source.scope ? `${source.publisher} (${source.scope})` : source.publisher) as HTMLAnchorElement;
  link.href = source.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.title = source.title;
  return link;
}

/** One line with the answer. Opening it shows the explanation, source and date. */
function row(question: string, value: string, answer: Answer): HTMLElement {
  const more = el("div", "more");
  if (answer.basis === "inferred") {
    more.append(el("div", "tag", "Inferred: the company has not said this"));
  }
  const sources = el("div", "source", answer.basis === "none" ? "Checked: " : "Source: ");
  answer.sources.forEach((source, i) => sources.append(i > 0 ? ", " : "", sourceLink(source)));
  sources.append(` · last verified ${formatDate(answer.lastVerified)}`);
  more.append(el("div", "", answer.summary), sources);

  const shown = answer.basis === "inferred" ? `${value}*` : value;
  return el("details", "row", el("summary", "", el("span", "question", question), el("span", "value", shown)), more);
}

function exactBody(product: Product, today: Date): HTMLElement {
  const a = product.answers;
  const risk = scoreRisk(a, today);
  const riskLine = el("p", "risk", risk === "Unknown" ? "Risk unknown" : `${risk} risk`);
  riskLine.dataset.risk = risk;

  let support = "Unknown";
  if (a.supportEnd.value === "date" && a.supportEnd.date) {
    const day = formatDate(a.supportEnd.date);
    const ended = a.supportEnd.date < today.toISOString().slice(0, 10);
    support = ended ? `Ended ${day}` : a.supportEnd.atLeast ? `${day} or later` : day;
  }

  return el("div", "body", riskLine,
    el("p", "note", "If the company shuts down its servers. Open an answer for its source."),
    el("div", "rows",
      row("Works without internet?", VALUE_TEXT.worksOffline[a.worksOffline.value], a.worksOffline),
      row("App or account required?", VALUE_TEXT.accountRequired[a.accountRequired.value], a.accountRequired),
      row("Subscription needed?", VALUE_TEXT.subscription[a.subscription.value], a.subscription),
      row("Official support ends", support, a.supportEnd),
      row("What works after a shutdown?", VALUE_TEXT.afterShutdown[a.afterShutdown.value], a.afterShutdown)),
    el("p", "note source", "* Inferred from how it works offline."));
}

function possibleBody(products: Product[]): HTMLElement {
  return el("div", "body",
    el("p", "possible", "This listing may be, or include:"),
    el("ul", "", ...products.map((p) => el("li", "", p.name))),
    el("p", "note", "The exact model is not certain, so there is no score. Check the model number with the seller."));
}

export function removeCard(): void {
  document.getElementById(HOST_ID)?.remove();
}

export function showCard(match: Match, today: Date, onClose: () => void): void {
  removeCard();
  const host = document.createElement("div");
  host.id = HOST_ID;
  const root = host.attachShadow({ mode: "open" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  root.adoptedStyleSheets = [sheet];

  const close = el("button", "", "×") as HTMLButtonElement;
  close.type = "button";
  close.setAttribute("aria-label", "Close WillItBrick");
  const dismiss = () => {
    host.remove();
    onClose();
  };
  close.addEventListener("click", dismiss);

  // Amazon keeps its buy box on the right, and Flipkart keeps its buy buttons on the left.
  const name = match.kind === "exact" ? match.product.name : "Possible match";
  const card = el("section", location.hostname.includes("amazon") ? "card left" : "card",
    el("header", "", el("div", "heading", el("div", "app", "WillItBrick"), el("h2", "", name)), close),
    match.kind === "exact" ? exactBody(match.product, today) : possibleBody(match.products));
  card.setAttribute("role", "complementary");
  card.setAttribute("aria-label", "WillItBrick");
  card.addEventListener("keydown", (event) => {
    if (event.key === "Escape") dismiss();
  });
  root.append(card);
  document.documentElement.append(host);
}
