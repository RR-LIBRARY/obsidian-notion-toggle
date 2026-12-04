"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  ANSWER_LINE: () => ANSWER_LINE,
  CALLOUT_TYPES: () => CALLOUT_TYPES,
  EMPTY_ANSWER_LINE: () => EMPTY_ANSWER_LINE,
  EMPTY_MATCH_ROW: () => EMPTY_MATCH_ROW,
  MATCH_ROW: () => MATCH_ROW,
  MATCH_SEPARATOR: () => MATCH_SEPARATOR,
  MCQ_EMPTY_OPTION: () => MCQ_EMPTY_OPTION,
  MCQ_OPTION: () => MCQ_OPTION,
  NUMBERED_HEADER: () => NUMBERED_HEADER,
  NUMBERED_SUMMARY: () => NUMBERED_SUMMARY,
  QUIZ_FILTER_OPTIONS: () => QUIZ_FILTER_OPTIONS,
  TOGGLE_COLORS: () => TOGGLE_COLORS,
  TRAFFIC_CYCLE: () => TRAFFIC_CYCLE,
  buildMatchBlock: () => buildMatchBlock,
  buildMcqBlock: () => buildMcqBlock,
  calloutForColor: () => calloutForColor,
  convertCalloutsToDetails: () => convertCalloutsToDetails,
  convertDetailsToCallouts: () => convertDetailsToCallouts,
  default: () => NotionTogglePlugin,
  midLineEnterInsert: () => midLineEnterInsert,
  newTogglePlan: () => newTogglePlan,
  nextMatchRow: () => nextMatchRow,
  nextToggleNumber: () => nextToggleNumber,
  planBackspace: () => planBackspace,
  planEnter: () => planEnter,
  questionBlockPlan: () => questionBlockPlan,
  renumberToggles: () => renumberToggles,
  toggleOptionCheckbox: () => toggleOptionCheckbox,
  wrapSelectionMarkdown: () => wrapSelectionMarkdown
});
module.exports = __toCommonJS(main_exports);
var import_obsidian26 = require("obsidian");
var import_state3 = require("@codemirror/state");
var import_view3 = require("@codemirror/view");

// src/typed-links.ts
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
var linked = import_state.Annotation.define();
var word = /[\p{L}\p{N}\p{M}_]/u;
var escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function planTypedLinks(text, edits, notes, current, target) {
  var _a, _b, _c;
  const locks = [];
  const protectedText = /(?:^---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)(?:\r?\n|$))|(?:^[ \t]{0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t]{0,3}\1[^\n]*(?:\n|$)|$(?![\s\S])))|(?:`+[^`\n]*`+)|(?:!?\[\[[^\n]*?(?:\]\]|$))|(?:!?\[[^\]\n]*\]\([^\n)]*\))|(?:https?:\/\/\S+)|(?:<[^>\n]*>)/gm;
  for (const m of text.matchAll(protectedText))
    locks.push({ from: m.index, to: m.index + m[0].length });
  const names = /* @__PURE__ */ new Map();
  for (const note of notes) {
    if (note.basename.length < 3 || /[\[\]|#^]/.test(note.basename))
      continue;
    const key = note.basename.toLocaleLowerCase();
    names.set(key, [...(_a = names.get(key)) != null ? _a : [], note]);
  }
  const changes = [];
  for (const candidates of [...names.values()].sort((a, b) => {
    var _a2, _b2, _c2, _d;
    return ((_b2 = (_a2 = b[0]) == null ? void 0 : _a2.basename.length) != null ? _b2 : 0) - ((_d = (_c2 = a[0]) == null ? void 0 : _c2.basename.length) != null ? _d : 0);
  })) {
    const note = candidates[0];
    if (!note || candidates.length !== 1 || note.path === current)
      continue;
    const re = new RegExp(escape(note.basename), "giu");
    for (const edit of edits) {
      const start = Math.max(0, edit.from - note.basename.length);
      const end = Math.min(text.length, edit.to + note.basename.length);
      for (const m of text.slice(start, end).matchAll(re)) {
        const from = start + m.index, to = from + m[0].length;
        if (to <= edit.from || from >= edit.to)
          continue;
        if (from > 0 && word.test((_b = text[from - 1]) != null ? _b : "") || word.test((_c = text[to]) != null ? _c : ""))
          continue;
        if (locks.some((r) => from < r.to && to > r.from) || changes.some((r) => from < r.to && to > r.from))
          continue;
        const link = target(note);
        changes.push({ from, to, insert: link === m[0] ? `[[${link}]]` : `[[${link}|${m[0]}]]` });
      }
    }
  }
  return changes.sort((a, b) => a.from - b.from);
}
function typedLinkExtension(host) {
  return import_view.ViewPlugin.fromClass(class {
    constructor(view) {
      this.view = view;
      this.pending = [];
    }
    update(update) {
      if (!update.docChanged)
        return;
      clearTimeout(this.timer);
      if (!host.enabled() || update.transactions.some((tr) => tr.annotation(linked) || tr.isUserEvent("undo") || tr.isUserEvent("redo"))) {
        this.pending = [];
        return;
      }
      this.pending = this.pending.map((r) => ({ from: update.changes.mapPos(r.from, -1), to: update.changes.mapPos(r.to, 1) }));
      const typed = update.transactions.some((tr) => tr.isUserEvent("input.type") || tr.isUserEvent("input.paste"));
      if (!typed) {
        this.pending = [];
        return;
      }
      update.changes.iterChanges((_a, _b, from, to) => {
        if (to > from)
          this.pending.push({ from, to });
      });
      this.timer = setTimeout(() => this.flush(), 500);
    }
    flush() {
      const destroyed = this.view.destroyed;
      if (!host.enabled() || destroyed) {
        this.pending = [];
        return;
      }
      if (this.view.composing) {
        this.timer = setTimeout(() => this.flush(), 200);
        return;
      }
      const source = host.currentPath(this.view);
      if (!source) {
        this.pending = [];
        return;
      }
      const changes = planTypedLinks(this.view.state.doc.toString(), this.pending, host.notes(), source, (note) => host.target(note, source));
      this.pending = [];
      if (changes.length)
        this.view.dispatch({ changes, annotations: linked.of(true), userEvent: "input.autolink" });
    }
    destroy() {
      clearTimeout(this.timer);
      this.pending = [];
    }
  });
}

// src/notion-writing.ts
var import_obsidian4 = require("obsidian");

// src/clean-toggles-view.ts
var import_state2 = require("@codemirror/state");
var import_view2 = require("@codemirror/view");

// src/toggle-review.ts
function parseToggleNumbers(input) {
  var _a;
  if (!input.trim())
    return [];
  const ranges = [];
  for (const part of input.replace(/[–—]/g, "-").split(",")) {
    const m = part.trim().match(/^(?:Q\s*)?(\d+)(?:\s*-\s*(?:Q\s*)?(\d+))?$/i);
    if (!m)
      return null;
    const a = Number(m[1]), b = Number((_a = m[2]) != null ? _a : m[1]);
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < a)
      return null;
    ranges.push([a, b]);
  }
  return ranges;
}
function titleNumber(title) {
  const m = title.trim().replace(/^\*\*|\*\*$/g, "").match(/^(?:Q(?:uestion)?\s*#?\s*)?(\d+)(?:[.)、:：\s]|$)/i);
  return m ? Number(m[1]) : void 0;
}
function sourceLinesOutsideFences(text) {
  var _a, _b, _c;
  const lines = text.split("\n");
  const visible = [];
  let fence;
  for (let i = 0; i < lines.length; i++) {
    const line = (_a = lines[i]) != null ? _a : "";
    const prefix = line.match(/^\s*((?:>\s*)*)/);
    const depth = ((_b = prefix == null ? void 0 : prefix[1].match(/>/g)) != null ? _b : []).length;
    if (fence && depth < fence.depth)
      fence = void 0;
    const plain2 = line.slice((_c = prefix == null ? void 0 : prefix[0].length) != null ? _c : 0);
    const marker2 = plain2.match(/^(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker2 && marker2[1][0] === fence.char && marker2[1].length >= fence.length && !marker2[2].trim() && depth === fence.depth)
        fence = void 0;
      continue;
    }
    if (marker2) {
      fence = { char: marker2[1][0], length: marker2[1].length, depth };
      continue;
    }
    if (depth === 0 && /^(?: {4}|\t)/.test(line))
      continue;
    visible.push(i);
  }
  return visible;
}
function sourceToggleHeaders(text) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
  const lines = text.split("\n"), headers = [];
  const visible = new Set(sourceLinesOutsideFences(text));
  for (let i = 0; i < lines.length; i++) {
    if (!visible.has(i))
      continue;
    const line = (_a = lines[i]) != null ? _a : "";
    const callout = line.match(/^\s*(?:>\s*)+\[!([^\]]+)\]([+-])(.*)$/);
    const details = line.match(/<details\b[^>]*>/i);
    if (!callout && !details)
      continue;
    const title = (_f = (_e = (_b = callout == null ? void 0 : callout[3]) == null ? void 0 : _b.trim()) != null ? _e : (_d = (_c = lines.slice(i).join("\n").match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)) == null ? void 0 : _c[1]) == null ? void 0 : _d.replace(/<[^>]+>/g, "").trim()) != null ? _f : "";
    const ordinal = headers.length + 1;
    headers.push({ line: i, ordinal, number: (_g = titleNumber(title)) != null ? _g : ordinal, title, kind: (_j = (_i = callout == null ? void 0 : callout[1]) != null ? _i : (_h = details == null ? void 0 : details[0].match(/data-callout=["']([^"']+)["']/i)) == null ? void 0 : _h[1]) != null ? _j : "details", text: line, details: !!details });
  }
  return headers;
}
function gradeNumberEdits(text, numbers, grade) {
  const ranges = parseToggleNumbers(numbers);
  if (!(ranges == null ? void 0 : ranges.length))
    return [];
  return sourceToggleHeaders(text).filter((h) => ranges.some(([a, b]) => h.number >= a && h.number <= b)).map((h) => ({
    line: h.line,
    text: h.details ? h.text.replace(/<details\b[^>]*>/i, (tag) => tag.replace(/\sdata-callout=(?:"[^"]*"|'[^']*')/gi, "").replace(/>$/, ` data-callout="recall-${grade}">`)) : h.text.replace(/\[![^\]]+\]/, `[!recall-${grade}]`)
  })).filter((edit) => text.split("\n")[edit.line] !== edit.text);
}
function applyGradeEdits(editor, edits) {
  if (!edits.length)
    return;
  editor.transaction({ changes: edits.map((e) => ({ from: { line: e.line, ch: 0 }, to: { line: e.line, ch: editor.getLine(e.line).length }, text: e.text })) });
}

// src/editor-blocks.ts
function convertDetailsToCallouts(doc, calloutType2, collapsed, boldSummary) {
  const defaultFold = collapsed ? "-" : "+";
  const detailsRegex = /<details(\s[^>]*)?>\s*<summary>((?:(?!<details[\s>])[\s\S])*?)<\/summary>((?:(?!<details[\s>])[\s\S])*?)<\/details>/g;
  const convertOne = (_match, attrs, summaryRaw, bodyRaw) => {
    const fold = /(^|\s)open(\s|=|$)/i.test(attrs != null ? attrs : "") ? "+" : defaultFold;
    const summary = cleanInlineHtml(summaryRaw).trim();
    const title = boldSummary && !summary.startsWith("**") ? `**${summary}**` : summary;
    const bodyText = bodyRaw.trim();
    if (bodyText.length === 0) {
      return `> [!${calloutType2}]${fold} ${title}`;
    }
    const bodyLines2 = bodyText.split("\n").map((line) => {
      const cleaned = cleanInlineHtml(line);
      return cleaned.trim().length === 0 ? ">" : `> ${cleaned}`;
    });
    return `> [!${calloutType2}]${fold} ${title}
${bodyLines2.join("\n")}`;
  };
  let out = doc;
  for (let pass = 0; pass < 8; pass++) {
    const next = out.replace(detailsRegex, convertOne);
    if (next === out)
      break;
    out = next;
  }
  return out;
}
function convertCalloutsToDetails(doc) {
  var _a, _b, _c, _d, _e;
  const lines = doc.split("\n");
  const out = [];
  let i = 0;
  let changed = false;
  while (i < lines.length) {
    const line = (_a = lines[i]) != null ? _a : "";
    const m = line.match(/^>\s*\[!([^\]]+)\]([+-])\s?(.*)$/);
    if (m) {
      const _type = m[1];
      const marker2 = m[2];
      const title = ((_b = m[3]) != null ? _b : "").trim();
      const body = [];
      i++;
      while (i < lines.length && /^>\s?/.test((_c = lines[i]) != null ? _c : "")) {
        if (/^>\s*\[![^\]]+\][+-]/.test((_d = lines[i]) != null ? _d : ""))
          break;
        const bodyLine = ((_e = lines[i]) != null ? _e : "").replace(/^>\s?/, "");
        body.push(bodyLine);
        i++;
      }
      const openAttr = marker2 === "+" ? " open" : "";
      const summary = title.length > 0 ? `<summary>${title}</summary>` : "<summary></summary>";
      const bodyHtml = body.length > 0 ? "\n\n" + body.join("\n") : "";
      out.push(`<details${openAttr}>`);
      out.push(summary);
      out.push(bodyHtml);
      out.push("</details>");
      changed = true;
      continue;
    }
    out.push(line);
    i++;
  }
  return changed ? out.join("\n") : doc;
}
function cleanInlineHtml(text) {
  return text.replace(/<b>/g, "**").replace(/<\/b>/g, "**").replace(/<strong>/g, "**").replace(/<\/strong>/g, "**").replace(/<i>/g, "*").replace(/<\/i>/g, "*").replace(/<em>/g, "*").replace(/<\/em>/g, "*").replace(/<br\s*\/?>/g, "").trim();
}
var NUMBERED_HEADER = /^((?:>\s*)+\[![^\]]+\][+-]\s*(?:\*\*)?)(\d+)\.\s?/;
var NUMBERED_SUMMARY = /^(\s*<summary>(?:<b>)?)(\d+)\.\s?/;
function numberedToggleLineIndexes(lines) {
  var _a;
  const visible = new Set(sourceLinesOutsideFences(lines.join("\n")));
  const indexes = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (!visible.has(index))
      continue;
    const line = (_a = lines[index]) != null ? _a : "";
    if (NUMBERED_HEADER.test(line) || NUMBERED_SUMMARY.test(line))
      indexes.push(index);
  }
  return indexes;
}
function nextToggleNumber(lines) {
  var _a, _b, _c;
  let last = 0;
  for (const index of numberedToggleLineIndexes(lines)) {
    const line = (_a = lines[index]) != null ? _a : "";
    const match = (_b = line.match(NUMBERED_HEADER)) != null ? _b : line.match(NUMBERED_SUMMARY);
    if (match)
      last = parseInt((_c = match[2]) != null ? _c : "0", 10);
  }
  return last + 1;
}
function renumberToggles(doc) {
  var _a, _b;
  const lines = doc.split("\n");
  let number = 0;
  for (const index of numberedToggleLineIndexes(lines)) {
    const line = (_a = lines[index]) != null ? _a : "";
    const match = (_b = line.match(NUMBERED_HEADER)) != null ? _b : line.match(NUMBERED_SUMMARY);
    if (!match)
      continue;
    number += 1;
    lines[index] = line.replace(match[0], `${match[1]}${number}. `);
  }
  return number === 0 ? doc : lines.join("\n");
}
var MCQ_OPTION = /^>\s*- \[[ xX]\]\s+\S/;
var MCQ_EMPTY_OPTION = /^>\s*- \[[ xX]\]\s*$/;
var ANSWER_LINE = /^>\s*\*\*Answer:\*\*/;
var EMPTY_ANSWER_LINE = /^>\s*\*\*Answer:\*\*\s*$/;
var MATCH_ROW = /^>\s*\|\s*(\d+)\s*\|(.*)\|\s*$/;
var EMPTY_MATCH_ROW = /^>\s*\|\s*\d*\s*\|\s*\|\s*\d*\.?\s*\|\s*$/;
var MATCH_SEPARATOR = /^>\s*\|[\s-|]+\|\s*$/;
function toggleOptionCheckbox(line) {
  const m = line.match(/^(\s*(?:>\s*)?-\s\[)([ xX])(\].*)$/);
  if (!m)
    return line;
  return `${m[1]}${m[2] === " " ? "x" : " "}${m[3]}`;
}
function nextMatchRow(rowNumber) {
  const n = rowNumber + 1;
  return `| ${n} |  | ${n}.  |`;
}
function buildToggleBlock(opts, bodyLines2) {
  var _a;
  const num = opts.numbered && opts.number ? `${opts.number}. ` : "";
  const title = (_a = opts.title) != null ? _a : "";
  if (opts.format === "details") {
    const openAttr = opts.collapsed ? "" : " open";
    const sOpen = opts.boldSummary ? "<summary><b>" : "<summary>";
    const sClose = opts.boldSummary ? "</b></summary>" : "</summary>";
    const body2 = bodyLines2.join("\n");
    const head2 = `<details${openAttr}>
${sOpen}${num}`;
    const text2 = `${head2}${title}${sClose}

${body2}

</details>
`;
    return { text: text2, cursorOffset: head2.length + title.length };
  }
  const fold = opts.collapsed ? "-" : "+";
  const bold = opts.boldSummary ? "**" : "";
  const head = `> [!${opts.calloutType}]${fold} ${bold}${num}`;
  const body = bodyLines2.map((l) => l.length ? `> ${l}` : "> ").join("\n");
  const text = `${head}${title}${bold}
${body}
`;
  return { text, cursorOffset: head.length + title.length };
}
function buildMcqBlock(opts) {
  const count = Math.max(2, Math.min(6, opts.count || 4));
  const lines = [];
  for (let i = 0; i < count; i++)
    lines.push("- [ ] ");
  if (opts.addAnswerLine !== false) {
    lines.push("");
    lines.push("**Answer:** ");
  }
  return buildToggleBlock(opts, lines);
}
function buildMatchBlock(opts) {
  var _a;
  const rows = Math.max(2, Math.min(8, opts.count || 4));
  const lines = ["| # | Column A | Column B |", "|---|---|---|"];
  for (let i = 1; i <= rows; i++)
    lines.push(`| ${i} |  | ${i}.  |`);
  if (opts.addAnswerLine !== false) {
    lines.push("");
    const key = Array.from({ length: rows }, (_, i) => `${i + 1}-`).join(", ");
    lines.push(`**Answer:** ${key}`);
  }
  return buildToggleBlock({ ...opts, title: (_a = opts.title) != null ? _a : "Match the following" }, lines);
}
function planEnter(text, opts) {
  const bold = opts.boldSummary ? "**" : "";
  const num = opts.numbered && opts.nextNumber ? `${opts.nextNumber}. ` : "";
  const fold = opts.collapsed ? "-" : "+";
  const calloutHeader = `> [!${opts.calloutType}]${fold} `;
  if (opts.format === "details") {
    const openAttr = opts.collapsed ? "" : " open";
    const sOpen = opts.boldSummary ? "<summary><b>" : "<summary>";
    const sClose = opts.boldSummary ? "</b></summary>" : "</summary>";
    if (/^\s*<summary>(<b>)?\s*(<\/b>)?<\/summary>\s*$/.test(text)) {
      return { from: "lineStart", insert: "", cursorOffset: 0 };
    }
    if (/<\/summary>\s*$/.test(text)) {
      return { from: "cursor", insert: "\n", cursorOffset: 1 };
    }
    if (/^\s*-\s\[[ xX]\]\s*$/.test(text)) {
      const insert = opts.addAnswerLine === false ? "" : "**Answer:** ";
      return { from: "lineStart", insert, cursorOffset: insert.length };
    }
    if (/^\s*-\s\[[ xX]\]\s+\S/.test(text)) {
      return { from: "cursor", insert: "\n- [ ] ", cursorOffset: 7 };
    }
    if (text.trim() === "</details>") {
      const insert = `

<details${openAttr}>
${sOpen}${num}${sClose}


</details>
`;
      const cursorOffset = `

<details${openAttr}>
${sOpen}${num}`.length;
      return { from: "cursor", insert, cursorOffset };
    }
    return null;
  }
  const isCalloutHeader = /^>\s*\[![^\]]+\][+-]/.test(text);
  const isCalloutLine = /^>/.test(text);
  if (!isCalloutLine)
    return null;
  if (isCalloutHeader && /^>\s*\[![^\]]+\][+-]\s*(\*\*\s*(?:\d+\.\s*)?\*\*)?\s*(?:\d+\.)?\s*$/.test(text)) {
    return { from: "lineStart", insert: "", cursorOffset: 0 };
  }
  if (MCQ_EMPTY_OPTION.test(text)) {
    const insert = opts.addAnswerLine === false ? "> " : "> **Answer:** ";
    return { from: "lineStart", insert, cursorOffset: insert.length };
  }
  if (MCQ_OPTION.test(text)) {
    return { from: "cursor", insert: "\n> - [ ] ", cursorOffset: 9 };
  }
  if (EMPTY_ANSWER_LINE.test(text)) {
    return { from: "lineStart", insert: "", cursorOffset: 0 };
  }
  if (MATCH_SEPARATOR.test(text)) {
    const insert = `
> ${nextMatchRow(0)}`;
    return { from: "cursor", insert, cursorOffset: insert.indexOf("|  |") + 2 };
  }
  if (EMPTY_MATCH_ROW.test(text)) {
    const insert = opts.addAnswerLine === false ? "> " : "> **Answer:** ";
    return { from: "lineStart", insert, cursorOffset: insert.length };
  }
  const rowMatch = text.match(MATCH_ROW);
  if (rowMatch) {
    const insert = `
> ${nextMatchRow(Number(rowMatch[1]))}`;
    return { from: "cursor", insert, cursorOffset: insert.indexOf("|  |") + 2 };
  }
  if (!isCalloutHeader && /^>\s*$/.test(text)) {
    const insert = `
${calloutHeader}${bold}${num}${bold}`;
    return {
      from: "lineStart",
      insert,
      cursorOffset: 1 + calloutHeader.length + bold.length + num.length
    };
  }
  return { from: "cursor", insert: "\n> ", cursorOffset: 3 };
}
function planBackspace(text, col, opts) {
  var _a, _b, _c, _d, _e, _f, _g, _h;
  if (opts.format === "details") {
    const emptySummary = /^\s*<summary>(<b>)?\s*(<\/b>)?<\/summary>\s*$/;
    if (emptySummary.test(text)) {
      return { insert: "", cursorOffset: 0 };
    }
    const sm = text.match(/^(\s*<summary>(?:<b>)?)([\s\S]*?)((?:<\/b>)?<\/summary>\s*)$/);
    if (sm && col === ((_a = sm[1]) != null ? _a : "").length && ((_b = sm[2]) != null ? _b : "").length > 0) {
      return { insert: (_c = sm[2]) != null ? _c : "", cursorOffset: 0 };
    }
    return null;
  }
  const headerMatch = text.match(/^(>\s*\[![^\]]+\][+-]\s*)(\*\*)?([\s\S]*?)(\*\*)?\s*$/);
  const isHeader = /^>\s*\[![^\]]+\][+-]/.test(text);
  if (!isHeader && /^>\s*$/.test(text) && col === text.length) {
    return { insert: "", cursorOffset: 0 };
  }
  if (!isHeader && col === text.length && (MCQ_EMPTY_OPTION.test(text) || EMPTY_ANSWER_LINE.test(text) || EMPTY_MATCH_ROW.test(text))) {
    return { insert: "> ", cursorOffset: 2 };
  }
  const optionMatch = text.match(/^(>\s*-\s\[[ xX]\]\s)(\S[\s\S]*)$/);
  if (!isHeader && optionMatch && col === ((_d = optionMatch[1]) != null ? _d : "").length) {
    return { insert: `> ${optionMatch[2]}`, cursorOffset: 2 };
  }
  if (isHeader && headerMatch) {
    const prefix = headerMatch[1] + ((_e = headerMatch[2]) != null ? _e : "");
    const title = (_f = headerMatch[3]) != null ? _f : "";
    if (title.length === 0 || /^\d+\.\s*$/.test(title)) {
      return { insert: "", cursorOffset: 0 };
    }
    if (col === prefix.length) {
      return { insert: title, cursorOffset: 0 };
    }
    return null;
  }
  const bodyMatch = text.match(/^(>\s)([\s\S]+)$/);
  if (!isHeader && bodyMatch && col === ((_g = bodyMatch[1]) != null ? _g : "").length) {
    return { insert: (_h = bodyMatch[2]) != null ? _h : "", cursorOffset: 0 };
  }
  return null;
}
function midLineEnterInsert(text, format) {
  if (format !== "callout" || !/^>/.test(text))
    return null;
  return MCQ_OPTION.test(text) || MCQ_EMPTY_OPTION.test(text) ? "\n> - [ ] " : "\n> ";
}
function newTogglePlan(input) {
  const prefix = input.lineHasText ? "\n" : "";
  const num = input.numbered ? `${input.nextNumber}. ` : "";
  if (input.format === "details") {
    const openTag = `<details${input.collapsed ? "" : " open"}>`;
    const summaryOpen = input.boldSummary ? "<summary><b>" : "<summary>";
    const summaryClose = input.boldSummary ? "</b></summary>" : "</summary>";
    return {
      block: `${prefix}${openTag}
${summaryOpen}${num}${summaryClose}


</details>
`,
      lineOffset: prefix ? 2 : 1,
      ch: summaryOpen.length + num.length
    };
  }
  const bold = input.boldSummary ? "**" : "";
  return {
    block: `${prefix}${input.header}${bold}${num}${bold}
> 
`,
    lineOffset: prefix ? 1 : 0,
    ch: input.header.length + bold.length + num.length
  };
}
function questionBlockPlan(kind, opts, lineHasText) {
  var _a;
  const prefix = lineHasText ? "\n" : "";
  const built = kind === "mcq" ? buildMcqBlock(opts) : buildMatchBlock(opts);
  const head = built.text.slice(0, built.cursorOffset).split("\n");
  return {
    block: `${prefix}${built.text}`,
    lineOffset: (lineHasText ? 1 : 0) + head.length - 1,
    ch: ((_a = head[head.length - 1]) != null ? _a : "").length
  };
}
function wrapSelectionMarkdown(selection, type, fold, bold) {
  var _a, _b;
  const lines = selection.split("\n");
  const at = lines.findIndex((l) => l.trim().length > 0);
  if (at < 0)
    return null;
  const title = bold(((_a = lines[at]) != null ? _a : "").trim());
  const bodyLines2 = lines.slice(at + 1);
  while (bodyLines2.length > 0 && ((_b = bodyLines2[0]) != null ? _b : "").trim().length === 0)
    bodyLines2.shift();
  const body = bodyLines2.length > 0 ? "\n" + bodyLines2.map((l) => `> ${l}`.replace(/>\s+$/, ">")).join("\n") : "";
  return `> [!${type}]${fold} ${title}${body}
`;
}

// src/clean-toggles.ts
var CLEAN_HEADER_RE = /^((?:>[ \t]*)+\[!([^\]\n]+)\]([+-])[ \t]?)/;
var FENCE_RE = /^[ \t]*(```|~~~)/;
function markerDepth(text) {
  let depth = 0;
  let i = 0;
  while (text.charCodeAt(i) === 62) {
    depth++;
    i++;
    while (text[i] === " " || text[i] === "	")
      i++;
  }
  return depth;
}
function markerEnd(text, depth) {
  if (depth <= 0)
    return 0;
  let i = 0;
  for (let k = 1; k <= depth; k++) {
    if (text[i] !== ">")
      return -1;
    i++;
    if (k < depth) {
      while (text[i] === " " || text[i] === "	")
        i++;
    } else if (text[i] === " ")
      i++;
  }
  return i;
}
function markersFor(depth) {
  return "> ".repeat(Math.max(0, depth));
}
function blankAt(depth) {
  return markersFor(depth).trimEnd();
}
var BOLD_WRAP_RE = /^\*\*(\S(?:[^*\n]|\*(?!\*))*?\S|\S)\*\*[ \t]*$/;
function insideFence(doc, lineNumber) {
  var _a;
  let open = null;
  for (let n = 1; n < lineNumber; n++) {
    const m = doc.line(n).text.match(FENCE_RE);
    if (!m)
      continue;
    if (open === null)
      open = (_a = m[1]) != null ? _a : null;
    else if (m[1] === open)
      open = null;
  }
  return open !== null;
}
function headerAbove(doc, fromLine, maxDepth) {
  let minDepth = maxDepth;
  for (let n = fromLine; n >= 1; n--) {
    const text = doc.line(n).text;
    const d = markerDepth(text);
    if (d === 0)
      return -1;
    if (d <= minDepth && CLEAN_HEADER_RE.test(text))
      return n;
    if (d < minDepth)
      minDepth = d;
  }
  return -1;
}
function findBlockAt(doc, lineNumber) {
  if (lineNumber < 1 || lineNumber > doc.lines)
    return null;
  const text = doc.line(lineNumber).text;
  const depth = markerDepth(text);
  if (depth === 0)
    return null;
  const headerLine = CLEAN_HEADER_RE.test(text) ? lineNumber : headerAbove(doc, lineNumber - 1, depth);
  if (headerLine < 0)
    return null;
  if (insideFence(doc, headerLine))
    return null;
  return blockFromHeader(doc, headerLine);
}
function parentOf(doc, block) {
  if (block.depth <= 1)
    return null;
  const headerLine = headerAbove(doc, block.headerLine - 1, block.depth - 1);
  return headerLine < 0 ? null : blockFromHeader(doc, headerLine);
}
function rootOf(doc, block) {
  let cur = block;
  for (; ; ) {
    const parent = parentOf(doc, cur);
    if (!parent)
      return cur;
    cur = parent;
  }
}
function descendantsOf(doc, block) {
  const out = [];
  for (let n = block.headerLine + 1; n <= block.lastLine; n++) {
    const text = doc.line(n).text;
    if (markerDepth(text) > block.depth && CLEAN_HEADER_RE.test(text)) {
      const b = blockFromHeader(doc, n);
      if (b)
        out.push(b);
    }
  }
  return out;
}
function blockFromHeader(doc, headerLine) {
  var _a, _b, _c;
  const header2 = doc.line(headerLine);
  const m = header2.text.match(CLEAN_HEADER_RE);
  if (!m)
    return null;
  const depth = markerDepth(header2.text);
  const bodyPrefixes = [];
  let lastLine = headerLine;
  for (let n = headerLine + 1; n <= doc.lines; n++) {
    const line = doc.line(n);
    const d = markerDepth(line.text);
    if (d < depth)
      break;
    if (d === depth && CLEAN_HEADER_RE.test(line.text))
      break;
    bodyPrefixes.push({ from: line.from, to: line.from + markerEnd(line.text, depth) });
    lastLine = n;
  }
  const hasBody = lastLine > headerLine;
  const prefixEnd = header2.from + ((_a = m[1]) != null ? _a : "").length;
  const wrap = header2.text.slice(prefixEnd - header2.from).match(BOLD_WRAP_RE);
  const inner = (_b = wrap == null ? void 0 : wrap[1]) != null ? _b : "";
  return {
    key: header2.from,
    headerLine,
    lastLine,
    headerFrom: header2.from,
    headerTo: header2.to,
    prefixEnd,
    boldWrap: !!wrap,
    titleFrom: wrap ? prefixEnd + 2 : prefixEnd,
    titleTo: wrap ? prefixEnd + 2 + inner.length : header2.to,
    bodyFrom: hasBody ? doc.line(headerLine + 1).from : header2.to,
    bodyTo: hasBody ? doc.line(lastLine).to : header2.to,
    type: ((_c = m[2]) != null ? _c : "").trim(),
    marker: m[3],
    depth,
    bodyPrefixes
  };
}
function blocksTouching(doc, ranges) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  const add = (b) => {
    if (seen.has(b.key))
      return;
    seen.add(b.key);
    out.push(b);
  };
  for (const r of ranges) {
    const first = doc.lineAt(Math.min(r.from, r.to)).number;
    const last = doc.lineAt(Math.max(r.from, r.to)).number;
    for (let n = first; n <= last; n++) {
      const block = findBlockAt(doc, n);
      if (!block)
        continue;
      const root = rootOf(doc, block);
      if (!seen.has(root.key)) {
        add(root);
        for (const d of descendantsOf(doc, root))
          add(d);
      }
      n = root.lastLine;
    }
  }
  return out.sort((a, b) => a.key - b.key);
}
function rangeTouches(r, from, to) {
  return Math.min(r.from, r.to) <= to && Math.max(r.from, r.to) >= from;
}
function selectionInBody(block, ranges) {
  if (block.bodyTo <= block.headerTo)
    return false;
  return ranges.some((r) => rangeTouches(r, block.bodyFrom, block.bodyTo));
}
function rawTitle(doc, block) {
  return doc.lineAt(block.headerFrom).text.slice(block.prefixEnd - block.headerFrom);
}
function emptyTitle(doc, block) {
  return rawTitle(doc, block).replace(/\*/g, "").trim().length === 0;
}
function isOpen(block, ranges, overrides) {
  if (selectionInBody(block, ranges))
    return true;
  const o = overrides.get(block.key);
  if (o !== void 0)
    return o;
  return block.marker === "+";
}
function typeSlug(type) {
  return type.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "toggle";
}
function planClean(doc, ranges, overrides) {
  const blocks = blocksTouching(doc, ranges);
  const plans = [];
  const kept = new Map(overrides);
  const folded = [];
  const nestedHeads = blocks.filter((b) => b.depth > 1);
  for (const block of blocks) {
    if (folded.some((f) => block.headerFrom > f.from && block.headerFrom <= f.to))
      continue;
    const inBody = selectionInBody(block, ranges);
    const prior = overrides.get(block.key);
    if (inBody)
      kept.set(block.key, true);
    else if (prior !== void 0)
      kept.set(block.key, prior);
    const open = isOpen(block, ranges, kept);
    const slug = typeSlug(block.type);
    const depthCls = block.depth > 1 ? ` ntt-clean-d${Math.min(block.depth, 6)}` : "";
    plans.push({
      kind: "line",
      pos: block.headerFrom,
      cls: `ntt-clean-header ntt-clean-t-${slug} ${open ? "ntt-clean-open" : "ntt-clean-closed"}${block.boldWrap ? " ntt-clean-bold" : ""}${depthCls}`
    });
    plans.push({ kind: "arrow", from: block.headerFrom, to: block.titleFrom, key: block.key, open, type: block.type });
    if (rawTitle(doc, block).trim().length === 0)
      plans.push({ kind: "placeholder", pos: block.titleFrom, key: block.key });
    if (block.boldWrap && block.titleTo < block.headerTo)
      plans.push({ kind: "hide", from: block.titleTo, to: block.headerTo });
    const hasBody = block.bodyTo > block.headerTo;
    if (!hasBody)
      continue;
    if (!open) {
      plans.push({ kind: "fold", from: block.headerTo, to: block.bodyTo, key: block.key });
      folded.push({ from: block.headerTo, to: block.bodyTo });
      continue;
    }
    const inner = nestedHeads.filter((b) => b.depth > block.depth && b.headerFrom > block.headerFrom && b.headerFrom <= block.bodyTo);
    for (const p of block.bodyPrefixes) {
      if (inner.some((b) => p.from >= b.headerFrom && p.from <= b.bodyTo))
        continue;
      plans.push({ kind: "line", pos: p.from, cls: `ntt-clean-body ntt-clean-t-${slug}${depthCls}` });
      if (p.to > p.from)
        plans.push({ kind: "hide", from: p.from, to: p.to });
    }
  }
  return { plans, blocks, overrides: kept };
}
function openWithoutCaret(block, overrides) {
  const o = overrides.get(block.key);
  return o !== void 0 ? o : block.marker === "+";
}
function afterTitle(doc, block, overrides) {
  var _a, _b;
  const docEnd = doc.line(doc.lines).to;
  const hasBody = block.bodyTo > block.headerTo;
  if (hasBody && openWithoutCaret(block, overrides))
    return (_b = (_a = block.bodyPrefixes[0]) == null ? void 0 : _a.to) != null ? _b : block.titleTo;
  const last = hasBody ? block.bodyTo : block.headerTo;
  return last < docEnd ? last + 1 : block.titleTo;
}
function redirectCaret(doc, move, overrides) {
  const { anchor, head, prevHead, pointer } = move;
  const line = doc.lineAt(head);
  const block = findBlockAt(doc, line.number);
  if (!block)
    return null;
  const anchorOnHeader = anchor >= block.headerFrom && anchor <= block.headerTo;
  const cameFromTitle = !pointer && prevHead !== void 0 && prevHead >= block.headerFrom && prevHead <= block.headerTo;
  if (line.number === block.headerLine) {
    if (head >= block.headerFrom && head < block.titleFrom)
      return block.titleFrom;
    if (head <= block.titleTo)
      return null;
    if (anchor !== head)
      return anchorOnHeader ? block.titleTo : null;
    return cameFromTitle ? afterTitle(doc, block, overrides) : block.titleTo;
  }
  if (openWithoutCaret(block, overrides)) {
    if (anchor !== head)
      return null;
    const prefix = block.bodyPrefixes.find((p) => head >= p.from && head < p.to);
    return prefix ? prefix.to : null;
  }
  if (anchor !== head)
    return anchorOnHeader ? block.titleTo : null;
  if (cameFromTitle && head >= block.bodyTo && block.bodyTo < doc.line(doc.lines).to) {
    return block.bodyTo + 1;
  }
  return block.titleTo;
}
function cleanOwnsEnter(doc, lineNumber, head) {
  const block = findBlockAt(doc, lineNumber);
  if (!block)
    return false;
  if (block.depth >= 2)
    return true;
  if (block.headerLine !== lineNumber)
    return false;
  return head >= block.titleTo || emptyTitle(doc, block);
}
function planTitleEnter(doc, block, _isOpenNow, opts) {
  const bold = block.boldWrap || rawTitle(doc, block).trim() === "****" ? "**" : "";
  if (emptyTitle(doc, block)) {
    const insert = blankAt(block.depth - 1);
    return { from: block.headerFrom, to: block.headerTo, insert, caret: block.headerFrom + insert.length };
  }
  const head = `
${blankAt(block.depth - 1)}
${markersFor(block.depth - 1)}> [!${block.type}]${opts.fold} ${bold}`;
  const at = block.bodyTo;
  return { from: at, to: at, insert: head + bold, caret: at + head.length };
}
function isShortcutTrigger(lineText, col) {
  return lineText === ">" && col === 1;
}
function detailsBlockCount(text) {
  var _a, _b;
  const src = String(text != null ? text : "").replace(/^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[ \t]*$/gm, "");
  return (_b = (_a = src.match(/<details[\s>]/gi)) == null ? void 0 : _a.length) != null ? _b : 0;
}
function convertPastedText(text, opts) {
  if (detailsBlockCount(text) === 0)
    return null;
  const converted = convertDetailsToCallouts(text, opts.calloutType, opts.collapsed, opts.boldSummary);
  return converted === text ? null : converted;
}
function flipFoldMarker(line) {
  return line.replace(/^(>[ \t]*\[![^\]\n]+\])([+-])/, (_m, head, marker2) => `${head}${marker2 === "-" ? "+" : "-"}`);
}
var FOLD_HEADER = /^(\s*(?:>\s*)*>[ \t]*\[![^\]\n]+\])([+-])/;
var DETAILS_TAG = /^(\s*)<details(\s+open)?\s*>/i;
function planToggleAll(doc, force) {
  const lines = String(doc != null ? doc : "").split("\n");
  let total = 0;
  let closed = 0;
  for (const line of lines) {
    const head = FOLD_HEADER.exec(line);
    if (head) {
      total++;
      if (head[2] === "-")
        closed++;
      continue;
    }
    const det = DETAILS_TAG.exec(line);
    if (det) {
      total++;
      if (!det[2])
        closed++;
    }
  }
  const opened = force ? force === "open" : closed > 0;
  let changed = 0;
  const out = lines.map((line) => {
    const head = FOLD_HEADER.exec(line);
    if (head) {
      const want = opened ? "+" : "-";
      if (head[2] === want)
        return line;
      changed++;
      return line.replace(FOLD_HEADER, `$1${want}`);
    }
    const det = DETAILS_TAG.exec(line);
    if (det) {
      const isOpen2 = Boolean(det[2]);
      if (isOpen2 === opened)
        return line;
      changed++;
      return line.replace(DETAILS_TAG, opened ? "$1<details open>" : "$1<details>");
    }
    return line;
  });
  return { doc: out.join("\n"), opened, changed, total };
}

// src/block-move.ts
function isHeaderAt(text, depth) {
  return markerDepth(text) === depth && CLEAN_HEADER_RE.test(text);
}
function contentAfter(text, cd) {
  const end = markerEnd(text, cd);
  return end < 0 ? text : text.slice(end);
}
function parseUnits(lines, from, to, cd) {
  var _a, _b;
  const out = [];
  let i = from;
  while (i <= to) {
    const text = (_a = lines[i]) != null ? _a : "";
    if (isHeaderAt(text, cd + 1)) {
      let j = i + 1;
      while (j <= to) {
        const t = (_b = lines[j]) != null ? _b : "";
        const d = markerDepth(t);
        if (d < cd + 1 || d === cd + 1 && CLEAN_HEADER_RE.test(t))
          break;
        j++;
      }
      out.push({ start: i, end: j - 1, cd, toggle: true, blank: false });
      i = j;
    } else {
      out.push({ start: i, end: i, cd, toggle: false, blank: contentAfter(text, cd).trim() === "" });
      i++;
    }
  }
  return out;
}
function locate(lines, n) {
  if (n < 0 || n >= lines.length)
    return null;
  let from = 0;
  let to = lines.length - 1;
  let cd = 0;
  let parentHeader = -1;
  for (; ; ) {
    const units = parseUnits(lines, from, to, cd);
    const unit = units.find((u) => u.start <= n && n <= u.end);
    if (!unit)
      return null;
    if (unit.toggle && n > unit.start) {
      parentHeader = unit.start;
      from = unit.start + 1;
      to = unit.end;
      cd += 1;
      continue;
    }
    return { units, unit, parentHeader };
  }
}
function unitAt(lines, n) {
  var _a, _b;
  return (_b = (_a = locate(lines, n)) == null ? void 0 : _a.unit) != null ? _b : null;
}
function reprefix(block, from, to) {
  return block.map((t) => {
    const rest = contentAfter(t, from);
    if (rest === "")
      return blankAt(to);
    return markersFor(to) + rest;
  });
}
function needsGap(a, b, cd, aToggle, bToggle) {
  if (a === void 0 || b === void 0)
    return false;
  if (cd > 0 && isHeaderAt(a, cd))
    return false;
  if (markerDepth(a) < cd || markerDepth(b) < cd)
    return false;
  if (contentAfter(a, cd).trim() === "" || contentAfter(b, cd).trim() === "")
    return false;
  return aToggle || bToggle;
}
function insertBlock(lines, at, block, cd, blockToggle, prevToggle, nextToggle) {
  const before = lines.slice(0, at);
  const after = lines.slice(at);
  const out = [...before];
  if (needsGap(before[before.length - 1], block[0], cd, prevToggle, blockToggle))
    out.push(blankAt(cd));
  const start = out.length;
  out.push(...block);
  if (needsGap(block[block.length - 1], after[0], cd, blockToggle, nextToggle))
    out.push(blankAt(cd));
  out.push(...after);
  return { lines: out, at: start };
}
function toggleEndingAt(lines, i, cd) {
  if (i < 0)
    return false;
  const u = unitAt(lines, i);
  if (!u)
    return false;
  let cur = u;
  while (cur && cur.cd > cd) {
    const loc = locate(lines, cur.start);
    if (!loc || loc.parentHeader < 0)
      break;
    cur = unitAt(lines, loc.parentHeader);
  }
  return !!cur && cur.cd === cd && cur.toggle;
}
function toggleStartingAt(lines, i, cd) {
  var _a;
  return i >= 0 && i < lines.length && isHeaderAt((_a = lines[i]) != null ? _a : "", cd + 1);
}
function removeUnit(lines, u) {
  let from = u.start;
  let count = u.end - u.start + 1;
  const isBlank = (t) => t !== void 0 && markerDepth(t) <= u.cd && contentAfter(t, Math.min(u.cd, markerDepth(t))).trim() === "";
  const prev = lines[from - 1];
  const next = lines[u.end + 1];
  const edgePrev = prev === void 0 || markerDepth(prev) < u.cd || u.cd > 0 && isHeaderAt(prev, u.cd);
  const edgeNext = next === void 0 || markerDepth(next) < u.cd;
  if (isBlank(next) && (isBlank(prev) || edgePrev))
    count++;
  else if (isBlank(prev) && edgeNext) {
    from--;
    count++;
  }
  return { lines: lines.slice(0, from).concat(lines.slice(from + count)), removedFrom: from, removedCount: count };
}
function moveUnit(lines, n, dir) {
  var _a;
  const loc = locate(lines, n);
  if (!loc || loc.unit.blank)
    return null;
  const { units, unit } = loc;
  const idx = units.indexOf(unit);
  let j = idx + dir;
  while ((_a = units[j]) == null ? void 0 : _a.blank)
    j += dir;
  const other = units[j];
  if (!other)
    return null;
  const [a, b] = dir < 0 ? [other, unit] : [unit, other];
  const aLines = lines.slice(a.start, a.end + 1);
  const bLines = lines.slice(b.start, b.end + 1);
  const gap = lines.slice(a.end + 1, b.start);
  const head = lines.slice(0, a.start);
  const tail = lines.slice(b.end + 1);
  let mid = gap;
  if (mid.length === 0 && (a.toggle || b.toggle))
    mid = [blankAt(unit.cd)];
  const cd = unit.cd;
  const lead = needsGap(head[head.length - 1], bLines[0], cd, toggleEndingAt(lines, a.start - 1, cd), b.toggle) ? [blankAt(cd)] : [];
  const trail = needsGap(aLines[aLines.length - 1], tail[0], cd, a.toggle, toggleStartingAt(lines, b.end + 1, cd)) ? [blankAt(cd)] : [];
  const out = [...head, ...lead, ...bLines, ...mid, ...aLines, ...trail, ...tail];
  const at = dir < 0 ? a.start + lead.length : a.start + lead.length + bLines.length + mid.length;
  return { lines: out, at, cd: unit.cd, openHeader: -1 };
}
function indentUnit(lines, n) {
  var _a;
  const loc = locate(lines, n);
  if (!loc || loc.unit.blank)
    return null;
  const { units, unit } = loc;
  let j = units.indexOf(unit) - 1;
  while ((_a = units[j]) == null ? void 0 : _a.blank)
    j--;
  const target = units[j];
  if (!target || !target.toggle)
    return null;
  const moved = reprefix(lines.slice(unit.start, unit.end + 1), unit.cd, unit.cd + 1);
  const out = lines.slice(0, target.end + 1).concat(lines.slice(unit.end + 1));
  const lastBody = target.end > target.start ? target.end : -1;
  const prevToggle = lastBody >= 0 && toggleEndingAt(out, lastBody, unit.cd + 1);
  const ins = insertBlock(out, target.end + 1, moved, unit.cd + 1, unit.toggle, prevToggle, false);
  let res = ins.lines;
  const afterIdx = ins.at + moved.length;
  const follower = res[afterIdx];
  if (follower !== void 0 && markerDepth(follower) <= unit.cd && contentAfter(follower, unit.cd).trim() !== "") {
    res = res.slice(0, afterIdx).concat([blankAt(unit.cd)], res.slice(afterIdx));
  }
  return { lines: res, at: ins.at, cd: unit.cd + 1, openHeader: target.start };
}
function outdentUnit(lines, n) {
  const loc = locate(lines, n);
  if (!loc || loc.parentHeader < 0)
    return null;
  const { unit } = loc;
  const parent = unitAt(lines, loc.parentHeader);
  if (!parent || unit.blank)
    return null;
  const moved = reprefix(lines.slice(unit.start, unit.end + 1), unit.cd, unit.cd - 1);
  const rm = removeUnit(lines, unit);
  const parentEnd = parent.end - rm.removedCount;
  let insertAt = parentEnd + 1;
  const sep = rm.lines[insertAt];
  if (sep !== void 0 && markerDepth(sep) === unit.cd - 1 && contentAfter(sep, unit.cd - 1).trim() === "")
    insertAt++;
  const nextToggle = toggleStartingAt(rm.lines, insertAt, unit.cd - 1);
  const ins = insertBlock(rm.lines, insertAt, moved, unit.cd - 1, unit.toggle, true, nextToggle);
  return { lines: ins.lines, at: ins.at, cd: unit.cd - 1, openHeader: -1 };
}
function dropUnit(lines, src, target, mode) {
  const s = unitAt(lines, src);
  const t = unitAt(lines, target);
  if (!s || !t || s.blank)
    return null;
  if (t.start >= s.start && t.end <= s.end)
    return null;
  if (mode === "into" && !t.toggle)
    mode = "after";
  const destCd = mode === "into" ? t.cd + 1 : t.cd;
  const moved = reprefix(lines.slice(s.start, s.end + 1), s.cd, destCd);
  const rm = removeUnit(lines, s);
  const shift = (i) => i > rm.removedFrom ? i - rm.removedCount : i;
  const tStart = shift(t.start);
  const t2 = unitAt(rm.lines, tStart);
  if (!t2)
    return null;
  let at;
  let prevToggle;
  let nextToggle;
  if (mode === "before") {
    at = t2.start;
    prevToggle = toggleEndingAt(rm.lines, at - 1, destCd);
    nextToggle = t2.toggle;
  } else if (mode === "after") {
    at = t2.end + 1;
    prevToggle = t2.toggle;
    nextToggle = toggleStartingAt(rm.lines, at, destCd);
  } else {
    at = t2.end + 1;
    prevToggle = t2.end > t2.start && toggleEndingAt(rm.lines, t2.end, destCd);
    nextToggle = false;
  }
  const ins = insertBlock(rm.lines, at, moved, destCd, s.toggle, prevToggle, nextToggle);
  let res = ins.lines;
  if (mode === "into") {
    const afterIdx = ins.at + moved.length;
    const follower = res[afterIdx];
    if (follower !== void 0 && markerDepth(follower) <= t2.cd && contentAfter(follower, t2.cd).trim() !== "") {
      res = res.slice(0, afterIdx).concat([blankAt(t2.cd)], res.slice(afterIdx));
    }
  }
  return { lines: res, at: ins.at, cd: destCd, openHeader: mode === "into" ? t2.start : -1 };
}
function placeNewBlock(lines, n) {
  var _a, _b;
  const last = Math.max(0, lines.length - 1);
  const at = Math.min(Math.max(0, n), last);
  const loc = lines.length ? locate(lines, at) : null;
  const unit = (_b = loc == null ? void 0 : loc.unit) != null ? _b : { start: at, end: at, cd: 0, toggle: false, blank: ((_a = lines[at]) != null ? _a : "").trim() === "" };
  const cd = unit.cd;
  const replace = unit.blank && !unit.toggle;
  const line = replace ? unit.start : unit.end;
  const prev = replace ? lines[unit.start - 1] : lines[unit.end];
  const next = lines[unit.end + 1];
  const prevToggle = replace ? toggleEndingAt(lines, unit.start - 1, cd) : unit.toggle;
  const header2 = markersFor(cd) + "> [!x]- t";
  const lead = needsGap(prev, header2, cd, prevToggle, false) ? blankAt(cd) : null;
  let trail = null;
  if (next !== void 0) {
    const d = markerDepth(next);
    const depth = Math.min(d, cd);
    if (contentAfter(next, depth).trim() !== "")
      trail = blankAt(depth);
  }
  return { line, mode: replace ? "replace" : "after", cd, lead, trail };
}
function prefixBlock(block, cd) {
  return block.map((t) => t.trim() === "" ? blankAt(cd) : markersFor(cd) + t);
}
function insertionText(lines, place, block) {
  var _a;
  const body = prefixBlock(block, place.cd);
  const parts = [...place.lead !== null ? [place.lead] : [], ...body, ...place.trail !== null ? [place.trail] : []];
  const skip = place.lead !== null ? 1 : 0;
  const prefixLength = markersFor(place.cd).length;
  const cur = (_a = lines[place.line]) != null ? _a : "";
  if (place.mode === "replace") {
    return {
      from: { line: place.line, ch: 0 },
      to: { line: place.line, ch: cur.length },
      text: parts.join("\n"),
      headerLine: place.line + skip,
      prefixLength
    };
  }
  return {
    from: { line: place.line, ch: cur.length },
    to: { line: place.line, ch: cur.length },
    text: "\n" + parts.join("\n"),
    headerLine: place.line + 1 + skip,
    prefixLength
  };
}

// src/clean-toggles-view.ts
var setToggleOpen = import_state2.StateEffect.define({
  map: (v, mapping) => ({ key: mapping.mapPos(v.key, 1), open: v.open })
});
var EMPTY = { decorations: import_view2.Decoration.none, overrides: /* @__PURE__ */ new Map() };
function triangle() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M4.4 1.6 L14.6 8 L4.4 14.4 Z");
  path.setAttribute("fill", "currentColor");
  svg.appendChild(path);
  return svg;
}
var ArrowWidget = class extends import_view2.WidgetType {
  constructor(key, open, type) {
    super();
    this.key = key;
    this.open = open;
    this.type = type;
  }
  eq(other) {
    return other.key === this.key && other.open === this.open && other.type === this.type;
  }
  toDOM(view) {
    const el2 = document.createElement("span");
    el2.className = `ntt-clean-arrow${this.open ? " is-open" : ""}`;
    el2.setAttribute("role", "button");
    el2.setAttribute("tabindex", "-1");
    el2.setAttribute("aria-expanded", this.open ? "true" : "false");
    el2.setAttribute("aria-label", this.open ? "Close toggle" : "Open toggle");
    el2.title = this.open ? "Close toggle" : "Open toggle";
    el2.appendChild(triangle());
    wireToggleClick(el2, view, this.key, () => !this.open);
    el2.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !dragHost || !dragAllowed(dragHost, view))
        return;
      const line = view.state.doc.lineAt(Math.min(this.key, view.state.doc.length)).number - 1;
      startDrag(view, e, line, true);
    });
    return el2;
  }
  ignoreEvent() {
    return true;
  }
};
var MoreWidget = class extends import_view2.WidgetType {
  constructor(key) {
    super();
    this.key = key;
  }
  eq(other) {
    return other.key === this.key;
  }
  toDOM(view) {
    const el2 = document.createElement("span");
    el2.className = "ntt-clean-more";
    el2.textContent = "\u2026";
    el2.setAttribute("role", "button");
    el2.setAttribute("aria-label", "Show toggle content");
    el2.title = "Show toggle content";
    wireToggleClick(el2, view, this.key, () => true);
    return el2;
  }
  ignoreEvent() {
    return true;
  }
};
function wireToggleClick(el2, view, key, nextOpen) {
  let tap = null;
  let flippedAt = 0;
  el2.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse")
      return;
    tap = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
  });
  el2.addEventListener("pointerup", (e) => {
    const t = tap;
    tap = null;
    if (!t || e.pointerId !== t.id || e.pointerType === "mouse")
      return;
    if (isTapOnToggle(t, e.clientX, e.clientY, Date.now(), lastDragEnd)) {
      e.preventDefault();
      e.stopPropagation();
      flippedAt = Date.now();
      applyToggle(view, key, nextOpen());
    }
  });
  el2.addEventListener("pointercancel", () => {
    tap = null;
  });
  el2.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  el2.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (Date.now() - flippedAt < 700)
      return;
    applyToggle(view, key, nextOpen());
  });
}
var lastDragEnd = 0;
function isTapOnToggle(down, x, y, now, dragEnd) {
  if (now - dragEnd < 350)
    return false;
  if (now - down.t > 600)
    return false;
  return Math.hypot(x - down.x, y - down.y) <= 12;
}
function applyToggle(view, key, open) {
  var _a, _b;
  const spec = { effects: setToggleOpen.of({ key, open }) };
  if (!open) {
    const line = view.state.doc.lineAt(Math.min(key, view.state.doc.length));
    const parkAt = (_b = (_a = findBlockAt(view.state.doc, line.number)) == null ? void 0 : _a.titleTo) != null ? _b : line.to;
    const sel = view.state.selection.main;
    if (sel.head > parkAt)
      spec.selection = import_state2.EditorSelection.cursor(parkAt);
  }
  view.dispatch(spec);
  view.focus();
}
function flushComposition(view) {
  var _a;
  try {
    const obs = view.observer;
    if (obs == null ? void 0 : obs.forceFlush)
      obs.forceFlush();
    else
      (_a = obs == null ? void 0 : obs.flush) == null ? void 0 : _a.call(obs);
  } catch (e) {
  }
}
function decorationsFor(plans, moreChip = true) {
  const out = [];
  for (const p of plans) {
    switch (p.kind) {
      case "line":
        out.push(import_view2.Decoration.line({ class: p.cls }).range(p.pos));
        break;
      case "arrow":
        out.push(
          import_view2.Decoration.replace({
            widget: new ArrowWidget(p.key, p.open, p.type),
            inclusive: false
          }).range(p.from, p.to)
        );
        break;
      case "hide":
        out.push(import_view2.Decoration.replace({ inclusive: false }).range(p.from, p.to));
        break;
      case "fold":
        out.push(
          import_view2.Decoration.replace(moreChip ? { widget: new MoreWidget(p.key), inclusive: false } : { inclusive: false }).range(p.from, p.to)
        );
        break;
      case "placeholder":
        out.push(import_view2.Decoration.line({ class: "ntt-clean-empty-title" }).range(p.key));
        break;
    }
  }
  return out;
}
function selRanges(state) {
  return state.selection.ranges.map((r) => ({ from: r.from, to: r.to, head: r.head }));
}
function livePreviewOn(host, state) {
  if (!host.livePreviewField)
    return true;
  const value = state.field(host.livePreviewField, false);
  return value !== false;
}
function compute(host, state, overrides) {
  if (!host.enabled() || !livePreviewOn(host, state))
    return EMPTY;
  try {
    const result = planClean(state.doc, selRanges(state), overrides);
    if (result.plans.length === 0)
      return { decorations: import_view2.Decoration.none, overrides: result.overrides };
    const chip = host.moreChip ? host.moreChip() : false;
    return { decorations: import_view2.Decoration.set(decorationsFor(result.plans, chip), true), overrides: result.overrides };
  } catch (err) {
    reportOnce("clean toggles", err);
    return { decorations: import_view2.Decoration.none, overrides: new Map(overrides) };
  }
}
var reported = false;
function reportOnce(where, err) {
  if (reported)
    return;
  reported = true;
  console.error(`[notion-toggle] ${where} failed \u2014 showing plain markdown for this edit`, err);
}
function guard(run) {
  try {
    return run();
  } catch (err) {
    reportOnce("key handler", err);
    return false;
  }
}
var dragHost = null;
function dragAllowed(host, view) {
  return host.enabled() && livePreviewOn(host, view.state) && (!host.blockMoves || host.blockMoves());
}
function releaseCleanToggles() {
  dragHost = null;
}
function cleanTogglesExtension(host) {
  dragHost = host;
  const field = import_state2.StateField.define({
    create(state) {
      return compute(host, state, /* @__PURE__ */ new Map());
    },
    update(value, tr) {
      let overrides = value.overrides;
      let dirty = tr.docChanged || !!tr.selection || tr.reconfigured;
      if (tr.docChanged && overrides.size) {
        const mapped = /* @__PURE__ */ new Map();
        for (const [key, open] of overrides)
          mapped.set(tr.changes.mapPos(key, 1), open);
        overrides = mapped;
      }
      for (const e of tr.effects) {
        if (e.is(setToggleOpen)) {
          overrides = new Map(overrides);
          overrides.set(e.value.key, e.value.open);
          dirty = true;
        }
      }
      if (!dirty)
        return value;
      return compute(host, tr.state, overrides);
    },
    provide: (f) => [
      import_view2.EditorView.decorations.from(f, (v) => v.decorations),
      import_view2.EditorView.atomicRanges.of((view) => view.state.field(f).decorations)
    ]
  });
  const keepCaretVisible = import_state2.EditorState.transactionFilter.of((tr) => {
    var _a, _b;
    if (!tr.selection || !host.enabled() || !livePreviewOn(host, tr.state))
      return tr;
    if (tr.docChanged)
      return tr;
    if (tr.isUserEvent("input.type.compose") || tr.isUserEvent("select.pointer.drag"))
      return tr;
    const sel = tr.newSelection;
    if (sel.ranges.length !== 1)
      return tr;
    const overrides = (_b = (_a = tr.startState.field(field, false)) == null ? void 0 : _a.overrides) != null ? _b : /* @__PURE__ */ new Map();
    let target;
    try {
      target = redirectCaret(
        tr.newDoc,
        {
          anchor: sel.main.anchor,
          head: sel.main.head,
          prevHead: tr.startState.selection.main.head,
          pointer: tr.isUserEvent("select.pointer")
        },
        overrides
      );
    } catch (err) {
      reportOnce("caret guard", err);
      return tr;
    }
    if (target === null || target === sel.main.head)
      return tr;
    return [tr, { selection: import_state2.EditorSelection.range(sel.main.empty ? target : sel.main.anchor, target) }];
  });
  const keys = import_state2.Prec.high(
    import_view2.keymap.of([
      { key: "End", run: (view) => guard(() => endOfTitle(view, false)) },
      { key: "Shift-End", run: (view) => guard(() => endOfTitle(view, true)) },
      { key: "ArrowRight", run: (view) => guard(() => rightFromTitleEnd(view)) },
      { key: "Backspace", run: (view) => guard(() => backspaceAtTitleStart(view)) },
      { key: "Delete", run: (view) => guard(() => deleteAtTitleEnd(view)) },
      { key: "Mod-Enter", run: (view) => guard(() => toggleUnderCaret(view)) },
      { key: "Enter", run: (view) => guard(() => enterLikeNotion(view)) },
      { key: "Space", run: (view) => guard(() => tryShortcut(host, view)) },
      { key: "Tab", run: (view) => guard(() => moveKey(view, "in")) },
      { key: "Shift-Tab", run: (view) => guard(() => moveKey(view, "out")) },
      { key: "Mod-Shift-ArrowUp", run: (view) => guard(() => moveKey(view, "up")) },
      { key: "Mod-Shift-ArrowDown", run: (view) => guard(() => moveKey(view, "down")) },
      { key: "Alt-Shift-ArrowUp", run: (view) => guard(() => moveKey(view, "up")) },
      { key: "Alt-Shift-ArrowDown", run: (view) => guard(() => moveKey(view, "down")) }
    ])
  );
  const shortcutFromInput = import_view2.EditorView.inputHandler.of((view, from, to, text) => {
    if (text !== " " || from !== to)
      return false;
    const line = view.state.doc.lineAt(from);
    if (!isShortcutTrigger(line.text, from - line.from))
      return false;
    return tryShortcut(host, view);
  });
  function blockOnHeader(view, head) {
    if (!host.enabled() || !livePreviewOn(host, view.state))
      return null;
    const line = view.state.doc.lineAt(head);
    const block = findBlockAt(view.state.doc, line.number);
    return block && block.headerLine === line.number ? block : null;
  }
  function enterLikeNotion(view) {
    var _a, _b;
    if (host.autoContinue && !host.autoContinue())
      return false;
    flushComposition(view);
    if (!host.enabled() || !livePreviewOn(host, view.state))
      return false;
    const sel = view.state.selection.main;
    if (!sel.empty)
      return false;
    const doc = view.state.doc;
    const line = doc.lineAt(sel.head);
    const block = findBlockAt(doc, line.number);
    if (!block)
      return false;
    if (block.headerLine === line.number) {
      if (sel.head < block.titleTo && !emptyTitle(doc, block))
        return false;
      const overrides = (_b = (_a = view.state.field(field, false)) == null ? void 0 : _a.overrides) != null ? _b : /* @__PURE__ */ new Map();
      const plan = planTitleEnter(doc, block, openWithoutCaret(block, overrides), {
        fold: host.newToggleFold ? host.newToggleFold() : "-"
      });
      view.dispatch({
        changes: { from: plan.from, to: plan.to, insert: plan.insert },
        selection: import_state2.EditorSelection.cursor(plan.caret),
        scrollIntoView: true,
        userEvent: "input"
      });
      return true;
    }
    const cut = markerEnd(line.text, block.depth);
    if (markerDepth(line.text) === block.depth && cut >= 0 && line.text.slice(cut).trim() === "" && line.number === block.lastLine) {
      const out = blankAt(block.depth - 1);
      view.dispatch({ changes: { from: line.from, to: line.to, insert: out }, selection: import_state2.EditorSelection.cursor(line.from + out.length), userEvent: "input" });
      return true;
    }
    return false;
  }
  function endOfTitle(view, extend) {
    var _a, _b;
    const sel = view.state.selection.main;
    const block = blockOnHeader(view, sel.head);
    if (!block)
      return false;
    const overrides = (_b = (_a = view.state.field(field, false)) == null ? void 0 : _a.overrides) != null ? _b : /* @__PURE__ */ new Map();
    const foldedBody = !openWithoutCaret(block, overrides) && block.bodyTo > block.headerTo;
    if (!foldedBody && !block.boldWrap)
      return false;
    view.dispatch({
      selection: extend ? import_state2.EditorSelection.range(sel.anchor, block.titleTo) : import_state2.EditorSelection.cursor(block.titleTo),
      scrollIntoView: true,
      userEvent: "select"
    });
    return true;
  }
  function rightFromTitleEnd(view) {
    var _a, _b;
    const sel = view.state.selection.main;
    if (!sel.empty)
      return false;
    const block = blockOnHeader(view, sel.head);
    if (!block || sel.head !== block.titleTo)
      return false;
    const overrides = (_b = (_a = view.state.field(field, false)) == null ? void 0 : _a.overrides) != null ? _b : /* @__PURE__ */ new Map();
    const folded = !openWithoutCaret(block, overrides) && block.bodyTo > block.headerTo;
    if (!folded && !block.boldWrap)
      return false;
    const target = afterTitle(view.state.doc, block, overrides);
    if (target === sel.head)
      return false;
    view.dispatch({ selection: import_state2.EditorSelection.cursor(target), scrollIntoView: true, userEvent: "select" });
    return true;
  }
  function backspaceAtTitleStart(view) {
    const sel = view.state.selection.main;
    if (!sel.empty)
      return false;
    const block = blockOnHeader(view, sel.head);
    if (!block || sel.head !== block.titleFrom)
      return false;
    const keep = markerEnd(view.state.doc.sliceString(block.headerFrom, block.headerTo), block.depth - 1);
    const changes = [{ from: block.headerFrom + Math.max(0, keep), to: block.titleFrom }];
    if (block.boldWrap)
      changes.push({ from: block.titleTo, to: block.headerTo });
    view.dispatch({ changes, selection: import_state2.EditorSelection.cursor(block.headerFrom + Math.max(0, keep)), userEvent: "delete" });
    return true;
  }
  function deleteAtTitleEnd(view) {
    const sel = view.state.selection.main;
    if (!sel.empty)
      return false;
    const block = blockOnHeader(view, sel.head);
    return !!block && block.boldWrap && sel.head === block.titleTo;
  }
  function toggleUnderCaret(view) {
    var _a, _b;
    if (!host.enabled() || !livePreviewOn(host, view.state))
      return false;
    const sel = view.state.selection.main;
    const block = findBlockAt(view.state.doc, view.state.doc.lineAt(sel.head).number);
    if (!block)
      return false;
    const overrides = (_b = (_a = view.state.field(field, false)) == null ? void 0 : _a.overrides) != null ? _b : /* @__PURE__ */ new Map();
    const open = isOpen(block, [{ from: sel.from, to: sel.to, head: sel.head }], overrides);
    applyToggle(view, block.key, !open);
    return true;
  }
  function moveKey(view, how) {
    if (!host.enabled() || !livePreviewOn(host, view.state))
      return false;
    if (host.blockMoves && !host.blockMoves())
      return false;
    const sel = view.state.selection.main;
    if (!sel.empty && view.state.doc.lineAt(sel.from).number !== view.state.doc.lineAt(sel.to).number)
      return false;
    if (how === "in" || how === "out") {
      const text = view.state.doc.lineAt(sel.head).text;
      const cut = markerEnd(text, markerDepth(text));
      if (/^[ \t]/.test(cut >= 0 ? text.slice(cut) : text))
        return false;
    }
    return runBlockMove(view, how);
  }
  return [field, keepCaretVisible, keys, shortcutFromInput, blockDrag(host, field)];
}
function applyMove(view, before, r) {
  var _a, _b, _c;
  const doc = view.state.doc;
  const text = r.lines.join("\n");
  const old = doc.toString();
  let a = 0;
  while (a < old.length && a < text.length && old[a] === text[a])
    a++;
  let b = 0;
  while (b < old.length - a && b < text.length - a && old[old.length - 1 - b] === text[text.length - 1 - b])
    b++;
  const offsetLine = r.at + (before.line - before.unitStart);
  let pos = 0;
  for (let i = 0; i < offsetLine && i < r.lines.length; i++)
    pos += ((_a = r.lines[i]) != null ? _a : "").length + 1;
  const lineText = (_b = r.lines[offsetLine]) != null ? _b : "";
  const col = Math.max(markerEnd(lineText, r.cd) < 0 ? 0 : markerEnd(lineText, r.cd), before.col + (markerEnd(lineText, r.cd) - Math.max(0, before.oldCd)));
  pos += Math.min(lineText.length, Math.max(0, col));
  const effects = [];
  if (r.openHeader >= 0) {
    let hp = 0;
    for (let i = 0; i < r.openHeader; i++)
      hp += ((_c = r.lines[i]) != null ? _c : "").length + 1;
    effects.push(setToggleOpen.of({ key: hp, open: true }));
  }
  view.dispatch({
    changes: { from: a, to: old.length - b, insert: text.slice(a, text.length - b) },
    selection: import_state2.EditorSelection.cursor(pos),
    effects,
    scrollIntoView: true,
    userEvent: "move"
  });
}
function runBlockMove(view, how) {
  const doc = view.state.doc;
  const head = view.state.selection.main.head;
  const line = doc.lineAt(head);
  const lines = doc.toString().split("\n");
  const n = line.number - 1;
  const r = how === "up" ? moveUnit(lines, n, -1) : how === "down" ? moveUnit(lines, n, 1) : how === "in" ? indentUnit(lines, n) : outdentUnit(lines, n);
  if (!r)
    return false;
  const unit = unitStartAndCd(lines, n);
  const oldPrefix = markerEnd(line.text, unit.cd);
  applyMove(view, { line: n, col: head - line.from, unitStart: unit.start, oldCd: Math.max(0, oldPrefix) }, r);
  return true;
}
function unitStartAndCd(lines, n) {
  var _a, _b;
  const u = unitAt(lines, n);
  return { start: (_a = u == null ? void 0 : u.start) != null ? _a : n, cd: (_b = u == null ? void 0 : u.cd) != null ? _b : 0 };
}
function blockDrag(host, _field) {
  return import_view2.EditorView.domEventHandlers({
    pointerdown(e, view) {
      if (!dragAllowed(host, view) || e.button !== 0)
        return false;
      const onArrow = false;
      const pos = view.posAtCoords({ x: e.clientX, y: e.clientY });
      if (pos === null)
        return false;
      startDrag(view, e, view.state.doc.lineAt(pos).number - 1, onArrow);
      return false;
    }
  });
}
function startDrag(view, down, srcLine, onArrow) {
  const x0 = down.clientX;
  const y0 = down.clientY;
  let active = false;
  let ghost = null;
  let marker2 = null;
  let drop = null;
  const holdMs = down.pointerType === "mouse" ? 450 : 400;
  const startSel = view.state.selection;
  const timer = window.setTimeout(() => begin(), holdMs);
  function begin() {
    var _a, _b;
    if (active)
      return;
    active = true;
    const lines = view.state.doc.toString().split("\n");
    const u = unitAt(lines, srcLine);
    if (!u || u.blank)
      return cleanup();
    view.dom.classList.add("ntt-dragging");
    document.body.classList.add("ntt-no-select");
    try {
      (_a = window.getSelection()) == null ? void 0 : _a.removeAllRanges();
    } catch (e) {
    }
    if (!view.state.selection.eq(startSel))
      view.dispatch({ selection: startSel });
    ghost = document.createElement("div");
    ghost.className = "ntt-drag-ghost";
    const first = (_b = lines[u.start]) != null ? _b : "";
    ghost.textContent = first.replace(/^(?:>[ \t]*)*(\[![^\]]+\][+-]\s*)?/, "").replace(/\*\*/g, "") || " ";
    document.body.appendChild(ghost);
    marker2 = document.createElement("div");
    marker2.className = "ntt-drop-marker";
    document.body.appendChild(marker2);
    if (navigator.vibrate)
      try {
        navigator.vibrate(10);
      } catch (e) {
      }
  }
  function move(e) {
    if (!active) {
      const moved = Math.hypot(e.clientX - x0, e.clientY - y0);
      const arrowSlop = down.pointerType === "mouse" ? 5 : 14;
      if (onArrow && moved > arrowSlop)
        begin();
      else if (moved > (down.pointerType === "mouse" ? 8 : 12))
        return cleanup();
      if (!active)
        return;
    }
    e.preventDefault();
    if (ghost) {
      ghost.style.left = `${e.clientX + 8}px`;
      ghost.style.top = `${e.clientY - 12}px`;
    }
    drop = dropTarget(view, e.clientX, e.clientY);
    paintMarker(view, marker2, drop);
  }
  function up(e) {
    var _a, _b, _c;
    const wasActive = active;
    const d = drop;
    cleanup();
    if (!wasActive)
      return;
    lastDragEnd = Date.now();
    const eat = (c) => {
      window.removeEventListener("click", eat, true);
      if (!(c.target instanceof Node) || !view.dom.contains(c.target))
        return;
      c.preventDefault();
      c.stopPropagation();
    };
    window.addEventListener("click", eat, { capture: true });
    window.setTimeout(() => window.removeEventListener("click", eat, true), 400);
    if (!d)
      return;
    e.preventDefault();
    const lines = view.state.doc.toString().split("\n");
    const r = dropUnit(lines, srcLine, d.line, d.mode);
    if (!r)
      return;
    const u = unitAt(lines, srcLine);
    const line = view.state.doc.line(srcLine + 1);
    const start = (_a = u == null ? void 0 : u.start) != null ? _a : srcLine;
    applyMove(view, { line: start, col: markerEnd(line.text, (_b = u == null ? void 0 : u.cd) != null ? _b : 0), unitStart: start, oldCd: Math.max(0, markerEnd(line.text, (_c = u == null ? void 0 : u.cd) != null ? _c : 0)) }, r);
    view.focus();
  }
  function stopTouch(e) {
    if (active)
      e.preventDefault();
  }
  function noMenu(e) {
    if (active)
      e.preventDefault();
  }
  function noSelect(e) {
    if (active)
      e.preventDefault();
  }
  function cleanup() {
    window.clearTimeout(timer);
    active = false;
    ghost == null ? void 0 : ghost.remove();
    marker2 == null ? void 0 : marker2.remove();
    ghost = marker2 = null;
    view.dom.classList.remove("ntt-dragging");
    document.body.classList.remove("ntt-no-select");
    document.removeEventListener("selectstart", noSelect, true);
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", cleanup, true);
    window.removeEventListener("touchmove", stopTouch, true);
    window.removeEventListener("contextmenu", noMenu, true);
  }
  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", cleanup, true);
  window.addEventListener("touchmove", stopTouch, { capture: true, passive: false });
  window.addEventListener("contextmenu", noMenu, true);
  document.addEventListener("selectstart", noSelect, true);
}
function dropTarget(view, x, y) {
  const rect = view.contentDOM.getBoundingClientRect();
  const pos = view.posAtCoords({ x: Math.max(rect.left + 4, Math.min(x, rect.right - 4)), y });
  if (pos === null)
    return null;
  const line = view.state.doc.lineAt(pos);
  const lines = view.state.doc.toString().split("\n");
  const u = unitAt(lines, line.number - 1);
  if (!u)
    return null;
  const block = view.lineBlockAt(line.from);
  const top = view.documentTop + block.top;
  const frac = (y - top) / Math.max(1, block.height);
  if (u.toggle && line.number - 1 === u.start) {
    if (frac < 0.25)
      return { line: u.start, mode: "before" };
    if (frac > 0.75)
      return { line: u.start, mode: "after" };
    return { line: u.start, mode: "into" };
  }
  return { line: line.number - 1, mode: frac < 0.5 ? "before" : "after" };
}
function paintMarker(view, el2, d) {
  if (!el2)
    return;
  if (!d) {
    el2.style.display = "none";
    return;
  }
  const lines = view.state.doc.toString().split("\n");
  const u = unitAt(lines, d.line);
  const rect = view.contentDOM.getBoundingClientRect();
  const first = view.lineBlockAt(view.state.doc.line(d.line + 1).from);
  const lastLine = d.mode === "after" && u ? u.end : d.line;
  const last = view.lineBlockAt(view.state.doc.line(Math.min(lastLine + 1, view.state.doc.lines)).from);
  el2.style.display = "block";
  el2.style.left = `${rect.left}px`;
  el2.style.width = `${rect.width}px`;
  el2.classList.toggle("is-into", d.mode === "into");
  if (d.mode === "into") {
    el2.style.top = `${view.documentTop + first.top}px`;
    el2.style.height = `${first.height}px`;
  } else {
    const yy = d.mode === "before" ? view.documentTop + first.top : view.documentTop + last.bottom;
    el2.style.top = `${yy - 1}px`;
    el2.style.height = "2px";
  }
}
function tryShortcut(host, view) {
  if (!host.shortcutEnabled())
    return false;
  const sel = view.state.selection.main;
  if (!sel.empty)
    return false;
  const line = view.state.doc.lineAt(sel.head);
  if (!isShortcutTrigger(line.text, sel.head - line.from))
    return false;
  return host.insertToggleFromShortcut(view);
}

// src/notion-paste.ts
var FENCE = /^[ \t]*(```|~~~)/;
var HEADING_TOGGLE = /^(#{1,6})[ \t]+(.*?)[ \t]*\{toggle="?true"?\}[ \t]*$/;
var DETAILS_OPEN = /^<details(?:\s[^>]*)?>/i;
var DETAILS_CLOSE = /^<\/details>\s*$/i;
var CALLOUT_OPEN = /^<(callout|aside)(\s[^>]*)?>/i;
function isNotionShaped(text) {
  const src = stripFences(String(text != null ? text : "").replace(/\r\n?/g, "\n"));
  if (/^#{1,6}[ \t]+.*\{toggle="?true"?\}[ \t]*$/m.test(src))
    return true;
  if (/^[ \t]*<(callout|aside)[\s>]/im.test(src))
    return true;
  if (!/<details[\s>]/i.test(src))
    return false;
  if (/^[ \t]+\S/m.test(src))
    return true;
  let depth = 0;
  for (const m of src.matchAll(/<(\/?)details[\s>]/gi)) {
    depth += m[1] ? -1 : 1;
    if (depth > 1)
      return true;
  }
  return false;
}
function stripFences(src) {
  return src.replace(/^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[ \t]*$/gm, "");
}
function convertNotionPaste(text, opts) {
  if (!isNotionShaped(text))
    return null;
  const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
  const out = render(lines, opts).join("\n");
  return out === text ? null : out;
}
function indentOf(line) {
  let n = 0;
  for (const ch of line) {
    if (ch === "	")
      n += 4;
    else if (ch === " ")
      n += 1;
    else
      break;
  }
  return n;
}
function dedent(lines) {
  const widths = lines.filter((l) => l.trim()).map(indentOf);
  const min = widths.length ? Math.min(...widths) : 0;
  if (!min)
    return lines;
  return lines.map((l) => {
    let cut = 0;
    let i = 0;
    while (i < l.length && cut < min && (l[i] === " " || l[i] === "	")) {
      cut += l[i] === "	" ? 4 : 1;
      i++;
    }
    return l.slice(i);
  });
}
function quote(lines) {
  return lines.map((l) => l.length ? `> ${l}` : ">");
}
function cleanTitle(raw) {
  return raw.replace(/<\/?(strong|b)>/gi, "**").replace(/<\/?(em|i)>/gi, "*").replace(/<[^>]+>/g, "").trim();
}
function header(title, opts, type = opts.calloutType, foldable = true) {
  let t = cleanTitle(title);
  if (t && opts.boldSummary && !/^\*\*[\s\S]*\*\*$/.test(t))
    t = `**${t}**`;
  const fold = foldable ? opts.collapsed ? "-" : "+" : "";
  return `[!${type}]${fold}${t ? " " + t : ""}`;
}
var ICONS = [
  [/💡/u, "tip"],
  [/⚠️?|🚧/u, "warning"],
  [/❗|‼️?|🚨/u, "important"],
  [/ℹ️?/u, "info"],
  [/✅|✔️?/u, "success"],
  [/❓|🤔/u, "question"],
  [/❌|⛔/u, "danger"],
  [/📝|✏️?/u, "note"]
];
function calloutType(attrs) {
  var _a, _b;
  const icon = (_b = (_a = /icon="([^"]*)"/.exec(attrs)) == null ? void 0 : _a[1]) != null ? _b : attrs;
  for (const [re, type] of ICONS)
    if (re.test(icon))
      return type;
  return "note";
}
function pushBlock(out, block) {
  if (out.length && out[out.length - 1].trim() !== "")
    out.push("");
  out.push(...block);
}
function render(lines, opts) {
  var _a, _b;
  const out = [];
  let afterBlock = false;
  let i = 0;
  const emitText = (l) => {
    if (afterBlock && l.trim() !== "" && out.length && out[out.length - 1].trim() !== "")
      out.push("");
    afterBlock = false;
    out.push(l);
  };
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    const fence = FENCE.exec(line);
    if (fence) {
      const mark = fence[1];
      emitText(line);
      i++;
      while (i < lines.length) {
        out.push(lines[i]);
        if (lines[i].trim().startsWith(mark)) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (DETAILS_OPEN.test(trimmed)) {
      let rest = trimmed.replace(DETAILS_OPEN, "").trim();
      i++;
      let title = "";
      if (!rest) {
        while (i < lines.length && !lines[i].trim())
          i++;
        if (i < lines.length && /^<summary>/i.test(lines[i].trim()))
          rest = lines[i++].trim();
      }
      const sum = /^<summary>([\s\S]*?)<\/summary>(.*)$/i.exec(rest);
      const body = [];
      if (sum) {
        title = sum[1];
        if (sum[2].trim())
          body.push(sum[2].trim());
      } else if (rest)
        body.push(rest);
      let depth = 1;
      let inFence = null;
      while (i < lines.length) {
        const t = lines[i].trim();
        const f = FENCE.exec(lines[i]);
        if (inFence) {
          if (t.startsWith(inFence))
            inFence = null;
        } else if (f)
          inFence = f[1];
        else if (DETAILS_OPEN.test(t))
          depth++;
        else if (DETAILS_CLOSE.test(t) && --depth === 0) {
          i++;
          break;
        }
        body.push(lines[i]);
        i++;
      }
      pushBlock(out, [`> ${header(title, opts)}`, ...quote(trimBlank(render(dedent(body), opts)))]);
      afterBlock = true;
      continue;
    }
    const co = CALLOUT_OPEN.exec(trimmed);
    if (co) {
      const tag = co[1].toLowerCase();
      const close = new RegExp(`</${tag}>\\s*$`, "i");
      let rest = trimmed.slice(co[0].length);
      i++;
      const body = [];
      if (close.test(rest))
        rest = rest.replace(close, "");
      else {
        while (i < lines.length && !close.test(lines[i].trim()))
          body.push(lines[i++]);
        const last = ((_a = lines[i]) != null ? _a : "").trim().replace(close, "");
        if (last)
          body.push(last);
        i++;
      }
      if (rest.trim())
        body.unshift(rest.trim());
      pushBlock(out, [`> ${header("", opts, calloutType((_b = co[2]) != null ? _b : ""), false)}`, ...quote(trimBlank(render(dedent(body), opts)))]);
      afterBlock = true;
      continue;
    }
    const ht = HEADING_TOGGLE.exec(line);
    if (ht) {
      i++;
      const body = [];
      while (i < lines.length) {
        const l = lines[i];
        if (l.trim() === "") {
          let j = i;
          while (j < lines.length && lines[j].trim() === "")
            j++;
          if (j < lines.length && indentOf(lines[j]) > 0) {
            body.push(...lines.slice(i, j));
            i = j;
            continue;
          }
          break;
        }
        if (indentOf(l) === 0)
          break;
        body.push(l);
        i++;
      }
      let htTitle = cleanTitle(ht[2]);
      if (htTitle && opts.boldSummary && !/^\*\*[\s\S]*\*\*$/.test(htTitle))
        htTitle = `**${htTitle}**`;
      pushBlock(out, [`> ${header(`${ht[1]} ${htTitle}`, { ...opts, boldSummary: false })}`, ...quote(trimBlank(render(dedent(body), opts)))]);
      afterBlock = true;
      continue;
    }
    emitText(line);
    i++;
  }
  return out;
}
function trimBlank(lines) {
  let a = 0;
  let b = lines.length;
  while (a < b && !lines[a].trim())
    a++;
  while (b > a && !lines[b - 1].trim())
    b--;
  return lines.slice(a, b);
}
function onOwnLine(converted, textBeforeCaret) {
  return textBeforeCaret.trim() && converted.startsWith(">") ? "\n" + converted : converted;
}

// src/feature-guide.ts
var import_obsidian = require("obsidian");
var FEATURE_FAMILIES = [
  { name: "\u270D\uFE0F Writing toggles", what: "Notion jaise toggles: > + space se naya toggle, Enter se agla, Indent/Outdent, MCQ / match / numbered toggle, <details> paste auto-convert.", how: "Note me likho; Tools button ya command 'Toggle (smart add)'." },
  { name: "\u{1F534}\u{1F7E1}\u{1F7E2} Grading", what: "Har toggle ko red (weak) / yellow / green (strong) mark karo; filter se sirf ek colour dekho.", how: "'Colour (red \u2192 yellow \u2192 green)' ya 'Grade: mark & filter red / yellow / green'." },
  { name: "\u{1F4DC} Autoscroll", what: "Note khud scroll hota hai, har question par rukta hai, answer kholta / band karta hai. Speed, direction, pause, colour filter, route/shuffle, Smoothness.", how: "Floating button tap = start/pause; long-press = quick controls sheet." },
  { name: "\u{1F914} Think mode", what: "Question par countdown; timer khatam \u2192 arrow khulta hai aur answer dikhta hai; phir answer read time.", how: "Sheet / Settings \u2192 Think time (sec), ya title me \u23F130." },
  { name: "\u{1F4C2} Answers open / close all", what: "Poore note ke answers ek tap me kholo ya band; autoscroll bhi isko maanta hai.", how: "Sheet \u2192 'Answers \u2014 open / close all'." },
  { name: "\u23F1 Quiz & Recall", what: "Timed quiz (question \u2192 reveal \u2192 next), recall session timer, spaced-repetition review, weak-toggle stats.", how: "'Quiz (timed question run)', 'Recall', 'Review'." },
  { name: "\u{1F399} Voice", what: "Bol kar likho (Hindi / English / Hinglish), offline me audio save, baad me auto-likhna, self-test.", how: "Mic button; 'Voice mode: self-test'." },
  { name: "\u{1F3A8} Look", what: "Notion look ya native callouts, toggle numbers, colours.", how: "'Look: \u2026' commands." },
  { name: "\u{1F50E} Research", what: "Web research se notes (alag research server chahiye).", how: "'Research: \u2026' commands." }
];
var FeatureGuideModal = class extends import_obsidian.Modal {
  constructor(app) {
    super(app);
  }
  onOpen() {
    this.titleEl.setText("Notion Toggle \u2014 feature guide");
    for (const f of FEATURE_FAMILIES) {
      const box = this.contentEl.createDiv({ cls: "ntt-guide-item" });
      box.createEl("h4", { text: f.name });
      box.createEl("p", { text: f.what });
      box.createEl("p", { text: `Kaise: ${f.how}`, cls: "setting-item-description" });
    }
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/indent-bridge.ts
var CORE_INDENT_ID = "editor:indent-list";
var CORE_UNINDENT_ID = "editor:unindent-list";
function indentOwner(lines, n) {
  var _a;
  const text = (_a = lines[n]) != null ? _a : "";
  const cut = markerEnd(text, markerDepth(text));
  if (/^[ \t]/.test(cut >= 0 ? text.slice(cut) : text))
    return "list";
  const unit = unitAt(lines, n);
  if (unit && (unit.toggle || unit.cd > 0))
    return "toggle";
  return "plain";
}
function planCorePress(lines, n, how) {
  const owner = indentOwner(lines, n);
  if (owner !== "toggle")
    return "original";
  const unit = unitAt(lines, n);
  if (!unit || unit.blank)
    return "noop";
  return how === "in" || unit.cd > 0 ? "move" : "noop";
}
var NO_TOGGLE_ABOVE = "Nothing to nest under \u2014 put a toggle above this one first.";
var AT_TOP_LEVEL = "Already at the top level.";
function takeOverPress(host, editor, how) {
  var _a, _b;
  if (!host.enabled())
    return false;
  const lines = editor.getValue().split("\n");
  const n = editor.getCursor().line;
  const plan = planCorePress(lines, n, how);
  if (plan === "original")
    return false;
  if (plan === "noop") {
    if (!((_b = (_a = unitAt(lines, n)) == null ? void 0 : _a.blank) != null ? _b : false))
      host.notify(how === "in" ? NO_TOGGLE_ABOVE : AT_TOP_LEVEL);
    return true;
  }
  const cm = editor.cm;
  if (!cm)
    return false;
  if (!runBlockMove(cm, how))
    host.notify(how === "in" ? NO_TOGGLE_ABOVE : AT_TOP_LEVEL);
  return true;
}
function installIndentBridge(host) {
  const registry = host.registry;
  if (!registry)
    return;
  const pairs = [
    [CORE_INDENT_ID, "in"],
    [CORE_UNINDENT_ID, "out"]
  ];
  for (const [id, how] of pairs) {
    const cmd = registry[id];
    if (!cmd)
      continue;
    const orig = {
      callback: cmd.callback,
      checkCallback: cmd.checkCallback,
      editorCallback: cmd.editorCallback,
      editorCheckCallback: cmd.editorCheckCallback
    };
    if (orig.editorCallback) {
      cmd.editorCallback = (editor, view) => {
        var _a;
        return takeOverPress(host, editor, how) ? void 0 : (_a = orig.editorCallback) == null ? void 0 : _a.call(cmd, editor, view);
      };
    }
    if (orig.editorCheckCallback) {
      cmd.editorCheckCallback = (checking, editor, view) => {
        var _a;
        if (!checking && takeOverPress(host, editor, how))
          return true;
        return (_a = orig.editorCheckCallback) == null ? void 0 : _a.call(cmd, checking, editor, view);
      };
    }
    if (orig.callback) {
      cmd.callback = () => {
        var _a;
        const editor = host.activeEditor();
        if (editor && takeOverPress(host, editor, how))
          return void 0;
        return (_a = orig.callback) == null ? void 0 : _a.call(cmd);
      };
    }
    if (orig.checkCallback) {
      cmd.checkCallback = (checking) => {
        var _a;
        if (!checking) {
          const editor = host.activeEditor();
          if (editor && takeOverPress(host, editor, how))
            return true;
        }
        return (_a = orig.checkCallback) == null ? void 0 : _a.call(cmd, checking);
      };
    }
    host.register(() => {
      const live = registry[id];
      if (!live)
        return;
      live.callback = orig.callback;
      live.checkCallback = orig.checkCallback;
      live.editorCallback = orig.editorCallback;
      live.editorCheckCallback = orig.editorCheckCallback;
    });
  }
}

// src/naming.ts
var PRIMARY_IDS = [
  "toggle-list",
  "shove-into-toggle",
  "move-out-of-toggle",
  "tools-menu",
  "smart-toggle",
  "smart-colour",
  "smart-recall",
  "smart-review",
  "smart-autoscroll",
  "smart-quiz",
  "scroll-stats"
];
var PRIMARY_NAMES = {
  "toggle-list": "Toggle list",
  // v1.8.23 — Notion's two nesting actions, as their own toolbar buttons. The
  // IDs are the v1.8.9 "shove / move out" commands, so hotkeys and toolbar
  // entries made before the rename keep working.
  "shove-into-toggle": "Indent (nest under the toggle above)",
  "move-out-of-toggle": "Outdent (move out one level)",
  "tools-menu": "Tools",
  "smart-toggle": "Toggle (smart add)",
  "smart-colour": "Colour (red \u2192 yellow \u2192 green)",
  "smart-recall": "Recall (start / pause session)",
  "smart-review": "Review (spaced repetition)",
  "smart-autoscroll": "Autoscroll (start / pause revision)",
  "smart-quiz": "Quiz (timed question run)",
  "scroll-stats": "Autoscroll: revision stats (weak toggles)"
};
var INDENT_COMMAND_ID = "shove-into-toggle";
var OUTDENT_COMMAND_ID = "move-out-of-toggle";
function isPrimary(id) {
  return PRIMARY_IDS.includes(id);
}
var RESEARCH_PREFIX = "research-";
function isResearchCommand(id) {
  return id.startsWith(RESEARCH_PREFIX);
}
var FRIENDLY_NAMES = {
  "review-color-filter": "Grade: mark & filter red / yellow / green",
  "callout-appearance-filter": "Look: choose which callout types look native",
  "toggle-appearance": "Look: Notion toggles \u2194 native callouts",
  "quiz-perf-report": "Quiz: performance report",
  "toggle-number-appearance": "Look: toggle numbers (this note)",
  "answers-open-all": "Answers: open all",
  "answers-close-all": "Answers: close all",
  "autoscroll-sheet": "Autoscroll: quick controls",
  "feature-guide": "Feature guide (what this plugin can do)"
};
function commandName(id, legacyName, minimal) {
  if (isPrimary(id))
    return PRIMARY_NAMES[id];
  if (minimal && FRIENDLY_NAMES[id])
    return FRIENDLY_NAMES[id];
  if (!minimal)
    return legacyName;
  if (isResearchCommand(id))
    return legacyName;
  if (legacyName.startsWith("Advanced: "))
    return legacyName;
  return `Advanced: ${legacyName}`;
}

// src/look-filter-modal.ts
var import_obsidian2 = require("obsidian");

// src/toggle-colors.ts
var CALLOUT_TYPES = ["question", "info", "note", "abstract", "tip", "warning", "success"];
var TOGGLE_COLORS = [
  { id: "default", label: "Default (callout type below)", callout: "" },
  { id: "red", label: "\u{1F534} Red \u2014 hard / stop", callout: "recall-red" },
  { id: "yellow", label: "\u{1F7E1} Yellow \u2014 revise", callout: "recall-yellow" },
  { id: "green", label: "\u{1F7E2} Green \u2014 mastered", callout: "recall-green" },
  { id: "blue", label: "\u{1F535} Blue \u2014 concept", callout: "recall-blue" },
  { id: "purple", label: "\u{1F7E3} Purple \u2014 theory", callout: "recall-purple" },
  { id: "orange", label: "\u{1F7E0} Orange \u2014 formula", callout: "recall-orange" },
  { id: "gray", label: "\u26AA Gray \u2014 extra", callout: "recall-gray" },
  { id: "plain", label: "\u2B1B Black / plain \u2014 clean Notion look", callout: "recall-plain" }
];
function calloutForColor(colorId, fallback) {
  const found = TOGGLE_COLORS.find((c) => c.id === colorId);
  return found && found.callout ? found.callout : fallback;
}

// src/look-filter.ts
var NATIVE_CALLOUT_CLASS = "ntt-native-callout";
var CALLOUT_LOOK_OPTIONS = [...CALLOUT_TYPES.map((type) => ({ type, label: type[0].toUpperCase() + type.slice(1) })), ...TOGGLE_COLORS.filter((c) => c.callout).map((c) => ({ type: c.callout, label: c.label }))];
function normalizeCalloutTypes(types) {
  return Array.from(new Set((types != null ? types : []).map((t) => t.trim().toLowerCase()).filter(Boolean)));
}
function usesNotionLook(type, settings) {
  return settings.notionLook && !normalizeCalloutTypes(settings.calloutLookTypes).includes(type.trim().toLowerCase());
}
function toggleUsesNotion(type, title, settings, path = "", ordinal) {
  var _a, _b, _c;
  const rule = (_a = settings.toggleLookRules) == null ? void 0 : _a[path], n = (_b = titleNumber(title)) != null ? _b : ordinal;
  if (rule && n !== void 0 && ((_c = parseToggleNumbers(rule.numbers)) == null ? void 0 : _c.some(([a, b]) => n >= a && n <= b)))
    return rule.look === "notion";
  return usesNotionLook(type, settings);
}
var SELECTOR = ".callout.is-collapsible[data-callout], details";
function titleOf(el2) {
  var _a, _b, _c;
  return (_c = (_b = (_a = el2.querySelector(el2.tagName.toLowerCase() === "details" ? ":scope > summary" : ":scope > .callout-title > .callout-title-inner")) == null ? void 0 : _a.textContent) == null ? void 0 : _b.trim()) != null ? _c : "";
}
function plainTitle(title) {
  return title.replace(/\*\*|__|`/g, "").trim();
}
function assignSourceOrdinals(root, text, path, lineStart) {
  var _a, _b;
  const headers = sourceToggleHeaders(text);
  const found = Array.from(root.querySelectorAll(SELECTOR));
  if (root instanceof HTMLElement && root.matches(SELECTOR))
    found.unshift(root);
  for (const el2 of found) {
    el2.dataset.nttLookPath = path;
    const dataLine = (_a = el2.closest("[data-line]")) == null ? void 0 : _a.dataset.line;
    const line = dataLine !== void 0 ? Number(dataLine) : el2 === root ? lineStart : void 0;
    const matches = headers.filter((h) => plainTitle(h.title) === titleOf(el2));
    const source = (_b = headers.find((h) => line !== void 0 && h.line === line && plainTitle(h.title) === titleOf(el2))) != null ? _b : matches.length === 1 ? matches[0] : void 0;
    if (source)
      el2.dataset.nttLookOrdinal = String(source.ordinal);
    else
      delete el2.dataset.nttLookOrdinal;
  }
}
function paintCalloutLooks(root, settings, path = "") {
  var _a, _b, _c, _d, _e, _f;
  const found = Array.from(root.querySelectorAll(SELECTOR));
  if (root instanceof HTMLElement && root.matches(SELECTOR))
    found.unshift(root);
  for (const el2 of new Set(found)) {
    const sourcePath = path || ((_a = el2.closest("[data-ntt-look-path]")) == null ? void 0 : _a.dataset.nttLookPath) || "";
    const native = !toggleUsesNotion((_b = el2.dataset.callout) != null ? _b : "details", titleOf(el2), settings, sourcePath, el2.dataset.nttLookOrdinal ? Number(el2.dataset.nttLookOrdinal) : void 0);
    el2.classList.toggle(NATIVE_CALLOUT_CLASS, native);
    el2.classList.toggle("ntt-notion-callout", !native);
    const filter = (_d = (_c = settings.reviewColorFilters) == null ? void 0 : _c[sourcePath]) != null ? _d : [];
    const grade = ((_f = (_e = el2.dataset.callout) != null ? _e : el2.className.split(/\s+/).find((c) => c.startsWith("recall-"))) != null ? _f : "").replace(/^recall-/, "");
    const nested = Array.from(el2.querySelectorAll(SELECTOR)).some((c) => {
      var _a2;
      return filter.includes(((_a2 = c.dataset.callout) != null ? _a2 : "").replace(/^recall-/, ""));
    });
    el2.classList.toggle("ntt-review-filtered-out", filter.length > 0 && !filter.includes(grade) && !nested);
  }
  return new Set(found).size;
}
function watchCalloutLooks(root, repaint) {
  let frame = 0, disposed = false;
  const observer = new MutationObserver(() => {
    if (frame || disposed)
      return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!disposed)
        repaint();
    });
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["data-callout", "data-line"] });
  repaint();
  return () => {
    disposed = true;
    observer.disconnect();
    if (frame)
      cancelAnimationFrame(frame);
  };
}
function calloutLookSummary(s) {
  if (!s.notionLook)
    return "Every type: native callout";
  const count = normalizeCalloutTypes(s.calloutLookTypes).length;
  return count ? `${count} type${count === 1 ? "" : "s"}: native callout; others: Notion toggle` : "Every type: Notion toggle";
}

// src/look-filter-modal.ts
var CalloutFormatModal = class extends import_obsidian2.Modal {
  constructor(app, selected, onChange) {
    super(app);
    this.onChange = onChange;
    this.selected = normalizeCalloutTypes(selected);
  }
  onOpen() {
    this.setTitle("Callout format filter");
    this.contentEl.addClass("ntt-callout-format-modal");
    this.contentEl.createDiv({
      cls: "setting-item-description",
      text: "Checked types show Obsidian's icon, colour box and chevron. Unchecked types use the plain Notion toggle. No note text is changed."
    });
    new import_obsidian2.Setting(this.contentEl).setName("Quick selection").setDesc("All Notion also turns Notion appearance back on. Number-specific choices, if any, still take priority.").addButton((button3) => button3.setButtonText("All Notion").onClick(async () => {
      this.selected = [];
      await this.onChange([]);
      this.renderList();
    })).addButton((button3) => button3.setButtonText("All callouts").onClick(async () => {
      this.selected = CALLOUT_LOOK_OPTIONS.map((option) => option.type);
      await this.onChange(this.selected);
      this.renderList();
    }));
    const list = this.contentEl.createDiv({ cls: "ntt-callout-format-list" });
    this.renderList(list);
  }
  renderList(existing) {
    const list = existing != null ? existing : this.contentEl.querySelector(".ntt-callout-format-list");
    if (!list)
      return;
    list.empty();
    for (const option of CALLOUT_LOOK_OPTIONS) {
      new import_obsidian2.Setting(list).setName(option.label).setDesc(option.type).addToggle((toggle) => toggle.setValue(this.selected.includes(option.type)).onChange(async (checked) => {
        this.selected = checked ? normalizeCalloutTypes([...this.selected, option.type]) : this.selected.filter((type) => type !== option.type);
        await this.onChange(this.selected);
      }));
    }
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/review-format-modal.ts
var import_obsidian3 = require("obsidian");
var ToggleNumberFormatModal = class extends import_obsidian3.Modal {
  constructor(app, rule, apply) {
    super(app);
    this.rule = rule;
    this.apply = apply;
  }
  onOpen() {
    var _a, _b, _c, _d;
    this.setTitle("Toggle numbers: appearance");
    this.contentEl.addClass("ntt-review-modal");
    let numbers = (_b = (_a = this.rule) == null ? void 0 : _a.numbers) != null ? _b : "", look = (_d = (_c = this.rule) == null ? void 0 : _c.look) != null ? _d : "callout";
    new import_obsidian3.Setting(this.contentEl).setName("Numbers / ranges").setDesc("Q6\u2013Q11, 13. Printed numbers first; otherwise source order. One selection per note.").addText((c) => c.setPlaceholder("6-11, 13").setValue(numbers).onChange((v) => {
      numbers = v;
    }));
    new import_obsidian3.Setting(this.contentEl).setName("Selected toggles").addDropdown((c) => c.addOption("callout", "Native callouts").addOption("notion", "Notion toggles").setValue(look).onChange((v) => {
      look = v === "notion" ? "notion" : "callout";
    }));
    new import_obsidian3.Setting(this.contentEl).setName("Apply to this note").addButton((c) => c.setButtonText("Apply").setCta().onClick(async () => {
      var _a2;
      if (!((_a2 = parseToggleNumbers(numbers)) == null ? void 0 : _a2.length)) {
        new import_obsidian3.Notice("Enter valid ranges such as 6-11, 13.");
        return;
      }
      await this.apply({ numbers: numbers.trim(), look });
      this.close();
    })).addButton((c) => c.setButtonText("Reset this note").onClick(async () => {
      await this.apply(void 0);
      this.close();
    }));
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ReviewColorModal = class extends import_obsidian3.Modal {
  constructor(app, filter, setFilter, grade) {
    super(app);
    this.filter = filter;
    this.setFilter = setFilter;
    this.grade = grade;
  }
  onOpen() {
    this.setTitle("Review: red / yellow / green");
    this.contentEl.addClass("ntt-review-modal");
    let numbers = "", grade = "red";
    new import_obsidian3.Setting(this.contentEl).setName("Grade toggle numbers").setDesc("Ungraded cards appear under All. Choose numbers to grade them first.").addText((c) => c.setPlaceholder("6-11, 13").onChange((v) => {
      numbers = v;
    }));
    new import_obsidian3.Setting(this.contentEl).setName("Grade").addDropdown((c) => c.addOption("red", "\u{1F534} Red \u2014 didn\u2019t know").addOption("yellow", "\u{1F7E1} Yellow \u2014 half known").addOption("green", "\u{1F7E2} Green \u2014 known").onChange((v) => {
      grade = v === "yellow" ? "yellow" : v === "green" ? "green" : "red";
    })).addButton((c) => c.setButtonText("Grade selected").onClick(async () => {
      var _a;
      if (!((_a = parseToggleNumbers(numbers)) == null ? void 0 : _a.length)) {
        new import_obsidian3.Notice("Enter valid ranges such as 6-11, 13.");
        return;
      }
      try {
        new import_obsidian3.Notice(`${await this.grade(numbers, grade)} toggle(s) graded ${grade}.`);
      } catch (e) {
        new import_obsidian3.Notice("Could not grade this note. Nothing was discarded; try again.");
      }
    }));
    new import_obsidian3.Setting(this.contentEl).setName("Visible cards").setDesc("Browse-only filter for this note. Quiz/autoscroll use their own filters.").addDropdown((c) => c.addOption("all", "\u26AA All").addOption("red", "\u{1F534} Red").addOption("yellow", "\u{1F7E1} Yellow").addOption("green", "\u{1F7E2} Green").addOption("weak", "\u{1F534}\u{1F7E1} Red + Yellow").addOption("graded", "\u{1F534}\u{1F7E1}\u{1F7E2} All graded").setValue(this.filter.length === 1 ? this.filter[0] : this.filter.length === 2 ? "weak" : this.filter.length === 3 ? "graded" : "all").onChange(async (v) => {
      await this.setFilter(v === "all" ? [] : v === "weak" ? ["red", "yellow"] : v === "graded" ? ["red", "yellow", "green"] : [v]);
    }));
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/notion-writing.ts
var DEFAULT_NOTION_WRITING = {
  cleanEditing: true,
  notionLook: true,
  calloutLookTypes: [],
  toggleLookRules: {},
  reviewColorFilters: {},
  notionShortcut: true,
  convertDetailsOnPaste: true,
  detailsNudge: true,
  cleanMoreChip: false,
  blockMoves: true,
  convertNotionPaste: true
};
var NOTION_LOOK_CLASS = "ntt-notion-look";
function calloutMode(plugin) {
  return plugin.settings.format === "callout";
}
function applyNotionLook(plugin) {
  document.body.classList.toggle(NOTION_LOOK_CLASS, plugin.settings.notionLook);
  paintOpenViews(plugin);
}
function refreshNotionLook(plugin) {
  var _a, _b;
  applyNotionLook(plugin);
  plugin.app.workspace.updateOptions();
  (_b = (_a = plugin.app.workspace).iterateAllLeaves) == null ? void 0 : _b.call(_a, (leaf) => {
    var _a2, _b2;
    if (!(leaf.view instanceof import_obsidian4.MarkdownView))
      return;
    const preview = leaf.view.previewMode;
    if (preview == null ? void 0 : preview.rerender)
      preview.rerender(true);
    else
      (_b2 = (_a2 = preview == null ? void 0 : preview.renderer) == null ? void 0 : _a2.rerender) == null ? void 0 : _b2.call(_a2, true);
  });
}
function openCalloutFormat(plugin, onChanged) {
  new CalloutFormatModal(plugin.app, plugin.settings.calloutLookTypes, async (types) => {
    plugin.settings.notionLook = true;
    plugin.settings.calloutLookTypes = types;
    onChanged == null ? void 0 : onChanged();
    refreshNotionLook(plugin);
    await plugin.saveSettings();
  }).open();
}
function insertToggleFromShortcut(plugin, view) {
  const sel = view.state.selection.main;
  const line = view.state.doc.lineAt(sel.head);
  if (line.text !== ">")
    return false;
  const above = [];
  for (let n = 1; n < line.number; n++)
    above.push(view.state.doc.line(n).text);
  const plan = newTogglePlan({
    header: plugin.toggleHeader(""),
    format: "callout",
    lineHasText: false,
    collapsed: plugin.settings.defaultCollapsed,
    boldSummary: plugin.settings.boldSummary,
    numbered: plugin.settings.numberedByDefault,
    nextNumber: nextToggleNumber(above)
  });
  view.dispatch({
    changes: { from: line.from, to: line.to, insert: plan.block },
    selection: { anchor: line.from + plan.ch },
    scrollIntoView: true,
    userEvent: "input"
  });
  return true;
}
var nudged = /* @__PURE__ */ new WeakMap();
async function offerDetailsConversion(plugin, file) {
  if (!file || !plugin.settings.detailsNudge || !calloutMode(plugin))
    return;
  if (file.extension !== "md")
    return;
  let seen = nudged.get(plugin);
  if (!seen)
    nudged.set(plugin, seen = /* @__PURE__ */ new Set());
  if (seen.has(file.path))
    return;
  const text = await plugin.app.vault.cachedRead(file);
  const count = detailsBlockCount(text);
  if (count === 0)
    return;
  seen.add(file.path);
  const frag = document.createDocumentFragment();
  const box = frag.createDiv({ cls: "ntt-details-nudge" });
  box.createDiv({
    text: count === 1 ? "This note has 1 <details> block." : `This note has ${count} <details> blocks.`
  });
  box.createDiv({ cls: "ntt-details-nudge-hint", text: "Turn them into toggles you can open with an arrow?" });
  const row = box.createDiv({ cls: "ntt-details-nudge-actions" });
  const notice = new import_obsidian4.Notice(frag, 15e3);
  row.createEl("button", { text: "Convert to toggles", cls: "mod-cta" }).addEventListener("click", () => {
    var _a;
    const view = plugin.app.workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
    const editor = ((_a = view == null ? void 0 : view.file) == null ? void 0 : _a.path) === file.path ? view.editor : null;
    if (!editor) {
      new import_obsidian4.Notice('Open the note in editing mode, then run "Convert <details> blocks to callouts".');
      notice.hide();
      return;
    }
    const doc = editor.getValue();
    const converted = convertDetailsToCallouts(
      doc,
      plugin.activeCallout(),
      plugin.settings.defaultCollapsed,
      plugin.settings.boldSummary
    );
    if (converted !== doc)
      editor.setValue(converted);
    new import_obsidian4.Notice("Done \u2014 every <details> block is now a toggle.");
    notice.hide();
  });
  row.createEl("button", { text: "Not now" }).addEventListener("click", () => notice.hide());
}
function cleanLayerOwnsEnter(plugin, state, lineNumber, head) {
  if (!plugin.settings.cleanEditing || !calloutMode(plugin))
    return false;
  const live = typeof state.field === "function" ? state.field(import_obsidian4.editorLivePreviewField, false) : void 0;
  if (live === false)
    return false;
  return cleanOwnsEnter(state.doc, lineNumber, head);
}
function uninstallNotionWriting() {
  releaseCleanToggles();
}
function installNotionWriting(plugin) {
  var _a;
  plugin.addCommand({ id: "feature-guide", name: "Feature guide (what this plugin can do)", icon: "book-open", callback: () => new FeatureGuideModal(plugin.app).open() });
  plugin.registerMarkdownPostProcessor((el2, ctx) => {
    var _a2, _b, _c, _d;
    const root = (_a2 = el2.closest(".markdown-preview-view, .markdown-source-view")) != null ? _a2 : el2;
    root.dataset.nttLookPath = (_b = ctx == null ? void 0 : ctx.sourcePath) != null ? _b : "";
    const section = ctx == null ? void 0 : ctx.getSectionInfo(el2);
    if (section) {
      sourceByRoot.set(root, section.text);
      assignSourceOrdinals(el2, section.text, (_c = ctx == null ? void 0 : ctx.sourcePath) != null ? _c : "", section.lineStart);
    }
    paintCalloutLooks(el2, plugin.settings, (_d = ctx == null ? void 0 : ctx.sourcePath) != null ? _d : "");
  });
  plugin.register(watchCalloutLooks(document.body, () => paintOpenViews(plugin)));
  plugin.registerEvent(plugin.app.workspace.on("layout-change", () => paintOpenViews(plugin)));
  plugin.registerEvent(plugin.app.workspace.on("active-leaf-change", () => paintOpenViews(plugin)));
  plugin.addCommand({ id: "toggle-number-appearance", name: "Appearance: choose toggle numbers (this note)", icon: "list-filter", callback: () => openNumberFormat(plugin) });
  plugin.addCommand({ id: "review-color-filter", name: "Review: grade and filter red / yellow / green", icon: "list-filter", callback: () => openReviewColors(plugin) });
  plugin.addCommand({
    id: "toggle-appearance",
    icon: "panel-top",
    name: "Appearance: Notion toggles \u2194 native callouts",
    callback: async () => {
      plugin.settings.notionLook = !plugin.settings.notionLook;
      plugin.settings.calloutLookTypes = [];
      plugin.settings.toggleLookRules = {};
      refreshNotionLook(plugin);
      await plugin.saveSettings();
      new import_obsidian4.Notice(plugin.settings.notionLook ? "Notion toggle look ON." : "Native callout look ON \u2014 every type.");
    }
  });
  plugin.addCommand({
    id: "callout-appearance-filter",
    icon: "list-filter",
    name: "Appearance: choose native callout types",
    callback: () => openCalloutFormat(plugin)
  });
  plugin.registerEditorExtension(
    cleanTogglesExtension({
      livePreviewField: import_obsidian4.editorLivePreviewField,
      enabled: () => {
        var _a2;
        return plugin.settings.cleanEditing && plugin.settings.notionLook && !plugin.settings.calloutLookTypes.length && !Object.keys((_a2 = plugin.settings.toggleLookRules) != null ? _a2 : {}).length && calloutMode(plugin);
      },
      shortcutEnabled: () => plugin.settings.notionShortcut && calloutMode(plugin),
      insertToggleFromShortcut: (view) => insertToggleFromShortcut(plugin, view),
      moreChip: () => plugin.settings.cleanMoreChip,
      autoContinue: () => plugin.settings.autoContinue,
      blockMoves: () => plugin.settings.blockMoves !== false,
      newToggleFold: () => plugin.settings.defaultCollapsed ? "-" : "+"
    })
  );
  const moves = [
    ["up", "move-block-up", "Move block up", "arrow-up"],
    ["down", "move-block-down", "Move block down", "arrow-down"],
    ["in", INDENT_COMMAND_ID, "Indent (nest under the toggle above)", "indent"],
    ["out", OUTDENT_COMMAND_ID, "Outdent (move out one level)", "outdent"]
  ];
  for (const [how, id, name, icon] of moves) {
    plugin.addCommand({
      id,
      name,
      icon,
      editorCallback: (editor) => {
        const cm = editor.cm;
        if (!cm || !runBlockMove(cm, how)) {
          new import_obsidian4.Notice(how === "in" ? NO_TOGGLE_ABOVE : how === "out" ? AT_TOP_LEVEL : "Nothing to move here.");
        }
      }
    });
  }
  installIndentBridge({
    registry: (_a = plugin.app.commands) == null ? void 0 : _a.commands,
    activeEditor: () => {
      var _a2, _b;
      return (_b = (_a2 = plugin.app.workspace.getActiveViewOfType(import_obsidian4.MarkdownView)) == null ? void 0 : _a2.editor) != null ? _b : null;
    },
    enabled: () => plugin.settings.blockMoves !== false && calloutMode(plugin),
    notify: (message) => void new import_obsidian4.Notice(message),
    register: (cleanup) => plugin.register(cleanup)
  });
  plugin.registerEvent(
    plugin.app.workspace.on("editor-paste", (evt, editor) => {
      var _a2, _b;
      if (evt.defaultPrevented || !calloutMode(plugin))
        return;
      const text = (_b = (_a2 = evt.clipboardData) == null ? void 0 : _a2.getData("text/plain")) != null ? _b : "";
      const opts = {
        calloutType: plugin.activeCallout(),
        collapsed: plugin.settings.defaultCollapsed,
        boldSummary: plugin.settings.boldSummary
      };
      const fromNotion = plugin.settings.convertNotionPaste !== false ? convertNotionPaste(text, opts) : null;
      const converted = fromNotion != null ? fromNotion : plugin.settings.convertDetailsOnPaste ? convertPastedText(text, opts) : null;
      if (!converted)
        return;
      evt.preventDefault();
      const cur = editor.getCursor("from");
      editor.replaceSelection(onOwnLine(converted, editor.getLine(cur.line).slice(0, cur.ch)));
      new import_obsidian4.Notice(fromNotion ? "Pasted from Notion \u2014 toggles, headings and callouts kept." : "Pasted <details> blocks were turned into toggles.");
    })
  );
  plugin.registerEvent(plugin.app.workspace.on("file-open", (file) => {
    paintOpenViews(plugin);
    void offerDetailsConversion(plugin, file);
  }));
  plugin.addCommand({
    id: "toggle-default-state",
    icon: "chevrons-up-down",
    name: "Toggle: open by default \u2194 closed by default (this toggle)",
    editorCallback: (editor) => {
      const found = plugin.findHeaderLine(editor);
      if (!found) {
        new import_obsidian4.Notice("Put the cursor inside a toggle first.");
        return;
      }
      const flipped = flipFoldMarker(found.text);
      if (flipped === found.text) {
        new import_obsidian4.Notice("This works with callout toggles only.");
        return;
      }
      editor.setLine(found.line, flipped);
      new import_obsidian4.Notice(/\]\+/.test(flipped) ? "This toggle now opens by default." : "This toggle now starts closed.");
    }
  });
  applyNotionLook(plugin);
  plugin.register(() => {
    document.body.classList.remove(NOTION_LOOK_CLASS);
    document.querySelectorAll(".ntt-native-callout, .ntt-notion-callout, .ntt-review-filtered-out").forEach((el2) => el2.classList.remove("ntt-native-callout", "ntt-notion-callout", "ntt-review-filtered-out"));
  });
}
var sourceByRoot = /* @__PURE__ */ new WeakMap();
function paintOpenViews(plugin) {
  var _a, _b;
  (_b = (_a = plugin.app.workspace).iterateAllLeaves) == null ? void 0 : _b.call(_a, (leaf) => {
    var _a2, _b2, _c, _d;
    if (!(leaf.view instanceof import_obsidian4.MarkdownView))
      return;
    const view = leaf.view, path = (_b2 = (_a2 = view.file) == null ? void 0 : _a2.path) != null ? _b2 : "";
    const roots = Array.from(view.containerEl.querySelectorAll(".markdown-preview-view, .markdown-source-view"));
    if (view.containerEl.matches(".markdown-preview-view, .markdown-source-view"))
      roots.unshift(view.containerEl);
    for (const root of roots) {
      if (root.dataset.nttLookPath !== path) {
        sourceByRoot.delete(root);
        root.querySelectorAll("[data-ntt-look-ordinal]").forEach((el2) => {
          delete el2.dataset.nttLookOrdinal;
          delete el2.dataset.nttLookPath;
        });
      }
      root.dataset.nttLookPath = path;
      const text = (_d = (_c = view.editor) == null ? void 0 : _c.getValue()) != null ? _d : sourceByRoot.get(root);
      if (text !== void 0)
        assignSourceOrdinals(root, text, path);
      paintCalloutLooks(root, plugin.settings, path);
    }
  });
}
function openNumberFormat(plugin) {
  var _a;
  const file = plugin.app.workspace.getActiveFile();
  if (!file) {
    new import_obsidian4.Notice("Open a note first.");
    return;
  }
  new ToggleNumberFormatModal(plugin.app, (_a = plugin.settings.toggleLookRules) == null ? void 0 : _a[file.path], async (rule) => {
    const rules = { ...plugin.settings.toggleLookRules };
    if (rule)
      rules[file.path] = rule;
    else
      delete rules[file.path];
    plugin.settings.toggleLookRules = rules;
    await plugin.saveSettings();
    refreshNotionLook(plugin);
  }).open();
}
function openReviewColors(plugin) {
  var _a, _b;
  const file = plugin.app.workspace.getActiveFile();
  if (!file) {
    new import_obsidian4.Notice("Open a note first.");
    return;
  }
  new ReviewColorModal(plugin.app, (_b = (_a = plugin.settings.reviewColorFilters) == null ? void 0 : _a[file.path]) != null ? _b : [], async (colors) => {
    plugin.settings.reviewColorFilters = { ...plugin.settings.reviewColorFilters, [file.path]: colors };
    await plugin.saveSettings();
    refreshNotionLook(plugin);
  }, async (numbers, grade) => {
    var _a2;
    const view = plugin.app.workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
    let count = 0;
    if (((_a2 = view == null ? void 0 : view.file) == null ? void 0 : _a2.path) === file.path && view.editor) {
      const edits = gradeNumberEdits(view.editor.getValue(), numbers, grade);
      applyGradeEdits(view.editor, edits);
      count = edits.length;
    } else
      await plugin.app.vault.process(file, (text) => {
        const edits = gradeNumberEdits(text, numbers, grade), lines = text.split("\n");
        for (const e of edits)
          lines[e.line] = e.text;
        count = edits.length;
        return lines.join("\n");
      });
    refreshNotionLook(plugin);
    return count;
  }).open();
}
function renderNotionWritingSettings(containerEl, plugin) {
  new import_obsidian4.Setting(containerEl).setName("Notion-like writing").setHeading();
  const note = containerEl.createDiv({ cls: "setting-item-description ntt-notion-writing-note" });
  note.setText(
    "Toggles stay ordinary Obsidian callouts underneath, so nothing breaks in other apps. These options only change what you see and type."
  );
  const save = async () => {
    await plugin.saveSettings();
  };
  new import_obsidian4.Setting(containerEl).setName("Clean editing").setDesc(
    "While typing, show a small arrow instead of the \u201C> [!question]-\u201D code (a bold title's ** are hidden too). Click the arrow to open or close the toggle."
  ).addToggle((toggle) => {
    toggle.setValue(plugin.settings.cleanEditing);
    toggle.onChange(async (value) => {
      plugin.settings.cleanEditing = value;
      plugin.app.workspace.updateOptions();
      await save();
    });
  });
  let syncAppearance;
  const filterSetting = new import_obsidian4.Setting(containerEl).setName("Callout format filter").setDesc(calloutLookSummary(plugin.settings)).addButton((button3) => {
    button3.setButtonText("Choose types").onClick(() => {
      openCalloutFormat(plugin, () => {
        filterSetting.setDesc(calloutLookSummary(plugin.settings));
        syncAppearance == null ? void 0 : syncAppearance();
      });
    });
  });
  new import_obsidian4.Setting(containerEl).setName("Toggle numbers: appearance").addButton((c) => c.setButtonText("Choose numbers").onClick(() => openNumberFormat(plugin)));
  new import_obsidian4.Setting(containerEl).setName("Review cards: traffic-light filter").addButton((c) => c.setButtonText("Grade / filter").onClick(() => openReviewColors(plugin)));
  new import_obsidian4.Setting(containerEl).setName("Toggle appearance").setDesc("Notion: arrow + title. Native callout: Obsidian's icon, colour box and chevron. Changes the look only, never your Markdown.").addDropdown((dropdown) => {
    dropdown.addOption("notion", "Notion toggles");
    dropdown.addOption("callout", "Native callouts");
    syncAppearance = () => dropdown.setValue(plugin.settings.notionLook ? "notion" : "callout");
    syncAppearance();
    dropdown.onChange(async (value) => {
      plugin.settings.notionLook = value === "notion";
      plugin.settings.calloutLookTypes = [];
      plugin.settings.toggleLookRules = {};
      filterSetting.setDesc(calloutLookSummary(plugin.settings));
      refreshNotionLook(plugin);
      await save();
    });
  });
  new import_obsidian4.Setting(containerEl).setName("\u201C>\u201D + space starts a toggle").setDesc("On an empty line, type > and a space to start a new toggle \u2014 the same habit as Notion.").addToggle((toggle) => {
    toggle.setValue(plugin.settings.notionShortcut);
    toggle.onChange(async (value) => {
      plugin.settings.notionShortcut = value;
      plugin.app.workspace.updateOptions();
      await save();
    });
  });
  new import_obsidian4.Setting(containerEl).setName("Convert pasted <details> automatically").setDesc("When you paste text that contains <details>\u2026</details> blocks, they arrive as toggles.").addToggle((toggle) => {
    toggle.setValue(plugin.settings.convertDetailsOnPaste);
    toggle.onChange(async (value) => {
      plugin.settings.convertDetailsOnPaste = value;
      await save();
    });
  });
  new import_obsidian4.Setting(containerEl).setName("Convert Notion paste to toggles").setDesc("Text copied from Notion keeps its nested toggles, toggle headings, bullets and callouts.").addToggle((toggle) => {
    toggle.setValue(plugin.settings.convertNotionPaste !== false);
    toggle.onChange(async (value) => {
      plugin.settings.convertNotionPaste = value;
      await save();
    });
  });
  new import_obsidian4.Setting(containerEl).setName("Offer to convert old notes").setDesc("When a note that still uses <details> is opened, show a one-tap \u201CConvert to toggles\u201D offer (once per note).").addToggle((toggle) => {
    toggle.setValue(plugin.settings.detailsNudge);
    toggle.onChange(async (value) => {
      plugin.settings.detailsNudge = value;
      await save();
    });
  });
  new import_obsidian4.Setting(containerEl).setName("Rearrange and shove into toggles").setDesc(
    "Like Notion: press and hold a line (or drag a toggle's arrow) to move it \u2014 let go on a toggle to put it inside. Tab puts a line inside the toggle above, Shift+Tab takes it out, Ctrl/Cmd+Shift+\u2191/\u2193 moves it."
  ).addToggle((toggle) => {
    toggle.setValue(plugin.settings.blockMoves !== false);
    toggle.onChange(async (value) => {
      plugin.settings.blockMoves = value;
      await save();
    });
  });
  new import_obsidian4.Setting(containerEl).setName("Show \u201C\u2026\u201D after a closed title").setDesc("Add a small \u2026 chip after the title of a closed toggle while editing. Off = just the arrow and the title, like Notion.").addToggle((toggle) => {
    toggle.setValue(plugin.settings.cleanMoreChip);
    toggle.onChange(async (value) => {
      plugin.settings.cleanMoreChip = value;
      plugin.app.workspace.updateOptions();
      await save();
    });
  });
}

// src/insert-block.ts
function anchorLine(editor, format) {
  const at = editor.getCursor().line;
  if (format !== "callout")
    return at;
  return placeNewBlock(editor.getValue().split("\n"), at).line;
}
function writePlannedBlock(editor, plan, format) {
  const cursor = editor.getCursor();
  if (format !== "callout") {
    const cur = editor.getLine(cursor.line);
    editor.replaceRange(plan.block, { line: cursor.line, ch: cur.length });
    editor.setCursor({ line: cursor.line + plan.lineOffset, ch: plan.ch });
    return;
  }
  const lines = editor.getValue().split("\n");
  const place = placeNewBlock(lines, cursor.line);
  const block = plan.block.replace(/\n$/, "").split("\n");
  const ins = insertionText(lines, place, block);
  editor.replaceRange(ins.text, ins.from, ins.to);
  editor.setCursor({ line: ins.headerLine + plan.lineOffset, ch: ins.prefixLength + plan.ch });
}

// src/timer.ts
var DEFAULT_POMODORO = {
  preset: "classic",
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  autoStartNext: true,
  notifyOnPhaseEnd: true,
  soundOnPhaseEnd: true,
  showOnStartup: false,
  compactByDefault: false,
  timerX: 24,
  timerY: 120,
  autoPauseOnLeave: true,
  autoResumeOnReturn: false,
  pinToSessionNote: true,
  idlePauseMinutes: 2,
  autoCollapseOnBreak: false
};
var POMODORO_PRESETS = [
  { id: "classic", label: "Classic 25 / 5", focus: 25, short: 5, long: 15, sessions: 4 },
  { id: "deep", label: "Deep work 50 / 10", focus: 50, short: 10, long: 25, sessions: 3 },
  { id: "quick", label: "Quick recall 15 / 3", focus: 15, short: 3, long: 10, sessions: 4 },
  { id: "custom", label: "Custom (fields below)", focus: 25, short: 5, long: 15, sessions: 4 }
];
function resolvePreset(settings, presetId) {
  const preset = POMODORO_PRESETS.find((p) => p.id === presetId);
  if (!preset || preset.id === "custom")
    return { ...settings, preset: presetId };
  return {
    ...settings,
    preset: preset.id,
    focusMinutes: preset.focus,
    shortBreakMinutes: preset.short,
    longBreakMinutes: preset.long,
    sessionsBeforeLongBreak: preset.sessions
  };
}
function clampMinutes(value, fallback) {
  if (!Number.isFinite(value))
    return fallback;
  return Math.max(1, Math.min(180, Math.round(value)));
}
function phaseDuration(phase, s) {
  const minutes = phase === "focus" ? clampMinutes(s.focusMinutes, 25) : phase === "short" ? clampMinutes(s.shortBreakMinutes, 5) : clampMinutes(s.longBreakMinutes, 15);
  return minutes * 6e4;
}
function phaseLabel(phase) {
  return phase === "focus" ? "Focus" : phase === "short" ? "Short break" : "Long break";
}
function createState(s) {
  return {
    phase: "focus",
    remaining: phaseDuration("focus", s),
    running: false,
    completedInCycle: 0,
    totalFocusSessions: 0,
    totalFocusMinutes: 0,
    autoPaused: false
  };
}
function formatTime(ms3) {
  const total = Math.max(0, Math.ceil(ms3 / 1e3));
  const h = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  const sec2 = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec2)}` : `${pad(m)}:${pad(sec2)}`;
}
function tick(state, elapsed, s) {
  if (!state.running || elapsed <= 0)
    return { state, phaseEnded: false };
  const remaining = state.remaining - elapsed;
  if (remaining > 0)
    return { state: { ...state, remaining }, phaseEnded: false };
  const endedPhase = state.phase;
  const next = nextPhase(state, s);
  return { state: next, phaseEnded: true, endedPhase };
}
function nextPhase(state, s) {
  const cycleSize = Math.max(1, Math.min(8, Math.round(s.sessionsBeforeLongBreak || 4)));
  if (state.phase === "focus") {
    const completed = state.completedInCycle + 1;
    const goLong = completed >= cycleSize;
    const phase = goLong ? "long" : "short";
    return {
      phase,
      remaining: phaseDuration(phase, s),
      running: s.autoStartNext,
      completedInCycle: goLong ? 0 : completed,
      totalFocusSessions: state.totalFocusSessions + 1,
      totalFocusMinutes: state.totalFocusMinutes + clampMinutes(s.focusMinutes, 25)
    };
  }
  return {
    ...state,
    phase: "focus",
    remaining: phaseDuration("focus", s),
    running: s.autoStartNext
  };
}
function resetPhase(state, s) {
  return { ...state, remaining: phaseDuration(state.phase, s), running: false };
}
function sessionSummary(state) {
  return `\u231B ${state.totalFocusSessions} sessions \xB7 ${state.totalFocusMinutes}m`;
}
var HEADER_ANY = /^>\s*\[!([^\]]+)\][+-]/;
function scanRecallStats(doc) {
  const stats = { total: 0, red: 0, yellow: 0, green: 0, firstRedLine: -1 };
  const lines = doc.split("\n");
  lines.forEach((line, i) => {
    const m = line.match(HEADER_ANY);
    if (!m) {
      if (/<summary>/.test(line))
        stats.total += 1;
      return;
    }
    stats.total += 1;
    const type = m[1].toLowerCase();
    if (type === "recall-red") {
      stats.red += 1;
      if (stats.firstRedLine < 0)
        stats.firstRedLine = i;
    } else if (type === "recall-yellow")
      stats.yellow += 1;
    else if (type === "recall-green")
      stats.green += 1;
  });
  return stats;
}
function collapseAllToggles(doc) {
  return doc.split("\n").map(
    (line) => HEADER_ANY.test(line) ? line.replace(/^(>\s*\[![^\]]+\])\+/, "$1-") : line.replace(/^(\s*)<details\s+open>/, "$1<details>")
  ).join("\n");
}
function shouldAutoPause(input) {
  const { state, enabled, visible, onSessionNote, pinned } = input;
  if (!enabled || !state.running)
    return null;
  if (!visible)
    return "hidden";
  if (pinned && !onSessionNote)
    return "other-note";
  return null;
}
function isIdle(lastActivityAt, now, idleMinutes) {
  const minutes = Number.isFinite(idleMinutes) ? idleMinutes : 0;
  if (minutes <= 0)
    return false;
  return now - lastActivityAt >= minutes * 6e4;
}
function pauseForInactivity(state) {
  if (!state.running)
    return state;
  return { ...state, running: false, autoPaused: true };
}
function resumeAfterAutoPause(state) {
  if (!state.autoPaused)
    return state;
  return { ...state, running: true, autoPaused: false };
}
function stopSession(state, s) {
  return {
    ...createState(s),
    totalFocusSessions: state.totalFocusSessions,
    totalFocusMinutes: state.totalFocusMinutes
  };
}
function stopSummary(state) {
  const plural = state.totalFocusSessions === 1 ? "session" : "sessions";
  return `Session stopped \u2014 ${state.totalFocusSessions} focus ${plural} \xB7 ${state.totalFocusMinutes}m total`;
}
function autoPauseNotice(reason2) {
  if (reason2 === "hidden")
    return "\u231B Timer paused \u2014 you left the app.";
  if (reason2 === "other-note")
    return "\u231B Timer paused \u2014 go back to your session note.";
  return "\u231B Timer paused \u2014 no activity.";
}
function shouldAutoResume(input) {
  if (!input.autoResume || !input.autoPaused || !input.visible)
    return false;
  return !input.pinned || input.onSessionNote;
}

// src/timer-ui.ts
var EDGE = 8;
var TimerWidget = class {
  constructor(cb, opts) {
    this.cb = cb;
    this.gradeBtns = {};
    this.cleanups = [];
    this.compact = opts.compact;
    this.root = document.createElement("div");
    this.root.className = "notion-toggle-timer";
    this.root.setAttribute("role", "group");
    this.root.setAttribute("aria-label", "Recall timer");
    this.build();
    this.applyCompact();
    document.body.appendChild(this.root);
    this.place(opts.x, opts.y, false);
    this.on(window, "resize", () => {
      const rect = this.root.getBoundingClientRect();
      this.place(rect.left, rect.top, false);
    });
    this.on(window, "orientationchange", () => {
      const rect = this.root.getBoundingClientRect();
      this.place(rect.left, rect.top, false);
    });
  }
  build() {
    const head = div(this.root, "ntt-head");
    const grip = div(head, "ntt-grip");
    grip.textContent = "\u22EE\u22EE";
    this.makeDraggable(grip);
    this.makeDraggable(head);
    const info = div(head, "ntt-info");
    this.timeEl = div(info, "ntt-time");
    this.timeEl.textContent = "25:00";
    const meta = div(info, "ntt-meta");
    this.phaseEl = div(meta, "ntt-phase");
    this.phaseEl.textContent = "Focus";
    this.sessionEl = div(meta, "ntt-session");
    this.sessionEl.textContent = "0/4";
    this.compactRunBtn = button(head, "\u25B6", "Start / pause", () => this.cb.onToggleRun());
    this.compactRunBtn.classList.add("ntt-btn-compact");
    const actions = div(this.root, "ntt-actions");
    this.runBtn = button(actions, "\u25B6", "Start / pause", () => this.cb.onToggleRun());
    button(actions, "\u21BA", "Reset phase", () => this.cb.onReset());
    button(actions, "\u23ED", "Skip phase", () => this.cb.onSkip());
    button(actions, "\u25D1", "Compact / expand", () => this.setCompact(!this.compact));
    button(actions, "\u2715", "Hide timer", () => this.cb.onHide());
    const hintRow = div(this.root, "ntt-hint-row");
    this.hintEl = div(hintRow, "ntt-hint");
    this.jumpBtn = button(
      hintRow,
      "\u{1F534}",
      "Jump to first red toggle",
      () => {
        var _a, _b;
        return (_b = (_a = this.cb).onJumpRed) == null ? void 0 : _b.call(_a);
      }
    );
    this.againBtn = button(
      hintRow,
      "\u21BB",
      "Collapse & recall again",
      () => {
        var _a, _b;
        return (_b = (_a = this.cb).onRecallAgain) == null ? void 0 : _b.call(_a);
      }
    );
    setHidden(this.jumpBtn, true);
    setHidden(this.againBtn, true);
    setHidden(hintRow, true);
    this.gradeRow = div(this.root, "ntt-grade-row");
    const grades = [
      ["again", "Again"],
      ["hard", "Hard"],
      ["good", "Good"],
      ["easy", "Easy"]
    ];
    for (const [id, label2] of grades) {
      this.gradeBtns[id] = button(
        this.gradeRow,
        label2,
        `Grade: ${label2}`,
        () => {
          var _a, _b;
          return (_b = (_a = this.cb).onGrade) == null ? void 0 : _b.call(_a, id);
        }
      );
      this.gradeBtns[id].classList.add("ntt-grade", `is-${id}`);
    }
    setHidden(this.gradeRow, true);
    this.scheduleEl = div(this.root, "ntt-schedule");
    setHidden(this.scheduleEl, true);
    this.on(this.timeEl, "click", () => this.setCompact(!this.compact));
  }
  setCompact(compact) {
    this.compact = compact;
    this.applyCompact();
    const rect = this.root.getBoundingClientRect();
    this.place(rect.left, rect.top, false);
    this.cb.onCompactChange(this.compact);
  }
  applyCompact() {
    this.root.classList.toggle("is-compact", this.compact);
  }
  /** Position the widget inside the viewport, optionally snapping to an edge. */
  place(x, y, snap) {
    const rect = this.root.getBoundingClientRect();
    const w = rect.width || 168;
    const h = rect.height || 60;
    let left = clamp(x, EDGE, Math.max(EDGE, window.innerWidth - w - EDGE));
    const top = clamp(y, EDGE, Math.max(EDGE, window.innerHeight - h - EDGE));
    if (snap) {
      const center = left + w / 2;
      left = center < window.innerWidth / 2 ? EDGE : Math.max(EDGE, window.innerWidth - w - EDGE);
    }
    this.root.style.left = `${Math.round(left)}px`;
    this.root.style.top = `${Math.round(top)}px`;
    return { left: Math.round(left), top: Math.round(top) };
  }
  makeDraggable(handle) {
    let startX = 0;
    let startY = 0;
    let originX = 0;
    let originY = 0;
    let dragging = false;
    const down = (e) => {
      var _a, _b;
      if (((_a = e.target) == null ? void 0 : _a.tagName) === "BUTTON")
        return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = this.root.getBoundingClientRect();
      originX = rect.left;
      originY = rect.top;
      this.root.classList.add("is-dragging");
      (_b = handle.setPointerCapture) == null ? void 0 : _b.call(handle, e.pointerId);
    };
    const move = (e) => {
      if (!dragging)
        return;
      e.preventDefault();
      this.place(originX + (e.clientX - startX), originY + (e.clientY - startY), false);
    };
    const up = () => {
      if (!dragging)
        return;
      dragging = false;
      this.root.classList.remove("is-dragging");
      const rect = this.root.getBoundingClientRect();
      const pos = this.place(rect.left, rect.top, true);
      this.cb.onMove(pos.left, pos.top);
    };
    this.on(handle, "pointerdown", down);
    this.on(window, "pointermove", move);
    this.on(window, "pointerup", up);
    this.on(window, "pointercancel", up);
  }
  on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    this.cleanups.push(() => target.removeEventListener(type, fn));
  }
  render(data) {
    const { state } = data;
    const label2 = state.running ? "\u23F8" : "\u25B6";
    this.timeEl.textContent = formatTime(state.remaining);
    this.phaseEl.textContent = phaseLabel(state.phase);
    this.sessionEl.textContent = `${state.completedInCycle}/${data.cycleSize}`;
    this.runBtn.textContent = label2;
    this.compactRunBtn.textContent = label2;
    this.root.dataset.phase = state.phase;
    this.root.classList.toggle("is-running", state.running);
    this.root.classList.toggle("is-auto-paused", !!state.autoPaused);
    const hintRow = this.hintEl.parentElement;
    if (data.hint) {
      this.hintEl.textContent = data.hint;
      setHidden(hintRow, false);
      setHidden(this.jumpBtn, !data.canJumpRed);
      setHidden(this.againBtn, !data.canRecallAgain);
    } else {
      setHidden(hintRow, true);
    }
    setHidden(this.gradeRow, !data.reviewOpen);
    for (const [id, btn] of Object.entries(this.gradeBtns)) {
      btn.classList.toggle("is-suggested", data.reviewOpen && data.suggestedGrade === id);
    }
    if (data.scheduleLabel) {
      this.scheduleEl.textContent = data.scheduleLabel;
      setHidden(this.scheduleEl, false);
    } else {
      setHidden(this.scheduleEl, true);
    }
  }
  flashPhaseEnd() {
    this.root.classList.remove("ntt-flash");
    void this.root.offsetWidth;
    this.root.classList.add("ntt-flash");
  }
  destroy() {
    for (const fn of this.cleanups)
      fn();
    this.cleanups = [];
    this.root.remove();
  }
};
function clamp(value, min, max) {
  if (!Number.isFinite(value))
    return min;
  return Math.max(min, Math.min(max, value));
}
function div(parent, cls) {
  const el2 = document.createElement("div");
  el2.className = cls;
  parent.appendChild(el2);
  return el2;
}
function button(parent, label2, title, onClick) {
  const el2 = document.createElement("button");
  el2.className = "ntt-btn";
  el2.type = "button";
  el2.textContent = label2;
  el2.setAttribute("aria-label", title);
  el2.title = title;
  el2.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick();
  });
  parent.appendChild(el2);
  return el2;
}
function setHidden(el2, hidden) {
  el2.classList.toggle("ntt-hidden", hidden);
}

// src/tools-menu.ts
var import_obsidian5 = require("obsidian");
var TOOL_GROUPS = ["Toggle & layout", "Writing & MCQ", "Recall & quiz", "Autoscroll", "Research", "Settings"];
function toolGroup(id) {
  if (["autoscroll-toolbar-guide", "diagnose-top-padding"].includes(id))
    return "Settings";
  if (id.startsWith("research-"))
    return "Research";
  if (id.startsWith("autoscroll-") || ["smart-autoscroll", "scroll-stats"].includes(id))
    return "Autoscroll";
  if (id.startsWith("quiz-") || id.startsWith("recall-") || ["smart-quiz", "smart-recall", "smart-review", "toggle-recall-timer", "show-due-notes", "perf-report"].includes(id))
    return "Recall & quiz";
  if (id.startsWith("insert-mcq-") || id.startsWith("add-mcq-") || id.startsWith("insert-match-") || id.startsWith("quick-qa-") || id === "toggle-option-checkbox" || id.startsWith("insert-callout-") || id === "copy-callout-breakdown")
    return "Writing & MCQ";
  return "Toggle & layout";
}
var ToolsMenuModal = class extends import_obsidian5.Modal {
  constructor(app, pluginId) {
    super(app);
    this.pluginId = pluginId;
    this.query = "";
  }
  onOpen() {
    this.modalEl.addClass("ntt-tools-menu");
    this.setTitle("Tools");
    const search = this.contentEl.createEl("input", { type: "search", placeholder: "Find an action\u2026", attr: { "aria-label": "Find an action" } });
    const results = this.contentEl.createDiv({ cls: "ntt-tools-results" });
    const render2 = () => {
      results.empty();
      const registry = this.app.commands;
      if (!registry) {
        results.createEl("p", { text: "Commands are not available right now." });
        return;
      }
      const commands = Object.values(registry.commands).filter(
        (cmd) => cmd.id.startsWith(`${this.pluginId}:`) && !["tools-menu", "toggle-list"].includes(cmd.id.slice(this.pluginId.length + 1))
      );
      let count = 0;
      for (const group of TOOL_GROUPS) {
        const matches = commands.filter((cmd) => {
          const id = cmd.id.slice(this.pluginId.length + 1);
          return toolGroup(id) === group && `${cmd.name} ${id} ${group}`.toLocaleLowerCase().includes(this.query);
        });
        if (!matches.length)
          continue;
        results.createEl("h3", { text: group });
        for (const cmd of matches) {
          count++;
          const label2 = cmd.name.replace(/^Advanced: /, "").replace(/^Notion Toggle: /, "");
          new import_obsidian5.Setting(results).setName(label2).addButton((button3) => button3.setIcon(cmd.icon || "arrow-up-right").setTooltip(label2).onClick(() => {
            this.close();
            if (!registry.executeCommandById(cmd.id))
              new import_obsidian5.Notice("Open a note to use this action.");
          }));
        }
      }
      if (!count)
        results.createEl("p", { text: "No matching actions." });
    };
    search.addEventListener("input", () => {
      this.query = search.value.toLocaleLowerCase().trim();
      render2();
    });
    render2();
    search.focus();
  }
};

// src/smart.ts
var MCQ_OPTION2 = /^>\s*-\s*\[[ xX]\]/;
var TABLE_ROW = /^>\s*\|.*\|/;
var ANSWER_LINE2 = /^>\s*(\*\*)?(Answer|Answers|Ans)\b/i;
function smartAction(ctx) {
  if (ctx.selection.trim().length > 0)
    return "wrap-selection";
  if (MCQ_OPTION2.test(ctx.line))
    return "mcq-option";
  if (TABLE_ROW.test(ctx.line))
    return "match-row";
  if (ctx.insideToggle && ANSWER_LINE2.test(ctx.line))
    return "answer-key";
  return "new-toggle";
}
function smartActionLabel(action) {
  switch (action) {
    case "wrap-selection":
      return "Selection wrapped as toggle";
    case "mcq-option":
      return "Option added";
    case "match-row":
      return "Row added";
    case "answer-key":
      return "Answer key line added";
    default:
      return "New toggle";
  }
}
function blankTableRow(line) {
  const inner = line.replace(/^>\s*/, "").replace(/^\|/, "").replace(/\|\s*$/, "");
  const count = Math.max(2, inner.split("|").length);
  return `> | ${new Array(count).fill("  ").join("| ")}|`;
}

// src/srs.ts
var GRADE_QUALITY = {
  again: 2,
  hard: 3,
  good: 4,
  easy: 5
};
var GRADE_LABEL = {
  again: "Again",
  hard: "Hard",
  good: "Good",
  easy: "Easy"
};
var MIN_EASE = 1.3;
var MAX_EASE = 2.7;
var DAY_MS = 864e5;
function newCard() {
  return {
    ease: 2.5,
    interval: 0,
    repetitions: 0,
    lapses: 0,
    lastReviewed: 0,
    due: 0
  };
}
function clampEase(ease) {
  if (!Number.isFinite(ease))
    return 2.5;
  return Math.max(MIN_EASE, Math.min(MAX_EASE, Math.round(ease * 100) / 100));
}
function startOfDay(now) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function gradeCard(card, grade, now) {
  const base = { ...newCard(), ...card };
  const q = GRADE_QUALITY[grade];
  let { ease, interval, repetitions, lapses } = base;
  ease = clampEase(ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  if (grade === "again") {
    repetitions = 0;
    lapses += 1;
    interval = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1)
      interval = 1;
    else if (repetitions === 2)
      interval = 6;
    else
      interval = Math.round(interval * ease);
    if (grade === "hard")
      interval = Math.max(1, Math.round(interval * 0.8));
    if (grade === "easy")
      interval = Math.round(interval * 1.3);
  }
  interval = Math.max(1, Math.min(365, interval));
  return {
    ease,
    interval,
    repetitions,
    lapses,
    lastReviewed: now,
    due: startOfDay(now) + interval * DAY_MS
  };
}
function isDue(card, now) {
  if (!card || !card.lastReviewed)
    return true;
  return card.due <= startOfDay(now) + DAY_MS - 1;
}
function daysUntilDue(card, now) {
  if (!card || !card.lastReviewed)
    return 0;
  return Math.round((startOfDay(card.due) - startOfDay(now)) / DAY_MS);
}
var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function nextDueLabel(card, now) {
  if (!card || !card.lastReviewed)
    return "Not scheduled yet \u2014 grade to start";
  const days = daysUntilDue(card, now);
  if (days <= 0)
    return "Due today";
  const day = WEEKDAYS[new Date(card.due).getDay()];
  if (days === 1)
    return `Next recall: tomorrow (${day})`;
  return `Next recall: ${days} days (${day})`;
}
function dueCount(cards, now) {
  let n = 0;
  for (const key of Object.keys(cards != null ? cards : {})) {
    if (isDue(cards[key], now))
      n += 1;
  }
  return n;
}
function dueNotes(cards, now) {
  return Object.keys(cards != null ? cards : {}).filter((k) => isDue(cards[k], now)).sort((a, b) => {
    var _a, _b, _c, _d;
    return ((_b = (_a = cards[a]) == null ? void 0 : _a.due) != null ? _b : 0) - ((_d = (_c = cards[b]) == null ? void 0 : _c.due) != null ? _d : 0);
  });
}
function suggestGrade(stats) {
  const graded = stats.red + stats.yellow + stats.green;
  if (!graded)
    return "good";
  const redShare = stats.red / graded;
  if (redShare >= 0.5)
    return "again";
  if (redShare > 0 || stats.yellow / graded >= 0.4)
    return "hard";
  if (stats.green === graded)
    return "easy";
  return "good";
}
function dueSummary(cards, now) {
  const n = dueCount(cards, now);
  if (!n)
    return "";
  return ` \xB7 \u23ED ${n} due`;
}

// src/reader/dwellEngine.ts
var DWELL_MIN_SECONDS = 1;
var DWELL_MAX_SECONDS = 3600;
var DWELL_SLIDER_STEPS = [
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  12,
  15,
  20,
  25,
  30,
  40,
  45,
  50,
  60,
  90,
  120,
  150,
  180,
  240,
  300,
  420,
  600,
  900,
  1200,
  1800,
  2400,
  3e3,
  3600
];
var MAX_PAGE_NUMBER = 1e5;
var MAX_LIST_LENGTH = 500;
var DEFAULT_DWELL = {
  enabled: false,
  parity: "odd",
  seconds: 30,
  pages: [],
  route: [],
  loopRoute: false,
  a4: false,
  shuffleFrom: 0,
  shuffleTo: 0
};
var clampDwellSeconds = (n) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.max(DWELL_MIN_SECONDS, Math.min(DWELL_MAX_SECONDS, Math.round(v))) : DEFAULT_DWELL.seconds;
};
var isPage = (n) => Number.isFinite(n) && n > 0 && n < MAX_PAGE_NUMBER;
var parsePageList = (raw) => {
  const out = /* @__PURE__ */ new Set();
  for (const token of String(raw != null ? raw : "").split(/[^0-9]+/)) {
    if (!token)
      continue;
    const n = parseInt(token, 10);
    if (isPage(n))
      out.add(n);
    if (out.size >= MAX_LIST_LENGTH)
      break;
  }
  return Array.from(out).sort((a, b) => a - b);
};
var parseRouteList = (raw) => {
  const out = [];
  for (const token of String(raw != null ? raw : "").split(/[^0-9]+/)) {
    if (!token)
      continue;
    const n = parseInt(token, 10);
    if (!isPage(n))
      continue;
    if (out.length && out[out.length - 1] === n)
      continue;
    out.push(n);
    if (out.length >= MAX_LIST_LENGTH)
      break;
  }
  return out;
};
var normalizeParity = (p) => p === "even" || p === "all" || p === "custom" || p === "route" || p === "shuffle" ? p : "odd";
var normalizePages = (v) => Array.isArray(v) ? Array.from(new Set(v.map(Number).filter(isPage))).sort((a, b) => a - b).slice(0, MAX_LIST_LENGTH) : [];
var normalizeRoute = (v) => Array.isArray(v) ? v.map(Number).filter(isPage).slice(0, MAX_LIST_LENGTH) : [];
var normalizeBound = (v) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAX_PAGE_NUMBER) : 0;
};
var normalizeDwell = (v) => ({
  enabled: !!(v == null ? void 0 : v.enabled),
  parity: normalizeParity(v == null ? void 0 : v.parity),
  seconds: clampDwellSeconds(v == null ? void 0 : v.seconds),
  pages: normalizePages(v == null ? void 0 : v.pages),
  route: normalizeRoute(v == null ? void 0 : v.route),
  loopRoute: !!(v == null ? void 0 : v.loopRoute),
  a4: !!(v == null ? void 0 : v.a4),
  shuffleFrom: normalizeBound(v == null ? void 0 : v.shuffleFrom),
  shuffleTo: normalizeBound(v == null ? void 0 : v.shuffleTo)
});
var matchesParity = (cfg, page) => {
  if (cfg.parity === "all")
    return true;
  if (cfg.parity === "custom")
    return cfg.pages.includes(page);
  if (cfg.parity === "route" || cfg.parity === "shuffle")
    return cfg.route.includes(page);
  return cfg.parity === "odd" ? page % 2 === 1 : page % 2 === 0;
};
var isRouteMode = (cfg) => cfg.enabled && cfg.seconds > 0 && (cfg.parity === "route" || cfg.parity === "shuffle") && cfg.route.length > 0;
var waypointReached = (prevPos, pos, target) => (prevPos - target) * (pos - target) <= 0 || Math.abs(pos - target) < 1;
var A4_STOP_OVERLAP = 0.08;
function pageStops(pageTop, pageHeight, viewportHeight) {
  const h = Number(pageHeight) || 0;
  const vh = Number(viewportHeight) || 0;
  if (!(h > 0) || !(vh > 0) || h <= vh + 4)
    return [pageTop];
  const step = Math.max(40, vh * (1 - A4_STOP_OVERLAP));
  const lastOffset = h - vh;
  const out = [];
  for (let o = 0; o < lastOffset - 1; o += step)
    out.push(pageTop + o);
  out.push(pageTop + lastOffset);
  return out;
}
function dwellTargets(boxes, cfg, viewportHeight) {
  var _a;
  const out = [];
  for (const box of boxes) {
    if (!matchesParity(cfg, box.page))
      continue;
    const identity = (_a = box.identity) != null ? _a : String(box.page);
    if (!cfg.a4) {
      out.push({ page: box.page, top: box.top, index: 0, key: `${identity}:0`, identity });
      continue;
    }
    pageStops(box.top, box.height, viewportHeight).forEach((top, index) => {
      out.push({ page: box.page, top, index, key: `${identity}:${index}`, identity });
    });
  }
  return out.sort((a, b) => a.top - b.top);
}

// src/scrollmode.ts
var DWELL_PRESETS = DWELL_SLIDER_STEPS;
var DWELL_MAX = DWELL_MAX_SECONDS;
var SPEED_MULTIPLIERS = [
  0.02,
  0.05,
  0.1,
  0.2,
  0.5,
  0.75,
  1,
  1.5,
  2,
  3,
  5,
  7,
  10,
  20
];
var BASE_SPEED = 60;
function clampDwellSeconds2(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n))
    return fallback != null ? fallback : DEFAULT_DWELL.seconds;
  return clampDwellSeconds(n);
}
function nearestSpeedMultiplier(mult) {
  const n = Number.isFinite(mult) ? mult : 1;
  let best = SPEED_MULTIPLIERS[0];
  let dist = Infinity;
  for (const m of SPEED_MULTIPLIERS) {
    const d = Math.abs(m - n);
    if (d < dist) {
      dist = d;
      best = m;
    }
  }
  return best;
}
function speedFromMultiplier(mult) {
  return Math.max(0.6, Math.round(BASE_SPEED * nearestSpeedMultiplier(mult) * 100) / 100);
}
function multiplierFromSpeed(px3) {
  return nearestSpeedMultiplier((Number(px3) || BASE_SPEED) / BASE_SPEED);
}
function formatDwell(seconds) {
  const s = clampDwellSeconds2(seconds);
  if (s >= 3600)
    return `${Math.round(s / 3600)}h`;
  if (s >= 60)
    return s % 60 === 0 ? `${s / 60}m` : `${Math.floor(s / 60)}m ${s % 60}s`;
  return `${s}s`;
}
function effectiveMode(cfg) {
  if (cfg.mode === "custom" && cfg.picks.length === 0)
    return "all";
  if ((cfg.mode === "route" || cfg.mode === "shuffle") && cfg.route.length === 0)
    return "all";
  return cfg.mode;
}
function toDwellSettings(cfg, seconds = DEFAULT_DWELL.seconds, a4 = true) {
  var _a, _b;
  return normalizeDwell({
    enabled: true,
    parity: effectiveMode(cfg),
    seconds,
    pages: cfg.picks,
    route: cfg.route,
    loopRoute: !!cfg.loopRoute,
    a4,
    shuffleFrom: (_a = cfg.shuffleFrom) != null ? _a : 0,
    shuffleTo: (_b = cfg.shuffleTo) != null ? _b : 0
  });
}
function parsePicks(raw) {
  const expanded = String(raw != null ? raw : "").replace(
    /(\d{1,4})\s*(?:-|–|—|to|through)\s*(\d{1,4})/gi,
    (_m, a, b) => {
      const lo = Math.min(Number(a), Number(b));
      const hi = Math.max(Number(a), Number(b));
      if (hi - lo > MAX_LIST_LENGTH)
        return `${lo},${hi}`;
      const out = [];
      for (let n = lo; n <= hi; n += 1)
        out.push(n);
      return out.join(",");
    }
  );
  return parsePageList(expanded);
}
var parseRoute = parseRouteList;
function inShuffleRange(cfg, ordinal) {
  var _a, _b;
  const from = Math.max(0, Math.floor((_a = cfg.shuffleFrom) != null ? _a : 0));
  const to = Math.max(0, Math.floor((_b = cfg.shuffleTo) != null ? _b : 0));
  if (!from && !to)
    return true;
  const lo = from || 1;
  const hi = to || Number.MAX_SAFE_INTEGER;
  return ordinal >= Math.min(lo, hi) && ordinal <= Math.max(lo, hi);
}
function buildModeStops(items, cfg, viewport, chunkTall) {
  const boxes = items.map((i) => ({ page: i.ordinal, top: i.top, height: i.height }));
  const stops = dwellTargets(
    boxes,
    toDwellSettings(cfg, DEFAULT_DWELL.seconds, chunkTall),
    viewport
  ).map((t) => ({ ordinal: t.page, top: t.top, part: t.index, key: t.key }));
  if (effectiveMode(cfg) !== "shuffle")
    return stops;
  return stops.filter((s) => inShuffleRange(cfg, s.ordinal));
}
function orderModeStops(stops, cfg, reverse) {
  var _a;
  const mode = effectiveMode(cfg);
  if (mode === "route" || mode === "shuffle") {
    const byOrdinal = /* @__PURE__ */ new Map();
    for (const s of stops) {
      const list = (_a = byOrdinal.get(s.ordinal)) != null ? _a : [];
      list.push(s);
      byOrdinal.set(s.ordinal, list);
    }
    const out = [];
    for (const ordinal of cfg.route) {
      if (mode === "shuffle" && !inShuffleRange(cfg, ordinal))
        continue;
      const list = byOrdinal.get(ordinal);
      if (list)
        out.push(...list);
    }
    return out;
  }
  const sorted = [...stops].sort((a, b) => a.top - b.top);
  return reverse ? sorted.reverse() : sorted;
}
function modeLabel(cfg) {
  switch (cfg.mode) {
    case "all":
      return "every toggle";
    case "odd":
      return "odd toggles";
    case "even":
      return "even toggles";
    case "custom":
      return `custom (${cfg.picks.length})`;
    case "route":
      return `route (${cfg.route.length})`;
    case "shuffle":
      return `shuffle (${cfg.route.length})`;
  }
}
function planSummary(cfg) {
  const parts = [`Plan: ${modeLabel(cfg)}`];
  const mode = effectiveMode(cfg);
  if (mode === "route" || mode === "shuffle") {
    parts.push(cfg.loopRoute ? "loop ON" : "loop OFF");
  }
  const from = Math.max(0, Math.floor(cfg.shuffleFrom || 0));
  const to = Math.max(0, Math.floor(cfg.shuffleTo || 0));
  if (mode === "shuffle") {
    parts.push(from > 0 || to > 0 ? `range ${from || 1}\u2013${to || "end"}` : "range: whole note");
  }
  return parts.join(" \xB7 ");
}
function modeIcon(mode) {
  return mode === "odd" ? "1\uFE0F\u20E3" : mode === "even" ? "2\uFE0F\u20E3" : mode === "custom" ? "\u270D\uFE0F" : mode === "route" ? "\u{1F9ED}" : mode === "shuffle" ? "\u{1F500}" : "\u221E";
}
function legDirection(target, pos, current) {
  const delta = target - pos;
  if (Math.abs(delta) <= 0.5)
    return current;
  return delta > 0 ? 1 : -1;
}
function advancePosition(pos, perFrame, dt, dir, max) {
  return Math.max(0, Math.min(max, pos + perFrame * dt * dir));
}
function seedStartOffset(scrollTop, max, reverse) {
  const top = Math.max(0, Math.min(Math.max(0, max), scrollTop));
  if (max <= 2)
    return top;
  if (reverse && top <= 1)
    return max;
  if (!reverse && top >= max - 1)
    return 0;
  return top;
}
function finishedAtEdge(pos, max, dir, movedPx) {
  if (movedPx <= 1)
    return false;
  return dir < 0 ? pos <= 1 : pos >= max - 1;
}
function frameFactor(deltaMs) {
  return Math.min(4, Math.max(0, deltaMs) / 16.67);
}
function shouldPark(previousKey, crossed) {
  return !!crossed && previousKey !== crossed.key;
}
function crossedTargets(targets, prevPos, pos, dir) {
  const lo = Math.min(prevPos, pos);
  const hi = Math.max(prevPos, pos);
  const hits = targets.filter((t) => t.top > lo + 1e-3 && t.top <= hi + 1e-3);
  hits.sort((a, b) => a.top - b.top);
  return dir < 0 ? hits.reverse() : hits;
}
function layoutSignature(boxes) {
  return boxes.map((b) => `${Math.round(b.top)}:${Math.round(b.height)}`).join(",");
}

// src/autoscroll.ts
var DEFAULT_AUTOSCROLL = {
  scrollSpeed: 60,
  scrollReverse: false,
  scrollHold: 4,
  scrollFilter: [],
  scrollAutoOpen: true,
  scrollAutoClose: true,
  scrollLoop: false,
  scrollMode: "all",
  scrollPicks: [],
  scrollRoute: [],
  scrollUserRoute: [],
  scrollLoopRoute: false,
  scrollDebug: false,
  scrollChunkTall: true,
  scrollAdvanceBy: "toggles",
  scrollScreenOverlap: 0.1,
  scrollViewportPct: 0.9,
  scrollScreenDwellMs: 4e3,
  scrollShuffleFrom: 0,
  scrollShuffleTo: 0,
  scrollRetention: 0.9,
  scrollNewMix: 0.35,
  scrollAutoGrade: true,
  scrollMemory: {},
  scrollPerNote: {},
  scrollStopAnchor: "middle",
  scrollForceReading: true,
  scrollRestoreMode: true,
  scrollThinkEnabled: true,
  scrollThinkSeconds: 5,
  scrollStartNumber: 1,
  scrollStartSequence: [],
  scrollThinkIcon: "\u{1F914}",
  scrollFocusChrome: true,
  scrollReducedMotion: false,
  scrollTimingDebug: false,
  scrollSmoothness: "smooth",
  scrollReadWps: 3,
  scrollReadMaxSec: 30
};
var SPEED_MIN = 1;
var SPEED_MAX = 1200;
var SPEED_STEP = 20;
function clampSpeed(px3) {
  if (!Number.isFinite(px3))
    return DEFAULT_AUTOSCROLL.scrollSpeed;
  const rounded = Math.round(px3 * 100) / 100;
  return Math.min(SPEED_MAX, Math.max(SPEED_MIN, rounded));
}
function clampHold(seconds) {
  if (!Number.isFinite(seconds))
    return DEFAULT_AUTOSCROLL.scrollHold;
  return Math.min(DWELL_MAX, Math.max(0, Math.round(seconds)));
}
var CALLOUT_KINDS = [
  "question",
  "info",
  "note",
  "abstract",
  "tip",
  "warning",
  "success",
  "todo",
  "important",
  "failure",
  "danger",
  "bug",
  "example",
  "quote"
];
var KIND_WORD_ALIASES = {
  hint: "tip",
  summary: "abstract",
  tldr: "abstract",
  faq: "question",
  help: "question",
  check: "success",
  done: "success",
  caution: "warning",
  attention: "warning",
  fail: "failure",
  missing: "failure",
  error: "danger",
  cite: "quote"
};
var GRADED_COLORS = ["red", "yellow", "green"];
function kindOf(calloutType2) {
  const t = (calloutType2 != null ? calloutType2 : "").toLowerCase();
  if (t.includes("recall-red"))
    return "red";
  if (t.includes("recall-yellow"))
    return "yellow";
  if (t.includes("recall-green"))
    return "green";
  const words = t.split(/[^a-z]+/).filter(Boolean);
  for (const kind of CALLOUT_KINDS)
    if (words.includes(kind))
      return kind;
  for (const word2 of words) {
    const alias = KIND_WORD_ALIASES[word2];
    if (alias)
      return alias;
  }
  return "other";
}
function isUngraded(color) {
  return !GRADED_COLORS.includes(color);
}
function matchesFilter(color, filter) {
  if (!filter || filter.length === 0)
    return true;
  if (filter.includes(color))
    return true;
  return filter.includes("other") && isUngraded(color);
}
function planStops(stops, filter, reverse) {
  const kept = stops.filter((s) => matchesFilter(s.color, filter));
  const sorted = [...kept].sort((a, b) => a.top - b.top);
  return reverse ? sorted.reverse() : sorted;
}
function firstStopFrom(plan, scrollTop, reverse) {
  if (plan.length === 0)
    return -1;
  const hit = plan.findIndex((s) => reverse ? s.top <= scrollTop : s.top >= scrollTop);
  if (hit >= 0)
    return hit;
  return reverse ? plan.length - 1 : 0;
}
var STOP_ANCHORS = {
  top: 0.02,
  third: 0.3,
  middle: 0.5,
  lower: 0.66
};
var DEFAULT_STOP_ANCHOR = "middle";
function anchorFraction(anchor) {
  var _a;
  const key = String(anchor != null ? anchor : "");
  return (_a = STOP_ANCHORS[key]) != null ? _a : STOP_ANCHORS[DEFAULT_STOP_ANCHOR];
}
function anchorOffset(stopTop, stopHeight, viewportHeight, anchor = DEFAULT_STOP_ANCHOR, max = Number.POSITIVE_INFINITY) {
  const vh = Math.max(0, viewportHeight);
  const frac = typeof anchor === "number" ? Math.min(1, Math.max(0, anchor)) : anchorFraction(anchor);
  const h = Math.max(0, Number.isFinite(stopHeight) ? stopHeight : 0);
  const fits = h > 0 && h <= vh;
  const desiredScreenTop = fits ? Math.max(0, vh * frac - h / 2) : 0;
  const ceiling = Number.isFinite(max) ? Math.max(0, max) : Number.POSITIVE_INFINITY;
  return Math.round(Math.min(ceiling, Math.max(0, stopTop - desiredScreenTop)));
}
var KIND_ORDER = [
  "red",
  "yellow",
  "green",
  "question",
  "info",
  "note",
  "abstract",
  "tip",
  "warning",
  "success",
  "todo",
  "important",
  "failure",
  "danger",
  "bug",
  "example",
  "quote",
  "other"
];
var UNGRADED_COLORS = KIND_ORDER.filter(isUngraded);
function normalizeFilter(filter) {
  if (!filter || filter.length === 0)
    return [];
  return KIND_ORDER.filter((c) => filter.includes(c));
}
function sameFilter(a, b) {
  const na = normalizeFilter(a);
  const nb = normalizeFilter(b);
  return na.length === nb.length && na.every((c, i) => c === nb[i]);
}
function colorCounts(colors) {
  const out = { red: 0, yellow: 0, green: 0, other: 0 };
  for (const c of colors) {
    if (c === "red" || c === "yellow" || c === "green")
      out[c] += 1;
    else
      out.other += 1;
  }
  return out;
}
var COLOR_ICON = {
  red: "\u{1F534}",
  yellow: "\u{1F7E1}",
  green: "\u{1F7E2}",
  question: "\u2753",
  info: "\u2139\uFE0F",
  note: "\u{1F4DD}",
  abstract: "\u{1F4CB}",
  tip: "\u{1F4A1}",
  warning: "\u26A0\uFE0F",
  success: "\u2705",
  todo: "\u2611\uFE0F",
  important: "\u2757",
  failure: "\u274C",
  danger: "\u{1F6A8}",
  bug: "\u{1F41E}",
  example: "\u{1F9E9}",
  quote: "\u275D",
  other: "\u26AA"
};
function filterLabel(filter) {
  if (!filter || filter.length === 0)
    return "all toggles";
  const norm2 = normalizeFilter(filter);
  if (norm2.length === 1 && norm2[0] === "other")
    return "\u26AA notes (!note / !tip)";
  return norm2.map((c) => COLOR_ICON[c]).join(" ");
}
function sessionLabel(s, stops) {
  const dir = s.scrollReverse ? "reverse \u2191" : "forward \u2193";
  return `Autoscroll ${dir} \xB7 ${clampSpeed(s.scrollSpeed)} px/s \xB7 ${filterLabel(
    s.scrollFilter
  )} \xB7 ${stops} stop${stops === 1 ? "" : "s"}`;
}

// src/filter-sync.ts
function effectiveQuizFilter(s) {
  if (!s.quizUseColorFilter)
    return [];
  return normalizeFilter(s.quizFilter.length ? s.quizFilter : s.scrollFilter);
}
function applyScrollFilter(s, filter) {
  const next = normalizeFilter(filter);
  s.scrollFilter = next;
  s.quizFilter = next;
  return s;
}
function applyQuizFilter(s, filter) {
  const next = normalizeFilter(filter);
  s.quizFilter = next;
  s.scrollFilter = next;
  s.quizUseColorFilter = true;
  return s;
}

// src/reader-mode-view.ts
var import_obsidian6 = require("obsidian");

// src/reader-mode.ts
function snapshotMode(mode, restore) {
  const normalized = mode === "preview" ? "preview" : "source";
  return { mode: normalized, shouldRestore: restore && normalized !== "preview" };
}
function needsReadingMode(mode, forceReading) {
  return forceReading && mode !== "preview";
}
function withMode(leafState, viewState, mode) {
  return { ...leafState, state: { ...viewState, mode } };
}
function enterReadingMode(leaf, view, opts) {
  var _a;
  if (!needsReadingMode(view.getMode(), opts.forceReading))
    return opts.existing;
  const snapshot = (_a = opts.existing) != null ? _a : snapshotMode(view.getMode(), opts.restoreMode);
  leaf.setViewState(withMode(leaf.getViewState(), view.getState(), "preview"), { history: false });
  return snapshot;
}
function exitReadingMode(leaf, view, snapshot) {
  if (!(snapshot == null ? void 0 : snapshot.shouldRestore) || !leaf || !view)
    return false;
  leaf.setViewState(withMode(leaf.getViewState(), view.getState(), snapshot.mode), { history: false });
  return true;
}

// src/reader-mode-view.ts
function ensureReadingView(app, opts) {
  var _a;
  const view = app.workspace.getActiveViewOfType(import_obsidian6.MarkdownView);
  const leaf = (_a = view == null ? void 0 : view.leaf) != null ? _a : null;
  if (!view || !leaf || !needsReadingMode(view.getMode(), opts.forceReading)) {
    return { snapshot: opts.snapshot, leaf: opts.leaf, switched: false };
  }
  const snapshot = enterReadingMode(leaf, view, {
    forceReading: true,
    restoreMode: opts.restoreMode,
    existing: opts.snapshot
  });
  return { snapshot, leaf, switched: true };
}
function restoreReadingView(leaf, snapshot) {
  const view = (leaf == null ? void 0 : leaf.view) instanceof import_obsidian6.MarkdownView ? leaf.view : null;
  exitReadingMode(leaf, view, snapshot);
}

// src/debug-overlay.ts
var px = (n) => `${Math.round(n)}`;
function debugLines(f) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
  const lines = [
    `pos ${f.pos.toFixed(2)} \u2192 top ${px(f.scrollTop)} / ${px(f.max)}`,
    `dir ${f.dir > 0 ? "down \u2193" : "up \u2191"} \xB7 ${f.speed.toFixed(2)} px/s \xB7 frac ${(f.pos - Math.floor(f.pos)).toFixed(2)}`,
    `mode ${f.mode}${f.routeMode ? " (route legs)" : ""} \xB7 stops ${f.stops}`
  ];
  if (f.routeMode) {
    lines.push(
      `leg ${Math.min(f.routeIdx + 1, f.routeLen)}/${f.routeLen} \u2192 target ${f.target == null ? "\u2014" : px(f.target)}${f.routeStops > 1 ? ` \xB7 screen ${f.routeStop + 1}/${f.routeStops}` : ""}`
    );
  } else {
    lines.push(`stop index ${f.at < 0 ? "\u2014" : f.at}`);
  }
  if (f.visitedCount !== void 0 || f.stopKey !== void 0) {
    const total = f.stops || 0;
    const nth = f.at >= 0 ? f.at + 1 : 0;
    lines.push(
      `stop ${nth}/${total} \xB7 key ${(_b = (_a = f.stopKey) != null ? _a : f.dwellKey) != null ? _b : "\u2014"} \xB7 visited ${(_c = f.visitedCount) != null ? _c : 0}${f.pendingStops !== void 0 ? ` \xB7 pending ${f.pendingStops}` : ""}`
    );
  }
  if (f.anchor !== void 0) {
    lines.push(
      `anchor ${f.anchor} \u2192 top ${f.anchorTop == null ? "\u2014" : px(f.anchorTop)}${f.anchorDelta == null ? "" : ` (offset ${px(f.anchorDelta)} from toggle top)`}`
    );
  }
  if (f.orientation !== void 0) {
    lines.push(
      `orientation ${f.orientation}${f.viewport ? ` \xB7 ${f.viewport}` : ""} \xB7 same-math \u2714${f.layoutSig ? ` \xB7 layout ${f.layoutSig}` : ""}`
    );
  }
  if (f.skipCount !== void 0) {
    const last = ((_d = f.lastSkips) != null ? _d : []).join(", ");
    lines.push(`skips ${f.skipCount} recovered${last ? ` \xB7 last ${last}` : ""}`);
    if (f.dwellLeft === 0 && ((_e = f.pendingStops) != null ? _e : 0) > 0 && f.skipCount > 0) {
      lines.push(`\u26A0 ${f.pendingStops} stop(s) still unvisited on this leg`);
    }
  }
  if (f.dir < 0) {
    lines.push(
      `reverse \u2191 \xB7 dwell guard scoped to up-leg${f.reverseWrap == null ? "" : ` \xB7 wraps to stop ${f.reverseWrap}`}`
    );
  }
  lines.push(`dwellKey ${(_f = f.dwellKey) != null ? _f : "\u2014"} \xB7 ${f.dwellLeft > 0 ? `paused ${(f.dwellLeft / 1e3).toFixed(1)}s` : "running"}`);
  if (f.filter !== void 0) {
    const c = (_g = f.colors) != null ? _g : { red: 0, yellow: 0, green: 0, other: 0 };
    const found = (_h = f.stopsFound) != null ? _h : 0;
    const kept = (_i = f.stopsKept) != null ? _i : 0;
    lines.push(
      `filter ${f.filter} \xB7 kept ${kept}/${found} (\u{1F534}${c.red} \u{1F7E1}${c.yellow} \u{1F7E2}${c.green} \u26AA${c.other})`
    );
    if (f.filter !== "all toggles" && kept === 0) {
      lines.push(`\u26A0 filter matches 0 of ${found} toggles`);
    }
    lines.push(`target ${(_j = f.targetColor) != null ? _j : "\u2014"} \u2190 "${(_k = f.targetType) != null ? _k : "\u2014"}"`);
  }
  lines.push(`event ${f.lastEvent || "\u2014"}`);
  lines.push(`grade ${f.lastGrade || "\u2014"}`);
  if (f.thinkPhase)
    lines.push(`think ${f.thinkPhase}`);
  if (f.timing && f.timing.length) {
    lines.push("\u2014 timings \u2014");
    for (const t of f.timing)
      lines.push(t);
  }
  if (f.progress)
    lines.push(f.progress);
  return lines;
}
var ScrollDebugOverlay = class {
  constructor() {
    this.root = null;
    this.body = null;
  }
  mount(parent) {
    if (this.root)
      return;
    const root = parent.createDiv({ cls: "notion-toggle-scroll-debug" });
    root.createDiv({ cls: "notion-toggle-scroll-debug-title", text: "autoscroll debug" });
    this.body = root.createDiv({ cls: "notion-toggle-scroll-debug-body" });
    this.root = root;
  }
  update(frame) {
    if (!this.body)
      return;
    this.body.empty();
    for (const line of debugLines(frame)) {
      this.body.createDiv({ text: line });
    }
  }
  destroy() {
    var _a;
    (_a = this.root) == null ? void 0 : _a.remove();
    this.root = null;
    this.body = null;
  }
};
function filterFrame(input) {
  return {
    filter: input.filterLabel,
    stopsFound: input.found,
    stopsKept: input.kept,
    colors: input.colors,
    targetColor: input.targetColor,
    targetType: input.targetType
  };
}
function anchorFrame(input) {
  return {
    anchor: input.anchor,
    anchorTop: input.anchorTop,
    anchorDelta: input.anchorTop == null || input.stopTop == null ? null : input.stopTop - input.anchorTop
  };
}
function orientationFrame(input) {
  return {
    orientation: input.height >= input.width ? "portrait" : "landscape",
    viewport: `${Math.round(input.width)}x${Math.round(input.height)}`,
    layoutSig: input.layoutSig
  };
}
function skipFrame(input) {
  var _a;
  return {
    stopKey: input.stopKey,
    visitedCount: input.visited,
    pendingStops: input.pending,
    skipCount: input.skipped,
    lastSkips: input.lastSkips.slice(-3),
    reverseWrap: (_a = input.reverseWrap) != null ? _a : null
  };
}
function stopFrame(input) {
  return {
    ...anchorFrame(input),
    ...orientationFrame(input),
    ...skipFrame(input)
  };
}
function loopFrame(input) {
  const { container } = input;
  return {
    pos: input.pos,
    scrollTop: container.scrollTop,
    max: Math.max(0, container.scrollHeight - container.clientHeight),
    speed: input.speed,
    dir: input.dir,
    mode: input.mode,
    routeMode: false,
    target: null,
    routeIdx: input.routeIdx,
    routeLen: input.routeLen,
    routeStop: input.routeStop,
    routeStops: 1,
    stops: input.stops,
    at: input.at,
    dwellKey: input.dwellKey,
    dwellLeft: input.dwellUntil ? Math.max(0, input.dwellUntil - input.ts) : 0,
    lastEvent: input.lastEvent,
    lastGrade: input.lastGrade,
    progress: `progress ${input.progress}`
  };
}

// src/recolor.ts
var TRAFFIC_CYCLE = ["recall-red", "recall-yellow", "recall-green"];
function calloutTypeOfLine(line) {
  var _a, _b, _c;
  return (_c = (_b = (_a = line.match(/^>\s*\[!([^\]]+)\]/)) == null ? void 0 : _a[1]) == null ? void 0 : _b.trim()) != null ? _c : "";
}
function nextTrafficColor(current) {
  const idx = TRAFFIC_CYCLE.indexOf(current.trim());
  if (idx < 0)
    return TRAFFIC_CYCLE[0];
  return TRAFFIC_CYCLE[(idx + 1) % TRAFFIC_CYCLE.length];
}
function recolorHeaderLine(line, callout) {
  return line.replace(/^(>\s*)\[![^\]]+\]([+-]?)/, `$1[!${callout}]$2`);
}

// src/autoscroll-ui.ts
var ScrollBar = class {
  constructor(cb) {
    this.cb = cb;
    this.root = document.createElement("div");
    this.root.className = "ntt-scroll-bar";
    const row = document.createElement("div");
    row.className = "ntt-scroll-row";
    this.root.appendChild(row);
    const btn = (text, cls, fn) => {
      const b = document.createElement("button");
      b.className = `ntt-btn ntt-scroll-btn ${cls}`;
      b.textContent = text;
      b.addEventListener("click", (e) => {
        e.preventDefault();
        fn();
      });
      row.appendChild(b);
      return b;
    };
    this.runBtn = btn("\u23F8", "is-run", () => this.cb.onToggleRun());
    btn("\u2212", "is-slower", () => this.cb.onSlower());
    btn("+", "is-faster", () => this.cb.onFaster());
    this.revBtn = btn("\u2193", "is-reverse", () => this.cb.onReverse());
    this.filterBtn = btn("\u{1F534}", "is-filter", () => this.cb.onFilter());
    this.modeBtn = btn("\u221E", "is-mode", () => {
      var _a, _b;
      return (_b = (_a = this.cb).onMode) == null ? void 0 : _b.call(_a);
    });
    this.dwellBtn = btn("\u23F1", "is-dwell", () => {
      var _a, _b;
      return (_b = (_a = this.cb).onDwell) == null ? void 0 : _b.call(_a);
    });
    btn("\u2912", "is-top", () => {
      var _a, _b;
      return (_b = (_a = this.cb).onTop) == null ? void 0 : _b.call(_a);
    });
    btn("\u2715", "is-close", () => this.cb.onClose());
    this.runBtn.addEventListener("dblclick", () => {
      var _a, _b;
      return (_b = (_a = this.cb).onSpeedPresets) == null ? void 0 : _b.call(_a);
    });
    this.infoEl = document.createElement("div");
    this.infoEl.className = "ntt-scroll-info";
    this.root.appendChild(this.infoEl);
    document.body.appendChild(this.root);
  }
  render(d) {
    var _a, _b, _c, _d, _e, _f;
    this.runBtn.textContent = d.running ? "\u23F8" : "\u25B6";
    this.revBtn.textContent = d.reverse ? "\u2191" : "\u2193";
    this.revBtn.setAttribute("aria-label", d.reverse ? "Reverse (up)" : "Forward (down)");
    this.filterBtn.textContent = d.filterLabel === "all toggles" ? "\u26AA" : d.filterLabel;
    this.modeBtn.textContent = (_a = d.modeIcon) != null ? _a : "\u221E";
    this.modeBtn.setAttribute("aria-label", `Pause at: ${(_b = d.modeLabel) != null ? _b : "every toggle"}`);
    this.dwellBtn.textContent = (_c = d.dwellLabel) != null ? _c : "\u23F1";
    this.dwellBtn.setAttribute("aria-label", `Pause for ${(_d = d.dwellLabel) != null ? _d : ""}`);
    this.infoEl.textContent = `${(_e = d.speedLabel) != null ? _e : `${Math.round(d.speed)} px/s`} \xB7 ${(_f = d.modeLabel) != null ? _f : "every toggle"} \xB7 ${d.progress}`;
    this.root.classList.toggle("is-running", d.running);
  }
  destroy() {
    this.root.remove();
  }
};

// src/hold-pause.ts
var HOLD_PAUSE_MS = 250;
var HOLD_MOVE_TOLERANCE_PX = 12;
var HOLD_IGNORE_SELECTOR = ".ntt-fab-wrap, .ntt-scroll-bar, .modal, .modal-container, .menu, .notice, button, a, input, textarea, select";
function isIgnoredHoldTarget(target) {
  const el2 = target;
  if (!el2 || typeof el2.closest !== "function")
    return false;
  return !!el2.closest(HOLD_IGNORE_SELECTOR);
}
function movedTooFar(dx, dy, tolerance = HOLD_MOVE_TOLERANCE_PX) {
  return Math.abs(dx) > tolerance || Math.abs(dy) > tolerance;
}
var HoldPause = class {
  constructor(cb) {
    this.cb = cb;
    this.timer = null;
    this.held = false;
    this.startX = 0;
    this.startY = 0;
    this.attached = false;
    this.doc = null;
    this.down = (e) => {
      var _a;
      if (!this.cb.isActive())
        return;
      if (isIgnoredHoldTarget(e.target))
        return;
      this.startX = e.clientX;
      this.startY = e.clientY;
      this.cancel();
      this.timer = window.setTimeout(() => {
        this.timer = null;
        this.held = true;
        this.cb.onHold();
      }, (_a = this.cb.holdMs) != null ? _a : HOLD_PAUSE_MS);
    };
    this.move = (e) => {
      if (this.timer === null)
        return;
      if (movedTooFar(e.clientX - this.startX, e.clientY - this.startY))
        this.cancel();
    };
    this.up = () => {
      this.cancel();
      if (!this.held)
        return;
      this.held = false;
      this.cb.onRelease();
    };
  }
  attach(doc = document) {
    if (this.attached)
      return;
    this.attached = true;
    doc.addEventListener("pointerdown", this.down, true);
    doc.addEventListener("pointermove", this.move, true);
    doc.addEventListener("pointerup", this.up, true);
    doc.addEventListener("pointercancel", this.up, true);
    window.addEventListener("blur", this.up);
    this.doc = doc;
  }
  detach() {
    var _a;
    if (!this.attached)
      return;
    this.attached = false;
    const doc = (_a = this.doc) != null ? _a : document;
    doc.removeEventListener("pointerdown", this.down, true);
    doc.removeEventListener("pointermove", this.move, true);
    doc.removeEventListener("pointerup", this.up, true);
    doc.removeEventListener("pointercancel", this.up, true);
    window.removeEventListener("blur", this.up);
    this.cancel();
    if (this.held) {
      this.held = false;
      this.cb.onRelease();
    }
  }
  cancel() {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }
  /** Testing helper. */
  isHolding() {
    return this.held;
  }
};

// src/scroll-fab.ts
var FAB_LONG_PRESS_MS = 500;
var FAB_MOVE_TOLERANCE_PX = 12;
var FAB_AUTO_HIDE_MS = 3e3;
var FAB_PROGRAMMATIC_WINDOW_MS = 150;
var programmaticUntil = 0;
function markProgrammaticScroll(now = Date.now()) {
  programmaticUntil = now + FAB_PROGRAMMATIC_WINDOW_MS;
}
function isProgrammaticScroll(now = Date.now()) {
  return now < programmaticUntil;
}
var SVG_NS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs) {
  const el2 = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs))
    el2.setAttribute(k, v);
  return el2;
}
function buildLayersIcon(reverse = false, running = false) {
  const svg = svgEl("svg", {
    viewBox: "0 0 24 24",
    width: "40",
    height: "40",
    "aria-hidden": "true",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  });
  svg.classList.add("ntt-fab-layers");
  if (reverse)
    svg.classList.add("is-reverse");
  if (running)
    svg.classList.add("is-stepping");
  const plate = svgEl("path", { d: "M12 2.6 21.2 8 12 13.4 2.8 8Z" });
  plate.classList.add("ntt-layer", "ntt-layer-1");
  const mid = svgEl("path", { d: "M3 12.1 12 17.3 21 12.1" });
  mid.classList.add("ntt-layer", "ntt-layer-2");
  const low = svgEl("path", { d: "M3 16.2 12 21.4 21 16.2" });
  low.classList.add("ntt-layer", "ntt-layer-3");
  svg.appendChild(plate);
  svg.appendChild(mid);
  svg.appendChild(low);
  return svg;
}
function buildPlayIcon(reverse = false) {
  return buildLayersIcon(reverse, false);
}
var ScrollFab = class {
  constructor(cb) {
    this.cb = cb;
    this.pressTimer = null;
    this.startX = 0;
    this.startY = 0;
    this.longFired = false;
    /* v1.1.8 auto-hide state (ported from the reader's useReaderChrome). */
    this.hideTimer = null;
    this.pinned = false;
    this.reverse = false;
    this.running = false;
    this.wake = () => this.show();
    this.wakeScroll = () => {
      if (isProgrammaticScroll())
        return;
      this.show();
    };
    this.wrap = document.createElement("div");
    this.wrap.className = "ntt-fab-wrap";
    this.root = document.createElement("button");
    this.root.className = "ntt-fab";
    this.icon = document.createElement("span");
    this.icon.className = "ntt-fab-icon";
    this.icon.appendChild(buildPlayIcon());
    this.root.appendChild(this.icon);
    this.root.type = "button";
    this.root.setAttribute("aria-label", "Autoscroll \u2014 tap to start, hold for settings");
    this.root.setAttribute("aria-pressed", "false");
    this.root.setAttribute("aria-keyshortcuts", "Control+Shift+S");
    this.root.title = "Autoscroll \u2014 tap to start, hold for settings";
    this.sr = document.createElement("span");
    this.sr.className = "ntt-fab-sr";
    this.sr.setAttribute("aria-live", "polite");
    this.sr.textContent = "Autoscroll stopped";
    this.root.appendChild(this.sr);
    this.setRunning(false);
    this.root.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (e.shiftKey)
          this.cb.onLongPress();
        else
          this.cb.onTap();
        this.show();
      }
    });
    this.root.addEventListener("focus", () => this.show());
    this.root.addEventListener("pointerdown", (e) => {
      this.longFired = false;
      this.startX = e.clientX;
      this.startY = e.clientY;
      this.cancelTimer();
      this.pressTimer = window.setTimeout(() => {
        this.pressTimer = null;
        this.longFired = true;
        this.root.classList.add("is-pressed");
        this.cb.onLongPress();
      }, FAB_LONG_PRESS_MS);
    });
    this.root.addEventListener("pointermove", (e) => {
      if (this.pressTimer === null)
        return;
      const dx = Math.abs(e.clientX - this.startX);
      const dy = Math.abs(e.clientY - this.startY);
      if (dx > FAB_MOVE_TOLERANCE_PX || dy > FAB_MOVE_TOLERANCE_PX) {
        this.cancelTimer();
      }
    });
    const finish = (e) => {
      this.root.classList.remove("is-pressed");
      if (this.pressTimer !== null) {
        this.cancelTimer();
        if (!this.longFired) {
          e.preventDefault();
          this.cb.onTap();
        }
      }
    };
    this.root.addEventListener("pointerup", finish);
    this.root.addEventListener("pointercancel", () => {
      this.cancelTimer();
      this.root.classList.remove("is-pressed");
    });
    this.root.addEventListener("click", (e) => e.preventDefault());
    this.root.addEventListener("contextmenu", (e) => e.preventDefault());
    this.wrap.appendChild(this.root);
    document.body.appendChild(this.wrap);
    document.addEventListener("pointerdown", this.wake, true);
    document.addEventListener("scroll", this.wakeScroll, true);
    this.arm();
  }
  cancelTimer() {
    if (this.pressTimer !== null) {
      window.clearTimeout(this.pressTimer);
      this.pressTimer = null;
    }
  }
  /** v1.4.2 — direction indicator: the chevron flips while reverse is on. */
  setReverse(reverse) {
    if (this.reverse === reverse)
      return;
    this.reverse = reverse;
    this.setRunning(this.running);
  }
  setRunning(running) {
    var _a;
    this.running = running;
    this.icon.textContent = "";
    this.icon.appendChild(buildLayersIcon(this.reverse, running));
    this.root.classList.toggle("is-reverse", this.reverse);
    this.root.setAttribute("aria-pressed", running ? "true" : "false");
    const dir = this.reverse ? "reverse, upwards" : "forward, downwards";
    if (this.sr) {
      this.sr.textContent = running ? `Autoscroll running ${dir}` : `Autoscroll stopped (${dir})`;
    }
    this.root.classList.toggle("is-running", running);
    this.wrap.classList.toggle("is-running", running);
    this.root.setAttribute(
      "aria-label",
      running ? `Autoscroll running ${dir} \u2014 tap to pause` : `Autoscroll (${dir}) \u2014 tap to start, hold for settings`
    );
    this.root.title = (_a = this.root.getAttribute("aria-label")) != null ? _a : "";
  }
  /* ---------- v1.1.8: auto-hide ---------- */
  clearHide() {
    if (this.hideTimer !== null) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }
  arm() {
    var _a;
    this.clearHide();
    if (this.pinned)
      return;
    this.hideTimer = window.setTimeout(() => {
      this.hideTimer = null;
      this.wrap.classList.add("is-hidden");
    }, (_a = this.cb.hideAfterMs) != null ? _a : FAB_AUTO_HIDE_MS);
  }
  /** Show the button and restart the idle timer. */
  show() {
    this.wrap.classList.remove("is-hidden");
    this.arm();
  }
  /** Keep the button on screen regardless of the idle timer (e.g. when paused). */
  setPinned(pinned) {
    this.pinned = pinned;
    if (pinned) {
      this.clearHide();
      this.wrap.classList.remove("is-hidden");
    } else {
      this.arm();
    }
  }
  isHidden() {
    return this.wrap.classList.contains("is-hidden");
  }
  destroy() {
    this.cancelTimer();
    this.clearHide();
    document.removeEventListener("pointerdown", this.wake, true);
    document.removeEventListener("scroll", this.wakeScroll, true);
    this.wrap.remove();
  }
};

// src/scroll-container.ts
var VIEW_SCROLLER_SELECTORS = [
  ".markdown-preview-view",
  ".cm-scroller",
  ".markdown-reading-view",
  ".markdown-source-view",
  ".view-content"
];
function canScroll(el2) {
  const h = el2;
  return !!h && typeof h.scrollHeight === "number" && h.scrollHeight - h.clientHeight > 2;
}
function isVisible(el2) {
  const h = el2;
  if (!h)
    return false;
  return h.offsetParent !== null;
}
function viewScrollCandidates(root, contentEl) {
  const out = [];
  for (const scope of [root, contentEl]) {
    if (!scope)
      continue;
    for (const sel of VIEW_SCROLLER_SELECTORS)
      out.push(scope.querySelector(sel));
  }
  out.push(root, contentEl);
  return dedupe(out);
}
function documentScrollCandidates(doc) {
  const out = [];
  const leaf = doc.querySelector(".workspace-leaf.mod-active");
  for (const scope of [leaf, doc]) {
    if (!scope)
      continue;
    for (const sel of VIEW_SCROLLER_SELECTORS) {
      out.push(...Array.from(scope.querySelectorAll(sel)));
    }
  }
  out.push(doc.scrollingElement, doc.documentElement, doc.body);
  return dedupe(out);
}
function pickScrollContainer(candidates) {
  for (const el2 of candidates)
    if (canScroll(el2) && isVisible(el2))
      return el2;
  for (const el2 of candidates)
    if (canScroll(el2))
      return el2;
  return null;
}
function pickAnyContainer(candidates) {
  var _a;
  const scroller = pickScrollContainer(candidates);
  if (scroller)
    return scroller;
  for (const el2 of candidates)
    if (isVisible(el2))
      return el2;
  return (_a = candidates.find(Boolean)) != null ? _a : null;
}
function shouldWaitForScrollable(hasView, sourceHasToggles, retries) {
  return hasView && sourceHasToggles && retries < 8;
}
function dedupe(list) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const el2 of list) {
    if (!el2 || seen.has(el2))
      continue;
    seen.add(el2);
    out.push(el2);
  }
  return out;
}
var SCROLL_STUCK_MS = 3e3;
var MSG_NO_SCROLLER = "Autoscroll stopped: this view has nothing to scroll. Open the note in reading view (or make the note longer than one screen) and try again.";
function isScrollStuck(stuckSince, now) {
  return stuckSince > 0 && now - stuckSince >= SCROLL_STUCK_MS;
}

// src/guide.ts
var TOOLBAR_COMMANDS = [
  { id: "toggle-list", name: "Toggle list", why: "Cursor par toggle banao; selected text ko toggle me badlo.", priority: 1 },
  { id: "tools-menu", name: "Tools", why: "Saare purane actions ek jagah, bina toolbar bhare.", priority: 2 },
  // v1.8.23 — Notion's two nesting buttons. Enter hamesha same level par naya
  // toggle banata hai; andar/bahar sirf inhi se (ya Tab / Shift+Tab se) hota hai.
  { id: "shove-into-toggle", name: "Indent (nest under the toggle above)", why: "Toggle ko upar wale toggle ke andar le jao (Notion ka Indent / Tab).", priority: 3 },
  { id: "move-out-of-toggle", name: "Outdent (move out one level)", why: "Toggle ko ek level bahar nikaalo (Notion ka Outdent / Shift+Tab).", priority: 4 },
  { id: "smart-autoscroll", name: "Autoscroll (start / pause revision)", why: "Optional: revision ek tap se shuru ya pause.", priority: 5 },
  { id: "smart-recall", name: "Recall (start / pause session)", why: "Optional: recall session ek tap me.", priority: 6 },
  { id: "autoscroll-reverse", name: "Autoscroll: reverse direction", why: "Optional: reverse shortcut ke liye.", priority: 7 },
  { id: "autoscroll-sheet", name: "Autoscroll: sheet (all controls)", why: "Optional: speed aur mode control ke liye.", priority: 8 }
];
var TOOLBAR_STEPS = [
  "Obsidian Settings \u2699\uFE0F \u2192 Mobile \u2192 Manage toolbar kholo.",
  "Toggle list aur Tools add karo; baaki purane buttons zaroorat na ho to hata do.",
  "Nesting ke liye Indent aur Outdent add karo (Obsidian ke apne Indent / Unindent buttons bhi toggle par yahi kaam karte hain).",
  "Recall aur Autoscroll ko sirf roz use karte ho to direct rakho."
];
function toggleGuideDone(done, id) {
  const set = new Set(done);
  if (set.has(id))
    set.delete(id);
  else
    set.add(id);
  return TOOLBAR_COMMANDS.filter((c) => set.has(c.id)).map((c) => c.id);
}
function guideProgress(done) {
  const known = new Set(TOOLBAR_COMMANDS.map((c) => c.id));
  const count = done.filter((id) => known.has(id)).length;
  return `${count}/${TOOLBAR_COMMANDS.length}`;
}
function fabShouldShow(enabled, noteOpen, _controlBarVisible = false, markdownViewActive = true, overlayOpen = false) {
  return enabled && noteOpen && markdownViewActive && !overlayOpen;
}
var MSG_NOT_RUNNING = 'Autoscroll band hai \u2014 pehle "Autoscroll (start / pause revision)" chalao (Ctrl/Cmd+Shift+S), ya floating \u25B6 dabao.';
var MSG_PLAIN_SCROLL = "Is note me koi toggle nahi mila \u2014 plain scroll chalu (koi stop nahi). Toggle chahiye to > [!note]- banao.";
var HOTKEYS = [
  { id: "smart-autoscroll", label: "Ctrl/Cmd+Shift+S" },
  { id: "autoscroll-reverse", label: "Ctrl/Cmd+Shift+R" },
  { id: "autoscroll-sheet", label: "Ctrl/Cmd+Shift+A" }
];
function hotkeyLabel(id) {
  var _a, _b;
  return (_b = (_a = HOTKEYS.find((h) => h.id === id)) == null ? void 0 : _a.label) != null ? _b : "";
}

// src/screen-stops.ts
var DEFAULT_SCREEN_OVERLAP = 0.1;
var MAX_SCREEN_OVERLAP = 0.5;
var MAX_SCREEN_STOPS = 2e3;
var KNOWN_ADVANCE = ["toggles", "screens", "both"];
function normalizeAdvanceBy(value) {
  return KNOWN_ADVANCE.includes(value) ? value : "toggles";
}
function clampScreenOverlap(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0)
    return 0;
  return Math.min(MAX_SCREEN_OVERLAP, Math.round(n * 100) / 100);
}
function screenStops(contentHeight, viewport, overlap = DEFAULT_SCREEN_OVERLAP) {
  const vh = Math.max(1, Math.floor(Number.isFinite(Number(viewport)) ? Number(viewport) : 0));
  const height = Math.max(0, Math.floor(Number.isFinite(Number(contentHeight)) ? Number(contentHeight) : 0));
  if (height <= vh)
    return [0];
  const step = Math.max(1, Math.round(vh * (1 - clampScreenOverlap(overlap))));
  const last = height - vh;
  const out = [];
  for (let top = 0; top < last && out.length < MAX_SCREEN_STOPS - 1; top += step) {
    out.push(top);
  }
  out.push(last);
  return out;
}
function isScreenStop(page) {
  return !Number.isFinite(page) || page <= 0;
}
var DEFAULT_VIEWPORT_PCT = 0.9;
var MIN_VIEWPORT_PCT = 0.5;
var DEFAULT_SCREEN_DWELL_MS = 4e3;
var MIN_SCREEN_DWELL_MS = 1e3;
var MAX_SCREEN_DWELL_MS = 36e5;
function clampViewportPct(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0)
    return DEFAULT_VIEWPORT_PCT;
  const pct2 = n > 1 ? n / 100 : n;
  return Math.min(1, Math.max(MIN_VIEWPORT_PCT, Math.round(pct2 * 100) / 100));
}
function clampScreenDwellMs(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0)
    return DEFAULT_SCREEN_DWELL_MS;
  return Math.min(MAX_SCREEN_DWELL_MS, Math.max(MIN_SCREEN_DWELL_MS, Math.round(n)));
}
function usableViewport(clientHeight, pct2 = DEFAULT_VIEWPORT_PCT) {
  const h = Number(clientHeight);
  const vh = Number.isFinite(h) && h > 0 ? h : 1;
  return Math.max(1, Math.floor(vh * clampViewportPct(pct2)));
}
function filterScreenStops(stops, toggleTops, viewport, prune = true) {
  if (!prune)
    return stops;
  const tops = toggleTops.filter((t) => Number.isFinite(t));
  if (tops.length === 0)
    return stops;
  const vh = Math.max(1, Math.floor(viewport));
  const kept = stops.filter((top) => tops.some((t) => t >= top && t < top + vh));
  return kept;
}
function screenPlan(contentHeight, clientHeight, pct2 = DEFAULT_VIEWPORT_PCT, overlap = DEFAULT_SCREEN_OVERLAP) {
  const viewportPx = Math.max(1, Math.floor(Number(clientHeight) > 0 ? Number(clientHeight) : 1));
  const usedPct = clampViewportPct(pct2);
  const screenPx = usableViewport(viewportPx, usedPct);
  const usedOverlap = clampScreenOverlap(overlap);
  const stepPx = Math.max(1, Math.round(screenPx * (1 - usedOverlap)));
  const stops = screenStops(contentHeight, screenPx, usedOverlap);
  return {
    viewportPx,
    pct: usedPct,
    screenPx,
    overlap: usedOverlap,
    overlapPx: screenPx - stepPx,
    stepPx,
    stops,
    count: stops.length,
    lastTop: stops.length ? stops[stops.length - 1] : 0
  };
}
function describeScreenPlan(plan) {
  return [
    `${plan.viewportPx} px \xD7 ${Math.round(plan.pct * 100)}% = ${plan.screenPx} px`,
    `overlap ${Math.round(plan.overlap * 100)}% = ${plan.overlapPx} px`,
    `step ${plan.stepPx} px`,
    `${plan.count} screen${plan.count === 1 ? "" : "s"}`
  ].join(" \xB7 ");
}
function screenMergeTolerance(screenPx) {
  return Math.max(1, Math.round(Math.max(1, screenPx) * 0.25));
}
function plannedScreenTops(plan, filtered, keptTops, fullyRendered, maxScroll) {
  const selected = filtered ? filterScreenStops(plan.stops, keptTops, plan.screenPx, fullyRendered) : plan.stops;
  const limit = Math.max(0, maxScroll);
  return [...new Set(selected.map((top) => Math.min(top, limit)))];
}

// src/full-render.ts
var NO_FULL_RENDER = { renderer: null, previous: false, forced: false };
function rendererOf(view) {
  var _a;
  const renderer = (_a = view == null ? void 0 : view.previewMode) == null ? void 0 : _a.renderer;
  return renderer && typeof renderer === "object" ? renderer : null;
}
function ensureFullRender(view) {
  var _a;
  const renderer = rendererOf(view);
  if (!renderer || typeof renderer.showAll !== "boolean")
    return NO_FULL_RENDER;
  const previous = renderer.showAll;
  if (previous)
    return { renderer, previous, forced: false };
  try {
    renderer.showAll = true;
    (_a = renderer.rerender) == null ? void 0 : _a.call(renderer, true);
  } catch (e) {
    return NO_FULL_RENDER;
  }
  return { renderer, previous, forced: true };
}
function restoreFullRender(handle) {
  var _a, _b;
  if (!(handle == null ? void 0 : handle.forced) || !handle.renderer)
    return false;
  try {
    handle.renderer.showAll = handle.previous;
    (_b = (_a = handle.renderer).rerender) == null ? void 0 : _b.call(_a, true);
  } catch (e) {
    return false;
  }
  return true;
}

// src/screen-run.ts
var SCREEN_KEY_PREFIX = "screen:";
var MAX_GAP_SCREEN_STOPS = 400;
function gapScreenStops(toggleStops, stepPx, maxScroll, tolerance, screenHeight = stepPx) {
  const out = [];
  const step = Math.floor(stepPx);
  const tol = Math.max(0, tolerance);
  const end = Math.max(0, Math.floor(maxScroll));
  if (!Number.isFinite(step) || step < 1 || step <= tol || !Number.isFinite(end) || end <= 0)
    return out;
  const anchors = [...toggleStops].filter((s) => Number.isFinite(s.top)).sort((a, b) => a.top - b.top).filter((s, i, arr) => i === 0 || Math.abs(s.top - arr[i - 1].top) > tol);
  const segments = [];
  let start = 0;
  let anchor = "^";
  for (const a of anchors) {
    const top = Math.max(0, Math.min(end, a.top));
    segments.push({ start, end: top, anchor });
    start = top;
    anchor = a.key;
  }
  segments.push({ start, end, anchor });
  const push = (top, key) => {
    if (out.length >= MAX_GAP_SCREEN_STOPS)
      return;
    out.push({
      page: -(out.length + 1),
      top,
      height: screenHeight,
      index: 0,
      key,
      identity: key
    });
  };
  for (const seg of segments) {
    if (seg.end - seg.start <= tol)
      continue;
    let n = 1;
    let last = seg.start;
    for (let top = seg.start + step; top < seg.end - tol; top += step, n++) {
      push(top, `${SCREEN_KEY_PREFIX}${seg.anchor}:${n}`);
      last = top;
    }
    if (seg.end === end && end - last > tol)
      push(end, `${SCREEN_KEY_PREFIX}${seg.anchor}:end`);
  }
  return out;
}
function stopHoldMs(stop, holdSeconds, screenDwellMs, chunked = false) {
  const screen = Math.max(0, screenDwellMs);
  if (isScreenStop(stop.page) || stop.index > 0)
    return screen;
  const hold = Math.max(0, holdSeconds) * 1e3;
  return chunked ? Math.max(hold, screen) : hold;
}
function isContinuationStop(stop) {
  return !isScreenStop(stop.page) && stop.index > 0;
}
function screenStopLabel(stop, dwellMs) {
  return `screen stop ${stop.key.replace(SCREEN_KEY_PREFIX, "")} @ ${Math.round(stop.top)} \xB7 ${(dwellMs / 1e3).toFixed(1)}s`;
}
function keepOpenAtDwellEnd(targets, visited, open, pos, dir) {
  if (!open)
    return false;
  const bottom = open.top + Math.max(0, open.height);
  for (const t of targets) {
    if (visited.has(t.key))
      continue;
    const ahead = dir < 0 ? t.top < pos - 1 : t.top > pos + 1;
    if (!ahead)
      continue;
    const sameToggle = !isScreenStop(t.page) && t.index > 0 && (open.identity && t.identity === open.identity || !open.identity && open.page !== void 0 && t.page === open.page);
    if (sameToggle)
      return true;
    if (isScreenStop(t.page) && t.top > open.top && t.top < bottom)
      return true;
  }
  return false;
}
function waitFor(ready, opts = {}) {
  var _a, _b, _c, _d;
  const every = Math.max(1, (_a = opts.everyMs) != null ? _a : 50);
  const timeout = Math.max(0, (_b = opts.timeoutMs) != null ? _b : 2500);
  const schedule = (_c = opts.setTimeout) != null ? _c : (fn, ms3) => setTimeout(fn, ms3);
  const now = (_d = opts.now) != null ? _d : () => Date.now();
  const started = now();
  return new Promise((resolve) => {
    const tick2 = () => {
      let ok = false;
      try {
        ok = ready();
      } catch (e) {
        ok = false;
      }
      if (ok)
        return resolve(true);
      if (now() - started >= timeout)
        return resolve(false);
      schedule(tick2, every);
    };
    tick2();
  });
}
function answersNotice(open, r) {
  const verb = open ? "Opened" : "Closed";
  const noun = (n) => `${n} answer${n === 1 ? "" : "s"}`;
  if (r.rendered === 0)
    return "No answer toggles in this note.";
  const total = Math.max(r.total, r.rendered);
  if (r.total > r.rendered) {
    return `${verb} ${r.rendered} of ${total} answers \u2014 the rest will ${open ? "open" : "close"} as you scroll.`;
  }
  if (r.changed === 0)
    return `All ${noun(r.rendered)} already ${open ? "open" : "closed"}.`;
  if (total === 1)
    return `${verb} ${noun(1)}.`;
  return `${verb} ${r.rendered} of ${total} answers.`;
}
function answersNoticeIsImportant(r) {
  return r.rendered === 0 || r.total > r.rendered;
}

// src/source-toggles.ts
var CALLOUT_RE = /^[ \t]*(?:>[ \t]*)+\[!([^\]\n]+)\]([+-]?)/gm;
function withoutFences(text) {
  return text.replace(/^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[ \t]*$/gm, "");
}
function scanSourceToggles(text) {
  var _a, _b;
  const src = withoutFences(String(text != null ? text : ""));
  const kinds = [];
  let foldable = 0;
  for (const m of src.matchAll(CALLOUT_RE)) {
    kinds.push(kindOf(m[1]));
    if (m[2] === "-" || m[2] === "+")
      foldable++;
  }
  const tags = Array.from(src.matchAll(/<details\b[^>]*>/gi));
  const details = tags.length;
  for (const tag of tags)
    kinds.push(kindOf((_b = (_a = tag[0].match(/data-callout=["']([^"']+)["']/i)) == null ? void 0 : _a[1]) != null ? _b : "other"));
  return { kinds, total: kinds.length, foldable: foldable + details };
}
function sourceMatchCount(text, filter = []) {
  const { kinds } = scanSourceToggles(text);
  if (!filter || filter.length === 0)
    return kinds.length;
  return kinds.filter((k) => matchesFilter(k, filter)).length;
}
function sourceKindCounts(text) {
  var _a;
  const out = {};
  for (const kind of scanSourceToggles(text).kinds)
    out[kind] = ((_a = out[kind]) != null ? _a : 0) + 1;
  return out;
}
function isFullyRendered(domCount, sourceTotal) {
  if (!Number.isFinite(sourceTotal) || sourceTotal <= 0)
    return true;
  return Number(domCount) >= sourceTotal;
}

// src/answer-state.ts
function createAnswerWantState() {
  return { file: null, want: null };
}
function rememberAnswerWant(state, file, want) {
  state.file = file != null ? file : null;
  state.want = want;
}
function forgetAnswerWant(state) {
  state.file = null;
  state.want = null;
}
function wantedAnswerState(state, file) {
  if (!state.want)
    return null;
  const current = file != null ? file : null;
  if (state.file !== current)
    return null;
  return state.want;
}
function applyWanted(el2, want, io) {
  const open = want === "open";
  if (io.isOpen(el2) === open)
    return false;
  io.setOpen(el2, open);
  return true;
}
function applyWantedToAll(els, want, io) {
  let changed = 0;
  for (const el2 of els)
    if (applyWanted(el2, want, io))
      changed++;
  return changed;
}
function answerApplyIo(want, quiz, io) {
  if (!quiz)
    return { isOpen: io.isOpen, setOpen: io.setOpen };
  const open = want === "open";
  return { isOpen: () => !open, setOpen: (el2, next) => io.setQuizVisible(el2, next) };
}
async function sweepRender(opts) {
  var _a, _b, _c;
  const { scroller } = opts;
  const startedAt = opts.now();
  const timeout = Math.max(0, (_a = opts.timeoutMs) != null ? _a : 4e3);
  const maxHops = Math.max(1, (_b = opts.maxHops) != null ? _b : 400);
  const viewport = Math.max(1, scroller.clientHeight || 1);
  const step = Math.max(1, Math.round(viewport * ((_c = opts.stepRatio) != null ? _c : 0.8)));
  const home = scroller.scrollTop;
  let hops = 0;
  opts.flush();
  try {
    while (!opts.done() && hops < maxHops) {
      const bottom = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const next = Math.min(bottom, scroller.scrollTop + step);
      const atEnd2 = next <= scroller.scrollTop;
      scroller.scrollTop = next;
      hops++;
      await opts.frame();
      opts.flush();
      if (atEnd2)
        break;
      if (opts.now() - startedAt >= timeout)
        break;
    }
  } finally {
    scroller.scrollTop = home;
  }
  return { complete: opts.done(), hops };
}
async function runAnswerSweep(o) {
  const enough = () => o.sourceFoldable > 0 && o.foldableEls(o.container).length >= o.sourceFoldable;
  let changed = o.apply(o.container);
  if (o.scroller && !enough()) {
    await sweepRender({
      scroller: o.scroller,
      flush: () => {
        changed += o.apply(o.container);
      },
      done: enough,
      frame: o.frame,
      now: o.now
    });
  }
  return { changed, rendered: o.foldableEls(o.container).length, total: o.sourceFoldable };
}
function runAnswerRule(held, autoOpen, autoClose) {
  return {
    open: autoOpen && held !== "closed",
    close: autoClose && held !== "open",
    think: autoOpen && held === null
  };
}

// src/reader/fsrsScheduler.ts
var FSRS_W = [
  0.4072,
  1.1829,
  3.1262,
  15.4722,
  7.2102,
  0.5316,
  1.0651,
  0.0234,
  1.616,
  0.1544,
  1.0824,
  1.9813,
  0.0953,
  0.2975,
  2.2042,
  0.2407,
  2.9466,
  0.5034,
  0.6567
];
var DECAY = -0.5;
var FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
var RETENTION_TARGET = 0.9;
var MS_PER_DAY = 864e5;
var clamp2 = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
var newCard2 = (page) => ({
  page,
  difficulty: 0,
  stability: 0,
  lastReviewedAt: 0,
  reps: 0,
  lapses: 0
});
var isNewCard = (c) => !c.lastReviewedAt || c.stability <= 0;
var elapsedDays = (card, now) => Math.max(0, (now - card.lastReviewedAt) / MS_PER_DAY);
function retrievability(card, now) {
  if (isNewCard(card))
    return 0;
  const t = elapsedDays(card, now);
  return clamp2(Math.pow(1 + FACTOR * (t / card.stability), DECAY), 0, 1);
}
var isDue2 = (card, now, retention = RETENTION_TARGET) => !isNewCard(card) && retrievability(card, now) < retention;
var initialStability = (g) => Math.max(0.1, FSRS_W[g - 1]);
var initialDifficulty = (g) => clamp2(FSRS_W[4] - Math.exp(FSRS_W[5] * (g - 1)) + 1, 1, 10);
var nextDifficulty = (d, g) => {
  const delta = d - FSRS_W[6] * (g - 3);
  const reverted = FSRS_W[7] * initialDifficulty(4) + (1 - FSRS_W[7]) * delta;
  return clamp2(reverted, 1, 10);
};
var recallStability = (d, s, r, g) => {
  const hardPenalty = g === 2 ? FSRS_W[15] : 1;
  const easyBonus = g === 4 ? FSRS_W[16] : 1;
  return s * (1 + Math.exp(FSRS_W[8]) * (11 - d) * Math.pow(s, -FSRS_W[9]) * (Math.exp((1 - r) * FSRS_W[10]) - 1) * hardPenalty * easyBonus);
};
var forgetStability = (d, s, r) => FSRS_W[11] * Math.pow(d, -FSRS_W[12]) * (Math.pow(s + 1, FSRS_W[13]) - 1) * Math.exp((1 - r) * FSRS_W[14]);
function reviewCard(card, grade, now) {
  if (isNewCard(card)) {
    return {
      ...card,
      difficulty: initialDifficulty(grade),
      stability: initialStability(grade),
      lastReviewedAt: now,
      reps: card.reps + 1,
      lapses: card.lapses + (grade === 1 ? 1 : 0)
    };
  }
  const r = retrievability(card, now);
  const d = nextDifficulty(card.difficulty, grade);
  const s = grade === 1 ? Math.min(forgetStability(card.difficulty, card.stability, r), card.stability) : recallStability(card.difficulty, card.stability, r, grade);
  return {
    ...card,
    difficulty: d,
    stability: clamp2(Number.isFinite(s) ? s : card.stability, 0.1, 36500),
    lastReviewedAt: now,
    reps: card.reps + 1,
    lapses: card.lapses + (grade === 1 ? 1 : 0)
  };
}
function inferGrade(ratio, revisited = false) {
  if (revisited)
    return 1;
  if (!Number.isFinite(ratio) || ratio <= 0)
    return 3;
  if (ratio >= 2)
    return 1;
  if (ratio >= 1.3)
    return 2;
  if (ratio >= 0.7)
    return 3;
  return 4;
}
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function interleave(pages, gap = 3) {
  const out = [];
  const pending = [...pages];
  while (pending.length) {
    let pick = 0;
    for (let i = 0; i < pending.length; i++) {
      const clash = out.slice(-gap).some((p) => Math.abs(p - pending[i]) <= 1);
      if (!clash) {
        pick = i;
        break;
      }
    }
    out.push(pending[pick]);
    pending.splice(pick, 1);
  }
  return out;
}
function weave(a, b, mix) {
  if (mix <= 0 || !b.length)
    return [...a, ...b];
  if (mix >= 1 || !a.length)
    return [...b, ...a];
  const out = [];
  let ia = 0;
  let ib = 0;
  let debt = 0;
  while (ia < a.length || ib < b.length) {
    debt += mix;
    if ((debt >= 1 || ia >= a.length) && ib < b.length) {
      out.push(b[ib++]);
      debt -= 1;
    } else if (ia < a.length) {
      out.push(a[ia++]);
    }
  }
  return out;
}
function buildShuffleRoute(cards, totalPages, opts = {}) {
  var _a, _b, _c, _d, _e, _f, _g;
  const now = (_a = opts.now) != null ? _a : Date.now();
  const limit = Math.max(1, (_b = opts.limit) != null ? _b : 500);
  const rand = seededRandom((_c = opts.seed) != null ? _c : 1);
  const retention = clamp2((_d = opts.retention) != null ? _d : RETENTION_TARGET, 0.7, 0.97);
  const newMix = clamp2((_e = opts.newMix) != null ? _e : 0, 0, 1);
  const leechThreshold = Math.max(2, Math.floor((_f = opts.leechThreshold) != null ? _f : 8));
  const lo = Math.max(1, Math.floor(opts.from || 1));
  const hi = Math.min(
    Math.max(1, Math.floor(totalPages || 0)),
    opts.to && opts.to > 0 ? Math.floor(opts.to) : Number.MAX_SAFE_INTEGER
  );
  if (!(hi >= lo))
    return [];
  const byPage = new Map(cards.map((c) => [c.page, c]));
  const deck = [];
  for (let p = lo; p <= hi; p++)
    deck.push((_g = byPage.get(p)) != null ? _g : newCard2(p));
  const dueAll = deck.filter((c) => isDue2(c, now, retention));
  const leeches = dueAll.filter((c) => c.lapses >= leechThreshold);
  const due = dueAll.filter((c) => c.lapses < leechThreshold);
  const fresh = deck.filter((c) => isNewCard(c));
  const known = deck.filter((c) => !isNewCard(c) && !isDue2(c, now, retention));
  const jitter = () => (rand() - 0.5) * 0.04;
  const byRecall = (a, b) => retrievability(a, now) + jitter() - (retrievability(b, now) + jitter());
  leeches.sort((a, b) => b.lapses - a.lapses || byRecall(a, b));
  due.sort(byRecall);
  known.sort((a, b) => a.stability - b.stability);
  const revision = [...leeches.map((c) => c.page), ...interleave(due.map((c) => c.page))];
  const ordered = [
    ...weave(revision, fresh.map((c) => c.page), newMix),
    ...interleave(known.map((c) => c.page))
  ];
  const capped = opts.sessionLimit && opts.sessionLimit > 0 ? ordered.slice(0, opts.sessionLimit) : ordered;
  return capped.slice(0, limit);
}
function deckStats(cards, totalPages, opts = {}) {
  var _a, _b, _c;
  const now = (_a = opts.now) != null ? _a : Date.now();
  const retention = clamp2((_b = opts.retention) != null ? _b : RETENTION_TARGET, 0.7, 0.97);
  const leechThreshold = Math.max(2, Math.floor((_c = opts.leechThreshold) != null ? _c : 8));
  const lo = Math.max(1, Math.floor(opts.from || 1));
  const hi = Math.min(
    Math.max(0, Math.floor(totalPages || 0)),
    opts.to && opts.to > 0 ? Math.floor(opts.to) : Number.MAX_SAFE_INTEGER
  );
  const total = Math.max(0, hi - lo + 1);
  const byPage = new Map(cards.map((c) => [c.page, c]));
  let dueCount2 = 0;
  let freshCount = 0;
  let leechCount = 0;
  let sum = 0;
  let seen = 0;
  for (let p = lo; p <= hi; p++) {
    const c = byPage.get(p);
    if (!c || isNewCard(c)) {
      freshCount++;
      continue;
    }
    seen++;
    sum += retrievability(c, now);
    if (isDue2(c, now, retention))
      dueCount2++;
    if (c.lapses >= leechThreshold)
      leechCount++;
  }
  return {
    total,
    due: dueCount2,
    fresh: freshCount,
    leeches: leechCount,
    avgRecall: seen ? sum / seen : null
  };
}
function forecastDue(cards, totalPages, days = 7, opts = {}) {
  var _a, _b;
  const now = (_a = opts.now) != null ? _a : Date.now();
  const retention = clamp2((_b = opts.retention) != null ? _b : RETENTION_TARGET, 0.7, 0.97);
  const lo = Math.max(1, Math.floor(opts.from || 1));
  const hi = Math.min(
    Math.max(0, Math.floor(totalPages || 0)),
    opts.to && opts.to > 0 ? Math.floor(opts.to) : Number.MAX_SAFE_INTEGER
  );
  const byPage = new Map(cards.map((c) => [c.page, c]));
  const out = new Array(Math.max(1, days)).fill(0);
  for (let p = lo; p <= hi; p++) {
    const c = byPage.get(p);
    if (!c || isNewCard(c))
      continue;
    for (let d = 0; d < out.length; d++) {
      const at = now + d * MS_PER_DAY;
      const wasDue = d > 0 && isDue2(c, now + (d - 1) * MS_PER_DAY, retention);
      if (!wasDue && isDue2(c, at, retention)) {
        out[d]++;
        break;
      }
    }
  }
  return out;
}

// src/reader/shuffleDeck.ts
var MAX_DECK_PAGES = 500;
var isFinitePositive = (n) => typeof n === "number" && Number.isFinite(n) && n > 0;
function normalizeDeck(raw) {
  if (!Array.isArray(raw))
    return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== "object")
      continue;
    const c = item;
    if (!isFinitePositive(c.page))
      continue;
    out.push({
      page: Math.floor(c.page),
      difficulty: Number.isFinite(c.difficulty) ? Math.max(0, Math.min(10, c.difficulty)) : 0,
      stability: Number.isFinite(c.stability) ? Math.max(0, c.stability) : 0,
      lastReviewedAt: Number.isFinite(c.lastReviewedAt) ? Math.max(0, c.lastReviewedAt) : 0,
      reps: Number.isFinite(c.reps) ? Math.max(0, Math.floor(c.reps)) : 0,
      lapses: Number.isFinite(c.lapses) ? Math.max(0, Math.floor(c.lapses)) : 0
    });
    if (out.length >= MAX_DECK_PAGES)
      break;
  }
  return out;
}
function loadDeck(store, key) {
  if (!store || !key)
    return [];
  return normalizeDeck(store[key]);
}
function saveDeck(store, key, cards) {
  const next = { ...store != null ? store : {} };
  if (!key)
    return next;
  next[key] = cards.slice(0, MAX_DECK_PAGES);
  return next;
}
function resetDeck(store, key) {
  const next = { ...store != null ? store : {} };
  if (key)
    delete next[key];
  return next;
}
function recordReview(store, key, page, grade, now = Date.now()) {
  if (!key || !isFinitePositive(page))
    return [];
  const deck = loadDeck(store, key);
  const idx = deck.findIndex((c) => c.page === page);
  const current = idx >= 0 ? deck[idx] : newCard2(Math.floor(page));
  const next = reviewCard(current, grade, now);
  if (idx >= 0)
    deck[idx] = next;
  else
    deck.push(next);
  return deck;
}

// src/fsrs.ts
var gradeFromDwell = inferGrade;
var buildShuffleOrder = buildShuffleRoute;
var deckStats2 = deckStats;
function deckSummary(stats) {
  const recall = stats.avgRecall === null ? "\u2014" : `${Math.round(stats.avgRecall * 100)}%`;
  return `${stats.total} toggles \xB7 ${stats.due} due \xB7 ${stats.fresh} new \xB7 ${stats.leeches} hard \xB7 recall ${recall}`;
}

// src/quiz.ts
var DEFAULT_QUIZ = {
  quizSeconds: 20,
  quizRevealSeconds: 5,
  quizAutoNext: true,
  quizCloseAfterReveal: true,
  quizUseColorFilter: true,
  quizLoop: false,
  quizBeepOnTimeUp: true,
  quizKeepAnswersOpen: false
};
var QUIZ_SECONDS_MIN = 1;
var QUIZ_SECONDS_MAX = 43200;
var QUIZ_PRESETS = [10, 30, 60, 300, 900, 3600];
var REVEAL_SECONDS_MAX = 3600;
function clampQuizSeconds(seconds) {
  if (!Number.isFinite(seconds))
    return DEFAULT_QUIZ.quizSeconds;
  return Math.min(QUIZ_SECONDS_MAX, Math.max(QUIZ_SECONDS_MIN, Math.round(seconds)));
}
function clampRevealSeconds(seconds) {
  if (!Number.isFinite(seconds))
    return DEFAULT_QUIZ.quizRevealSeconds;
  return Math.min(REVEAL_SECONDS_MAX, Math.max(1, Math.round(seconds)));
}
function formatQuizSeconds(seconds) {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60)
    return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor(s % 3600 / 60);
  if (h > 0)
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  const remS = s % 60;
  return remS > 0 ? `${m}m ${remS}s` : `${m}m`;
}
function unitMultiplier(unit) {
  const u = (unit != null ? unit : "s").toLowerCase();
  return u === "h" ? 3600 : u === "m" ? 60 : 1;
}
function parseQuestionSeconds(title, fallback) {
  const text = title != null ? title : "";
  const unit = "([smh])(?![a-z])";
  const patterns = [
    new RegExp(`\u23F1\\s*(\\d{1,6})\\s*(?:${unit})?`, "i"),
    new RegExp(`\u23F2\\s*(\\d{1,6})\\s*(?:${unit})?`, "i"),
    new RegExp(`\\[\\s*(\\d{1,6})\\s*${unit}\\s*\\]`, "i"),
    new RegExp(`\\(\\s*(\\d{1,6})\\s*${unit}\\s*\\)`, "i"),
    new RegExp(`@\\s*(\\d{1,6})\\s*${unit}`, "i")
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m)
      return clampQuizSeconds(Number(m[1]) * unitMultiplier(m[2]));
  }
  return clampQuizSeconds(fallback);
}
function questionMs(title, s) {
  return parseQuestionSeconds(title, s.quizSeconds) * 1e3;
}
function startQuiz(titles, s) {
  return {
    at: 0,
    phase: titles.length ? "question" : "done",
    remaining: titles.length ? questionMs(titles[0], s) : 0,
    total: titles.length,
    answered: 0,
    running: titles.length > 0,
    elapsedMs: 0
  };
}
function quizTick(state, elapsed, titles, s) {
  if (state.phase === "done" || !state.running || elapsed <= 0) {
    return { state, event: null };
  }
  const elapsedMs = state.elapsedMs + elapsed;
  const remaining = state.remaining - elapsed;
  if (remaining > 0) {
    return { state: { ...state, remaining, elapsedMs }, event: null };
  }
  if (state.phase === "question") {
    return {
      state: {
        ...state,
        phase: "reveal",
        remaining: clampRevealSeconds(s.quizRevealSeconds) * 1e3,
        elapsedMs
      },
      event: "reveal"
    };
  }
  const answered = state.answered + 1;
  if (!s.quizAutoNext) {
    return {
      state: { ...state, remaining: 0, running: false, answered, elapsedMs },
      event: null
    };
  }
  return { ...advance({ ...state, answered, elapsedMs }, titles, s) };
}
function advance(state, titles, s) {
  const nextAt = state.at + 1;
  if (nextAt >= state.total) {
    if (s.quizLoop && state.total > 0) {
      return {
        state: {
          ...state,
          at: 0,
          phase: "question",
          remaining: questionMs(titles[0], s),
          running: true
        },
        event: "next"
      };
    }
    return {
      state: { ...state, phase: "done", remaining: 0, running: false },
      event: "done"
    };
  }
  return {
    state: {
      ...state,
      at: nextAt,
      phase: "question",
      remaining: questionMs(titles[nextAt], s),
      running: true
    },
    event: "next"
  };
}
function revealNow(state, s) {
  if (state.phase !== "question")
    return { state, event: null };
  return {
    state: {
      ...state,
      phase: "reveal",
      remaining: clampRevealSeconds(s.quizRevealSeconds) * 1e3,
      running: true
    },
    event: "reveal"
  };
}
function skipQuestion(state, titles, s) {
  if (state.phase === "done")
    return { state, event: null };
  return advance({ ...state, answered: state.answered + 1 }, titles, s);
}
function pauseQuiz(state) {
  return state.phase === "done" ? state : { ...state, running: false };
}
function resumeQuiz(state) {
  return state.phase === "done" ? state : { ...state, running: true };
}
function quizProgressLabel(state) {
  if (state.total === 0)
    return "Q 0/0";
  const shown = state.phase === "done" ? state.total : Math.min(state.at + 1, state.total);
  return `Q ${shown}/${state.total}`;
}
function quizPhaseRatio(state, titles, s) {
  if (state.phase === "done")
    return 0;
  const total = state.phase === "reveal" ? clampRevealSeconds(s.quizRevealSeconds) * 1e3 : questionMs(titles[state.at], s);
  if (!(total > 0))
    return 0;
  return Math.min(1, Math.max(0, state.remaining / total));
}
function quizSummary(state) {
  const minutes = Math.round(state.elapsedMs / 6e4);
  const q = state.answered;
  return `Quiz finished \u2014 ${q} question${q === 1 ? "" : "s"} \xB7 ${minutes}m`;
}
function quizStartLabel(count, s) {
  return `Quiz started \u2014 ${count} question${count === 1 ? "" : "s"} \xB7 ${formatQuizSeconds(
    clampQuizSeconds(s.quizSeconds)
  )} each \xB7 reveal ${formatQuizSeconds(clampRevealSeconds(s.quizRevealSeconds))}`;
}

// src/toggle-dom.ts
var TOGGLE_SELECTOR = ".callout, details, [data-callout]";
function collectToggleElsFiltered(root, keep) {
  const nodes = Array.from(root.querySelectorAll(TOGGLE_SELECTOR)).filter(keep);
  return nodes.filter((el2) => !nodes.some((other) => other !== el2 && other.contains(el2)));
}
function collectToggleEls(root) {
  return collectToggleElsFiltered(root, () => true);
}
function toggleIdentity(el2) {
  const kind = toggleTypeOf(el2).trim().toLowerCase();
  const title = toggleTitleOf(el2).replace(/\s+/g, " ").trim().toLowerCase();
  return `${kind}\0${title}`;
}
function scanToggleEls(root, keep) {
  const all = Array.from(root.querySelectorAll(TOGGLE_SELECTOR));
  const numberOf = /* @__PURE__ */ new Map();
  all.forEach((el2, i) => numberOf.set(el2, i + 1));
  const questionOf = questionNumbers(all);
  return collectToggleElsFiltered(root, keep).map((el2) => {
    var _a, _b, _c;
    return {
      el: el2,
      ordinal: (_a = numberOf.get(el2)) != null ? _a : 0,
      question: (_c = (_b = questionOf.get(el2)) != null ? _b : numberOf.get(el2)) != null ? _c : 0,
      identity: toggleIdentity(el2)
    };
  });
}
function questionNumbers(all) {
  var _a;
  const set = new Set(all);
  const out = /* @__PURE__ */ new Map();
  let n = 0;
  for (const el2 of all) {
    let top = null;
    for (let p = el2.parentElement; p; p = p.parentElement)
      if (set.has(p))
        top = p;
    if (!top)
      out.set(el2, ++n);
    else
      out.set(el2, (_a = out.get(top)) != null ? _a : n);
  }
  return out;
}
function noteToggleCount(root) {
  return root.querySelectorAll(TOGGLE_SELECTOR).length;
}
function isFoldableToggle(el2) {
  if (el2.tagName.toLowerCase() === "details")
    return true;
  return el2.classList.contains("is-collapsible") || el2.classList.contains("is-collapsed") || !!el2.querySelector(":scope > .callout-title .callout-fold");
}
function foldableToggleEls(root) {
  return Array.from(root.querySelectorAll(TOGGLE_SELECTOR)).filter(isFoldableToggle);
}
function toggleTypeOf(el2) {
  var _a;
  return (_a = el2.getAttribute("data-callout")) != null ? _a : el2.className.split(/\s+/).filter((c) => c && !c.startsWith("ntt-")).join(" ") || (el2.tagName.toLowerCase() === "details" ? "details" : "");
}
function isToggleOpen(el2) {
  if (el2.tagName.toLowerCase() === "details")
    return el2.open;
  return !el2.classList.contains("is-collapsed");
}
function setToggleOpen2(el2, open) {
  if (el2.tagName.toLowerCase() === "details") {
    el2.open = open;
    return;
  }
  if (isToggleOpen(el2) === open)
    return;
  const title = el2.querySelector(".callout-title");
  title == null ? void 0 : title.click();
  if (isToggleOpen(el2) !== open)
    el2.classList.toggle("is-collapsed", !open);
}
function toggleTitleOf(el2) {
  var _a, _b, _c, _d;
  if (el2.tagName.toLowerCase() === "details") {
    const copy2 = (_a = el2.querySelector("summary")) == null ? void 0 : _a.cloneNode(true);
    copy2 == null ? void 0 : copy2.querySelectorAll(".ntt-think-badge").forEach((badge) => badge.remove());
    return (_b = copy2 == null ? void 0 : copy2.textContent) != null ? _b : "";
  }
  const row = (_c = el2.querySelector(".callout-title-inner")) != null ? _c : el2.querySelector(".callout-title");
  const copy = row == null ? void 0 : row.cloneNode(true);
  copy == null ? void 0 : copy.querySelectorAll(".ntt-think-badge").forEach((badge) => badge.remove());
  return (_d = copy == null ? void 0 : copy.textContent) != null ? _d : "";
}

// src/quiz-ui.ts
var SVG_NS2 = "http://www.w3.org/2000/svg";
function svgEl2(tag, attrs) {
  const el2 = document.createElementNS(SVG_NS2, tag);
  for (const [k, v] of Object.entries(attrs))
    el2.setAttribute(k, v);
  return el2;
}
function buildQuizIcon(kind) {
  const svg = svgEl2("svg", {
    viewBox: "0 0 24 24",
    width: "20",
    height: "20",
    "aria-hidden": "true",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  });
  const path = (d) => svg.appendChild(svgEl2("path", { d }));
  switch (kind) {
    case "pause":
      path("M9 5v14");
      path("M15 5v14");
      break;
    case "play":
      svg.appendChild(
        svgEl2("path", { d: "M7 4.5l12 7.5-12 7.5z", fill: "currentColor", stroke: "none" })
      );
      break;
    case "reveal":
      path("M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z");
      svg.appendChild(svgEl2("circle", { cx: "12", cy: "12", r: "2.6" }));
      break;
    case "next":
      path("M5 5l9 7-9 7z");
      path("M18 5v14");
      break;
    case "stop":
      path("M6 6l12 12");
      path("M18 6L6 18");
      break;
  }
  return svg;
}
var QuizBar = class {
  constructor(cb) {
    this.cb = cb;
    this.root = document.createElement("div");
    this.root.className = "ntt-quiz-dock";
    this.root.setAttribute("role", "group");
    this.root.setAttribute("aria-label", "Quiz controls");
    this.progressEl = document.createElement("span");
    this.progressEl.className = "ntt-quiz-dock-progress";
    this.progressEl.textContent = "Q 1/1";
    this.root.appendChild(this.progressEl);
    const btn = (icon, label2, cls, fn) => {
      const b = document.createElement("button");
      b.className = `ntt-quiz-dock-btn ${cls}`;
      b.type = "button";
      b.appendChild(buildQuizIcon(icon));
      b.setAttribute("aria-label", label2);
      b.title = label2;
      b.addEventListener("click", (e) => {
        e.preventDefault();
        fn();
      });
      this.root.appendChild(b);
      return b;
    };
    this.runBtn = btn("pause", "Pause / resume", "is-run", () => this.cb.onTogglePause());
    btn("reveal", "Reveal the answer now", "is-reveal", () => this.cb.onRevealNow());
    btn("next", "Next question", "is-next", () => this.cb.onNext());
    btn("stop", "Stop quiz", "is-stop", () => this.cb.onStop());
    document.body.appendChild(this.root);
  }
  render(d) {
    var _a;
    this.progressEl.textContent = d.progress;
    this.runBtn.textContent = "";
    this.runBtn.appendChild(buildQuizIcon(d.running ? "pause" : "play"));
    this.runBtn.setAttribute("aria-label", d.running ? "Pause quiz" : "Resume quiz");
    this.runBtn.title = (_a = this.runBtn.getAttribute("aria-label")) != null ? _a : "";
    this.runBtn.setAttribute("aria-pressed", String(!d.running));
    this.root.classList.toggle("is-paused", !d.running);
    this.root.classList.toggle("is-reveal", d.revealing);
  }
  destroy() {
    this.root.remove();
  }
};
function paintQuizHud(input) {
  var _a, _b;
  (_a = input.board) == null ? void 0 : _a.render(
    input.els.map((el2, i) => {
      var _a2;
      return { el: el2, totalMs: (_a2 = input.totals[i]) != null ? _a2 : 0 };
    }),
    input.at,
    {
      remaining: input.remaining,
      ratio: input.ratio,
      phase: input.phase,
      running: input.running,
      index: input.at + 1,
      total: input.total
    }
  );
  (_b = input.bar) == null ? void 0 : _b.render({ progress: input.progress, running: input.running, revealing: input.phase === "reveal" });
}

// src/quiz-badge.ts
var RING_RADIUS = 8;
var RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
function clampRatio(ratio) {
  if (!Number.isFinite(ratio))
    return 0;
  return Math.min(1, Math.max(0, ratio));
}
function ringOffset(ratio) {
  return RING_CIRCUMFERENCE * (1 - clampRatio(ratio));
}
function formatRingTime(ms3) {
  const total = Math.max(0, Math.ceil((Number.isFinite(ms3) ? ms3 : 0) / 1e3));
  const h = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  const s = total % 60;
  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}
function strictTitleRowOf(el2) {
  var _a;
  return (_a = el2.querySelector(".callout-title")) != null ? _a : el2.querySelector("summary");
}
var SVG_NS3 = "http://www.w3.org/2000/svg";
var QuizRing = class {
  constructor(doc = document) {
    this.root = doc.createElement("span");
    this.root.className = "ntt-quiz-ring";
    this.root.setAttribute("role", "timer");
    this.root.setAttribute("aria-live", "polite");
    const size = (RING_RADIUS + 2) * 2;
    const svg = doc.createElementNS(SVG_NS3, "svg");
    svg.setAttribute("class", "ntt-quiz-ring-svg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("aria-hidden", "true");
    const circle = (cls) => {
      const c = doc.createElementNS(SVG_NS3, "circle");
      c.setAttribute("class", cls);
      c.setAttribute("cx", String(size / 2));
      c.setAttribute("cy", String(size / 2));
      c.setAttribute("r", String(RING_RADIUS));
      c.setAttribute("fill", "none");
      svg.appendChild(c);
      return c;
    };
    this.track = circle("ntt-quiz-ring-track");
    this.arc = circle("ntt-quiz-ring-arc");
    this.arc.setAttribute("stroke-dasharray", String(RING_CIRCUMFERENCE));
    this.arc.setAttribute("stroke-dashoffset", "0");
    this.label = doc.createElement("span");
    this.label.className = "ntt-quiz-ring-time";
    this.label.textContent = "0:00";
    this.root.appendChild(this.label);
    this.root.appendChild(svg);
  }
  /**
   * Move the badge onto `el`'s title row (no-op when it is already there).
   * Returns false when the toggle has no title row — the badge stays off the
   * note rather than floating over body text (v1.4.2).
   */
  mount(el2) {
    var _a;
    const row = (_a = strictTitleRowOf(el2)) != null ? _a : el2.tagName.toLowerCase() === "details" ? null : el2;
    if (!row) {
      this.root.remove();
      return false;
    }
    if (this.root.parentElement !== row)
      row.appendChild(this.root);
    return true;
  }
  render(d) {
    var _a;
    this.label.textContent = formatRingTime(d.remaining);
    this.arc.setAttribute("stroke-dashoffset", String(ringOffset(d.ratio)));
    this.root.classList.toggle("is-reveal", d.phase === "reveal");
    this.root.classList.toggle("is-paused", !d.running);
    const state = (_a = d.state) != null ? _a : "active";
    this.root.classList.toggle("is-pending", state === "pending");
    this.root.classList.toggle("is-active", state === "active");
    this.root.classList.toggle("is-done", state === "done");
    const what = state === "pending" ? "waiting" : d.phase === "reveal" ? "answer" : "question";
    this.root.setAttribute(
      "aria-label",
      `Question ${d.index} of ${d.total}, ${what}, ${formatRingTime(d.remaining)} left`
    );
    void this.track;
  }
  destroy() {
    this.root.remove();
  }
};
var QuizBoard = class {
  constructor(doc = document) {
    this.doc = doc;
    this.rings = /* @__PURE__ */ new Map();
  }
  /** Paint every badge from the current run state. */
  render(items, active, live) {
    const total = items.length;
    items.forEach((item, i) => {
      var _a;
      const el2 = item.el;
      if (!el2 || !el2.isConnected) {
        (_a = this.rings.get(i)) == null ? void 0 : _a.destroy();
        this.rings.delete(i);
        return;
      }
      let ring = this.rings.get(i);
      if (!ring) {
        ring = new QuizRing(this.doc);
        this.rings.set(i, ring);
      }
      if (!ring.mount(el2)) {
        ring.destroy();
        this.rings.delete(i);
        return;
      }
      if (i === active) {
        ring.render({ ...live, index: i + 1, total, state: "active" });
      } else {
        const done = i < active;
        ring.render({
          remaining: done ? 0 : item.totalMs,
          ratio: done ? 0 : 1,
          phase: "question",
          running: false,
          index: i + 1,
          total,
          state: done ? "done" : "pending"
        });
      }
    });
    for (const [i, ring] of [...this.rings]) {
      if (i >= items.length) {
        ring.destroy();
        this.rings.delete(i);
      }
    }
  }
  /** How many badges are on screen (tests / telemetry). */
  get size() {
    return this.rings.size;
  }
  destroy() {
    for (const ring of this.rings.values())
      ring.destroy();
    this.rings.clear();
  }
};

// src/quiz-visibility.ts
var QUIZ_HIDDEN_CLASS = "ntt-quiz-hidden";
var QUIZ_SHOWN_CLASS = "ntt-quiz-shown";
var QUIZ_ACTIVE_CLASS = "ntt-quiz-active";
var isDetails = (el2) => el2.tagName.toLowerCase() === "details";
function snapshotToggle(el2) {
  return { open: isDetails(el2) ? el2.open : false };
}
function snapshotToggles(els) {
  return els.map((el2) => el2 ? snapshotToggle(el2) : { open: false });
}
function setQuizVisible(el2, visible) {
  if (isDetails(el2)) {
    el2.open = visible;
    el2.classList.toggle(QUIZ_SHOWN_CLASS, visible);
    el2.classList.toggle(QUIZ_HIDDEN_CLASS, !visible);
    return;
  }
  const content = el2.querySelector(".callout-content");
  if (content) {
    const height = Math.max(content.scrollHeight, content.getBoundingClientRect().height);
    if (height > 0)
      content.style.setProperty("--ntt-reveal-height", `${height}px`);
  }
  el2.classList.toggle(QUIZ_SHOWN_CLASS, visible);
  el2.classList.toggle(QUIZ_HIDDEN_CLASS, !visible);
}
function applyQuizVisibilityClasses(els, index, revealed, closeOthers) {
  els.forEach((el2, i) => {
    if (!el2)
      return;
    if (i === index)
      setQuizVisible(el2, revealed);
    else if (closeOthers)
      setQuizVisible(el2, false);
  });
}
function clearQuizVisibility(els, snapshot = []) {
  els.forEach((el2, i) => {
    var _a, _b;
    if (!el2)
      return;
    el2.classList.remove(QUIZ_HIDDEN_CLASS, QUIZ_SHOWN_CLASS);
    (_a = el2.querySelector(".callout-content")) == null ? void 0 : _a.style.removeProperty("--ntt-reveal-height");
    if (isDetails(el2))
      el2.open = !!((_b = snapshot[i]) == null ? void 0 : _b.open);
  });
}

// src/quiz-heal.ts
function needsHeal(els) {
  return els.some((el2) => !el2 || !el2.isConnected);
}
function healQuizEls(current, titles, fresh, titleOf2) {
  const used = /* @__PURE__ */ new Set();
  const norm2 = (s) => s.replace(/\s+/g, " ").trim();
  for (const el2 of current)
    if (el2 && el2.isConnected)
      used.add(el2);
  const sameCount = fresh.length === current.length;
  return current.map((el2, i) => {
    var _a;
    if (el2 && el2.isConnected)
      return el2;
    const want = norm2((_a = titles[i]) != null ? _a : "");
    const hit = want ? fresh.find((f) => !used.has(f) && norm2(titleOf2(f)) === want) : void 0;
    const chosen = hit != null ? hit : sameCount && fresh[i] && !used.has(fresh[i]) ? fresh[i] : void 0;
    if (chosen)
      used.add(chosen);
    return chosen != null ? chosen : el2;
  });
}
function revealLanded(el2) {
  var _a;
  if (!el2.isConnected)
    return false;
  if (el2.tagName.toLowerCase() === "details")
    return el2.open;
  const content = el2.querySelector(".callout-content");
  if (!content)
    return false;
  const view = (_a = el2.ownerDocument) == null ? void 0 : _a.defaultView;
  if (view && typeof view.getComputedStyle === "function") {
    if (view.getComputedStyle(content).display === "none")
      return false;
  }
  return true;
}

// src/think-gate.ts
var THINK_RUN_CLASS = "ntt-think-run";
var FOCUS_RUN_CLASS = "ntt-focus-run";
var REDUCED_MOTION_CLASS = "ntt-reduced-motion";
var THINK_HIDDEN_CLASS = "ntt-think-hidden";
var THINK_SHOWN_CLASS = "ntt-think-shown";
var THINK_BADGE_CLASS = "ntt-think-badge";
var THINK_SECONDS_MIN = 0;
var THINK_SECONDS_MAX = 3600;
var DEFAULT_THINK = {
  scrollThinkEnabled: true,
  scrollThinkSeconds: 5,
  scrollThinkIcon: "\u{1F914}"
};
function isIconImage(icon) {
  const v = (icon != null ? icon : "").trim();
  if (!v)
    return false;
  if (/^data:image\//i.test(v))
    return true;
  if (!/^(https?:|app:|file:|\/|\.{0,2}\/)/i.test(v) && !v.includes("/"))
    return false;
  return /\.(png|gif|svg|webp|jpe?g)(\?.*)?$/i.test(v);
}
function clampThinkSeconds(seconds) {
  if (!Number.isFinite(seconds))
    return DEFAULT_THINK.scrollThinkSeconds;
  return Math.min(THINK_SECONDS_MAX, Math.max(THINK_SECONDS_MIN, Math.round(seconds)));
}
function unitMultiplier2(unit) {
  const u = (unit != null ? unit : "s").toLowerCase();
  return u === "h" ? 3600 : u === "m" ? 60 : 1;
}
function parseThinkSeconds(title, fallback) {
  const text = title != null ? title : "";
  const unit = "([smh])(?![a-z])";
  const patterns = [
    new RegExp(`\u{1F914}\\s*(\\d{1,5})\\s*(?:${unit})?`, "i"),
    new RegExp(`\u{1F4AD}\\s*(\\d{1,5})\\s*(?:${unit})?`, "i"),
    new RegExp(`\\?\\s*(\\d{1,5})\\s*${unit}`, "i"),
    new RegExp(`\\[\\s*think\\s*(\\d{1,5})\\s*${unit}?\\s*\\]`, "i"),
    new RegExp(`\\(\\s*think\\s*(\\d{1,5})\\s*${unit}?\\s*\\)`, "i")
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m)
      return clampThinkSeconds(Number(m[1]) * unitMultiplier2(m[2]));
  }
  return clampThinkSeconds(fallback);
}
function thinkMsFor(title, s) {
  if (!s.scrollThinkEnabled)
    return 0;
  return parseThinkSeconds(title, s.scrollThinkSeconds) * 1e3;
}
function thinkCountdownLabel(msLeft, icon = "\u{1F914}") {
  const face = isIconImage(icon) ? "" : (icon != null ? icon : "").trim() || "\u{1F914}";
  const lead = face ? `${face} ` : "";
  const secs = Math.max(0, Math.ceil(msLeft / 1e3));
  if (secs < 60)
    return `${lead}${secs}`;
  const m = Math.floor(secs / 60);
  const rest = secs % 60;
  return rest ? `${lead}${m}m ${rest}` : `${lead}${m}m`;
}
function titleRowOf(el2) {
  if (el2.tagName.toLowerCase() === "details") {
    return el2.querySelector("summary");
  }
  return el2.querySelector(".callout-title");
}
function titleTextOf(el2) {
  return toggleTitleOf(el2).trim();
}
function isInteractiveTarget(target) {
  const el2 = target;
  if (!el2 || typeof el2.closest !== "function")
    return false;
  return !!el2.closest(
    "a, button, input, select, textarea, [contenteditable='true'], .internal-link, .external-link, .tag, .footnote-link"
  );
}
function setThinkHidden(el2, hidden) {
  el2.classList.toggle(THINK_HIDDEN_CLASS, hidden);
  el2.classList.toggle(THINK_SHOWN_CLASS, !hidden);
}
function clearThinkMarks(el2) {
  el2.classList.remove(THINK_HIDDEN_CLASS, THINK_SHOWN_CLASS);
  el2.querySelectorAll(`.${THINK_BADGE_CLASS}`).forEach((b) => b.remove());
}
var ThinkGate = class {
  constructor() {
    this.el = null;
    this.until = 0;
    this.badge = null;
    this.onTap = null;
    this.lastLabel = "";
    this.icon = "\u{1F914}";
    this.text = null;
  }
  /** Is an answer currently held back? */
  get thinking() {
    return !!this.el && this.until > 0;
  }
  /** Deadline of the current think window (same clock as `now`). */
  get revealAt() {
    return this.until;
  }
  /**
   * Hold this toggle's answer back. Returns the think window in ms so the
   * caller can extend the stop's dwell by exactly that much.
   */
  begin(el2, s, now) {
    var _a, _b;
    this.release();
    if (!el2)
      return 0;
    const ms3 = thinkMsFor(titleTextOf(el2), s);
    if (ms3 <= 0) {
      setThinkHidden(el2, false);
      return 0;
    }
    setToggleOpen2(el2, false);
    this.el = el2;
    this.icon = ((_a = s.scrollThinkIcon) != null ? _a : "\u{1F914}").trim() || "\u{1F914}";
    this.until = now + ms3;
    setThinkHidden(el2, true);
    this.paint(ms3);
    const row = (_b = titleRowOf(el2)) != null ? _b : el2;
    this.onTap = (ev) => {
      if (isInteractiveTarget(ev.target))
        return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      this.revealNow();
    };
    row.addEventListener("click", this.onTap, { capture: true });
    return ms3;
  }
  /** Preserve the countdown across a held or explicit pause. */
  shift(ms3) {
    if (this.until > 0)
      this.until += Math.max(0, ms3);
  }
  /** Advance the gate. Returns true on the frame the answer is released. */
  tick(now) {
    if (!this.el || this.until <= 0)
      return false;
    const left = this.until - now;
    if (left > 0) {
      this.paint(left);
      return false;
    }
    this.revealNow();
    return true;
  }
  /** Reveal the answer right now (timer end, or a tap on the question). */
  revealNow() {
    const el2 = this.el;
    if (!el2)
      return;
    setThinkHidden(el2, false);
    this.detach();
    this.until = 0;
    this.el = null;
    setToggleOpen2(el2, true);
  }
  /** Stop gating without deciding anything: the answer becomes visible. */
  release() {
    if (this.el) {
      setThinkHidden(this.el, false);
      this.detach();
    }
    this.until = 0;
    this.el = null;
  }
  /** End of run: remove every marker from the toggle we touched. */
  clear() {
    const el2 = this.el;
    this.release();
    if (el2)
      clearThinkMarks(el2);
  }
  /** Phase label for the debug overlay / screen-maths readout. */
  phaseLabel(now) {
    if (!this.thinking)
      return "answer";
    return `think ${Math.max(0, Math.ceil((this.until - now) / 1e3))}s`;
  }
  paint(msLeft) {
    var _a, _b;
    const el2 = this.el;
    if (!el2)
      return;
    const label2 = thinkCountdownLabel(msLeft, this.icon);
    if (label2 === this.lastLabel && ((_a = this.badge) == null ? void 0 : _a.isConnected))
      return;
    this.lastLabel = label2;
    if (!this.badge || !this.badge.isConnected) {
      const row = (_b = titleRowOf(el2)) != null ? _b : el2;
      const badge = el2.ownerDocument.createElement("span");
      badge.className = THINK_BADGE_CLASS;
      if (isIconImage(this.icon)) {
        const img = el2.ownerDocument.createElement("img");
        img.className = `${THINK_BADGE_CLASS}-img`;
        img.src = this.icon;
        img.alt = "";
        badge.appendChild(img);
        const text = el2.ownerDocument.createElement("span");
        text.className = `${THINK_BADGE_CLASS}-text`;
        badge.appendChild(text);
        this.text = text;
      } else {
        this.text = null;
      }
      row.appendChild(badge);
      this.badge = badge;
    }
    if (this.text)
      this.text.textContent = label2;
    else
      this.badge.textContent = label2;
  }
  detach() {
    var _a;
    if (this.badge) {
      this.badge.remove();
      this.badge = null;
      this.text = null;
    }
    this.lastLabel = "";
    const el2 = this.el;
    if (el2 && this.onTap) {
      const row = (_a = titleRowOf(el2)) != null ? _a : el2;
      row.removeEventListener("click", this.onTap, { capture: true });
    }
    this.onTap = null;
  }
};

// src/question-selection.ts
var plain = (s) => s.replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, "$2").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]*>/g, "").replace(/[*_`~=]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
var cache;
function sourceQuestions(text) {
  if ((cache == null ? void 0 : cache.text) === text)
    return cache.entries;
  let count = 0, parent = 0, htmlDepth = 0;
  const lines = text.split("\n");
  const entries = sourceToggleHeaders(text).map((h) => {
    var _a, _b, _c;
    const depth = ((_b = (_a = h.text.match(/^\s*((?:>\s*)*)/)) == null ? void 0 : _a[1].match(/>/g)) != null ? _b : []).length;
    if (h.details)
      htmlDepth = lines.slice(0, h.line).join("\n").split(/<details\b/i).length - lines.slice(0, h.line).join("\n").split(/<\/details>/i).length;
    const root = h.details ? htmlDepth === 0 : depth === 1;
    if (root) {
      count++;
      parent = (_c = titleNumber(plain(h.title))) != null ? _c : count;
    }
    return { ordinal: h.ordinal, question: parent, line: h.line, kind: h.kind.toLowerCase(), title: plain(h.title), root };
  });
  cache = { text, entries };
  return entries;
}
function sourceQuestionFor(el2, text) {
  var _a;
  const entries = sourceQuestions(text), title = plain(toggleTitleOf(el2)), kind = toggleTypeOf(el2).toLowerCase();
  const matches = entries.filter((q) => q.kind === kind && q.title === title);
  const line = (_a = el2.closest("[data-line]")) == null ? void 0 : _a.dataset.line;
  if (line !== void 0) {
    const exact = matches.find((q) => q.line === Number(line));
    if (exact)
      return exact;
  }
  if (matches.length === 1)
    return matches[0];
  const n = titleNumber(title);
  const sameKind = entries.filter((q) => q.root && q.question === n && q.kind === kind);
  if (sameKind.length === 1)
    return sameKind[0];
  const visibleNumber = entries.filter((q) => q.root && q.question === n);
  return visibleNumber.length === 1 ? visibleNumber[0] : void 0;
}
function parseQuestionSelection(input) {
  var _a;
  const values = [];
  for (const part of input.replace(/[–—]/g, "-").split(",")) {
    const m = part.trim().match(/^(?:Q\s*)?(\d+)(?:\s*-\s*(?:Q\s*)?(\d+))?$/i);
    if (!m)
      return null;
    const a = Number(m[1]), b = Number((_a = m[2]) != null ? _a : m[1]);
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < a || b - a + values.length > 1e4)
      return null;
    for (let n = a; n <= b; n++)
      if (!values.includes(n))
        values.push(n);
  }
  return values.length ? values : null;
}
function questionRoute(text, numbers) {
  const entries = sourceQuestions(text);
  return numbers.flatMap((n) => {
    const matches = entries.filter((q) => q.root && q.question === n);
    return matches.length === 1 ? [matches[0].ordinal] : [];
  });
}
function matchesQuestionParity(n, mode) {
  return mode === "odd" ? n % 2 === 1 : mode === "even" ? n % 2 === 0 : true;
}
function seekExactQuestion(container, seen, question) {
  if (seen.some((q) => q.question === question))
    return false;
  const numbers = seen.flatMap((q) => q.question ? [q.question] : []);
  const direction = numbers.length && Math.min(...numbers) > question ? -1 : 1;
  const max = Math.max(0, container.scrollHeight - container.clientHeight);
  const next = Math.max(0, Math.min(max, container.scrollTop + direction * container.clientHeight * 0.7));
  if (Math.abs(next - container.scrollTop) < 1)
    return false;
  container.scrollTop = next;
  return true;
}

// src/run-session.ts
function clampStartNumber(n) {
  return Number.isFinite(n) ? Math.max(1, Math.floor(n)) : 1;
}
function sessionStops(stops, s) {
  var _a, _b;
  if ((_a = s.scrollStartSequence) == null ? void 0 : _a.length)
    return stops.filter((t) => {
      var _a2, _b2, _c;
      return ((_b2 = s.scrollStartSequence) == null ? void 0 : _b2.includes((_a2 = t.question) != null ? _a2 : t.ordinal)) && matchesQuestionParity((_c = t.question) != null ? _c : t.ordinal, s.scrollMode);
    });
  if (s.scrollMode === "route" || s.scrollMode === "shuffle")
    return stops;
  const start = clampStartNumber((_b = s.scrollStartNumber) != null ? _b : 1);
  const num = (t) => {
    var _a2;
    return (_a2 = t.question) != null ? _a2 : t.ordinal;
  };
  return stops.filter((t) => matchesQuestionParity(num(t), s.scrollMode) && (s.scrollReverse && start > 1 ? num(t) <= start : num(t) >= start));
}
function screensFromStart(tops, keptTops, s, screenPx) {
  var _a;
  if (s.scrollMode === "route" || s.scrollMode === "shuffle" || clampStartNumber((_a = s.scrollStartNumber) != null ? _a : 1) <= 1 || !keptTops.length)
    return tops;
  if (s.scrollReverse) {
    const last = Math.max(...keptTops);
    return tops.filter((t) => t <= last);
  }
  const first = Math.min(...keptTops);
  return [.../* @__PURE__ */ new Set([first, ...tops.filter((t) => t > first)])].sort((a, b) => a - b).filter((t) => t + screenPx > first || t === first);
}
function seekStartQuestion(container, seen, s, tries) {
  var _a, _b, _c;
  const start = clampStartNumber((_a = s.scrollStartNumber) != null ? _a : 1);
  if (start <= 1 || s.scrollReverse || s.scrollMode === "route" || s.scrollMode === "shuffle" || !seen.length || tries >= 40)
    return false;
  const last = seen.reduce((a, b) => {
    var _a2, _b2, _c2, _d;
    return ((_b2 = (_a2 = b.question) != null ? _a2 : b.ordinal) != null ? _b2 : 0) > ((_d = (_c2 = a.question) != null ? _c2 : a.ordinal) != null ? _d : 0) ? b : a;
  });
  if (((_c = (_b = last.question) != null ? _b : last.ordinal) != null ? _c : 0) >= start)
    return false;
  const max = container.scrollHeight - container.clientHeight;
  if (container.scrollTop >= max - 1)
    return false;
  container.scrollTop = Math.min(max, Math.max(container.scrollTop + container.clientHeight, last.top));
  return true;
}
function resetRunGate(host) {
  var _a;
  host.thinkGate.clear();
  if (host.scrollOpenEl) {
    clearThinkMarks(host.scrollOpenEl);
    if (((_a = host.answerWant) == null ? void 0 : _a.want) !== "open")
      setToggleOpen2(host.scrollOpenEl, false);
  }
  host.scrollOpenEl = null;
  host.scrollThinkMs = 0;
  host.scrollActiveIdentity = null;
}
function finishRouteDwell(host, now) {
  var _a, _b;
  const cfg = (_b = (_a = host.modeConfig) == null ? void 0 : _a.call(host)) != null ? _b : { mode: host.settings.scrollMode, route: host.settings.scrollRoute, loopRoute: host.settings.scrollLoopRoute };
  if (cfg.mode !== "route" && cfg.mode !== "shuffle" || cfg.loopRoute || host.scrollRouteIdx < cfg.route.length || now < host.scrollDwellUntil)
    return false;
  host.stopAutoScroll(false);
  return true;
}
function nextRouteIndex(route, at, pages, loop) {
  for (let offset = 0; offset < route.length; offset++) {
    const i = at + offset;
    if (!loop && i >= route.length)
      break;
    const index = i % route.length;
    if (pages.includes(route[index]))
      return index;
  }
  return null;
}

// src/think-reveal.ts
function openAtArrival(mayOpen, thinkMs) {
  return mayOpen && !(thinkMs > 0);
}
function wordCount(text) {
  const t = (text != null ? text : "").trim();
  return t ? t.split(/\s+/).length : 0;
}
function answerReadMs(text, wps, baseHoldMs, maxSec) {
  if (!(wps > 0))
    return 0;
  const need = wordCount(text) / wps * 1e3;
  const cap = Math.max(0, maxSec) * 1e3;
  return Math.round(Math.max(0, Math.min(cap, need) - Math.max(0, baseHoldMs)));
}
function answerTextOf(el2) {
  var _a, _b;
  if (!el2)
    return "";
  const body = (_a = el2.querySelector(":scope > .callout-content")) != null ? _a : el2.querySelector(":scope > :not(summary)");
  return (_b = body == null ? void 0 : body.textContent) != null ? _b : "";
}

// src/smooth-scroll.ts
var SMOOTHNESS_LEVELS = ["standard", "smooth", "ultra"];
var RAMP_MS = { standard: 0, smooth: 350, ultra: 650 };
function normaliseSmoothness(v) {
  return SMOOTHNESS_LEVELS.includes(v) ? v : "smooth";
}
function effectiveSmoothness(level, avgFrameMs) {
  return avgFrameMs > 34 ? "standard" : level;
}
function rampFactor(ms3, level) {
  const ramp = RAMP_MS[level];
  if (!ramp || !(ms3 >= 0) || ms3 >= ramp)
    return 1;
  const t = ms3 / ramp;
  return 0.15 + 0.85 * (1 - Math.pow(1 - t, 3));
}
function scrollWriteValue(pos, level) {
  return level === "standard" ? Math.floor(pos) : Math.round(pos * 100) / 100;
}
function nextFrameAvg(avg, deltaMs) {
  if (!(deltaMs > 0) || deltaMs > 250)
    return avg || 16.7;
  return avg ? avg * 0.9 + deltaMs * 0.1 : deltaMs;
}

// src/drawer-guard.ts
var DrawerGuard = class {
  constructor(cb) {
    this.cb = cb;
    this.obs = null;
    this.pending = false;
    this.closes = 0;
  }
  get active() {
    return this.obs !== null;
  }
  start(doc = document) {
    if (this.obs || typeof MutationObserver === "undefined")
      return;
    const body = doc.body;
    this.check(body);
    this.obs = new MutationObserver(() => this.schedule(body));
    this.obs.observe(body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style"] });
  }
  stop() {
    var _a;
    (_a = this.obs) == null ? void 0 : _a.disconnect();
    this.obs = null;
    this.pending = false;
  }
  schedule(body) {
    if (this.pending)
      return;
    this.pending = true;
    queueMicrotask(() => {
      this.pending = false;
      if (this.obs)
        this.check(body);
    });
  }
  check(body) {
    try {
      if (this.cb.close())
        this.closes++;
    } catch (e) {
    }
  }
};

// src/think-scope.ts
var EMPTY_THINK_SCOPE = { seconds: null, enabled: null, icon: null };
function frontmatterBlock(source) {
  const text = source != null ? source : "";
  if (!/^\uFEFF?---\r?\n/.test(text))
    return "";
  const rest = text.replace(/^\uFEFF/, "").slice(4);
  const end = rest.search(/\r?\n---\s*(\r?\n|$)/);
  if (end < 0)
    return "";
  return rest.slice(0, end);
}
function unitSeconds(value, unit) {
  const u = (unit != null ? unit : "s").toLowerCase();
  return u === "h" ? value * 3600 : u === "m" ? value * 60 : value;
}
function parseThinkValue(raw) {
  const v = (raw != null ? raw : "").trim().replace(/^["']|["']$/g, "").toLowerCase();
  if (!v)
    return null;
  if (v === "off" || v === "false" || v === "no" || v === "none")
    return 0;
  if (v === "on" || v === "true" || v === "yes")
    return null;
  const m = v.match(/^(\d{1,5})\s*([smh])?$/);
  if (!m)
    return null;
  const secs = unitSeconds(Number(m[1]), m[2]);
  return Math.min(THINK_SECONDS_MAX, Math.max(0, Math.round(secs)));
}
function fieldOf(block, keys) {
  var _a, _b;
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!m)
      continue;
    const key = ((_a = m[1]) != null ? _a : "").toLowerCase();
    if (keys.includes(key))
      return ((_b = m[2]) != null ? _b : "").trim();
  }
  return null;
}
function noteThinkScope(source) {
  const block = frontmatterBlock(source);
  if (!block)
    return EMPTY_THINK_SCOPE;
  const rawThink = fieldOf(block, ["think", "think-time", "think_time", "thinktime"]);
  const rawIcon = fieldOf(block, ["think-icon", "think_icon", "thinkicon"]);
  const seconds = parseThinkValue(rawThink);
  const icon = (rawIcon != null ? rawIcon : "").replace(/^["']|["']$/g, "").trim() || null;
  let enabled = null;
  if (rawThink !== null) {
    const flag = rawThink.trim().toLowerCase();
    if (flag === "off" || flag === "false" || flag === "no" || flag === "none")
      enabled = false;
    else if (seconds === 0)
      enabled = false;
    else if (seconds !== null || flag === "on" || flag === "true" || flag === "yes")
      enabled = true;
  }
  return { seconds, enabled, icon };
}
function effectiveThinkSettings(settings, scope) {
  var _a;
  const enabled = scope.enabled === null ? settings.scrollThinkEnabled : scope.enabled;
  const seconds = scope.seconds === null ? settings.scrollThinkSeconds : clampThinkSeconds(scope.seconds);
  return {
    scrollThinkEnabled: enabled && seconds > 0,
    scrollThinkSeconds: seconds,
    scrollThinkIcon: (_a = scope.icon) != null ? _a : settings.scrollThinkIcon
  };
}

// src/think-timeline.ts
var LABEL = {
  open: "toggle open",
  countdown: "countdown start",
  tick: "tick",
  reveal: "answer release",
  close: "toggle close"
};
var ms = (n) => `${Math.round(n)}ms`;
function thinkTimingLines(events, limit = 6) {
  if (events.length === 0)
    return ["timing \u2014"];
  const base = events[0].at;
  const shown = events.slice(-limit);
  const out = [];
  let prev = null;
  for (const ev of shown) {
    const delta = prev ? ev.at - prev.at : 0;
    out.push(
      `#${ev.ordinal} ${LABEL[ev.phase]} t+${ms(ev.at - base)}${prev ? ` (+${ms(delta)})` : ""}${ev.note ? ` \xB7 ${ev.note}` : ""}`
    );
    prev = ev;
  }
  return out;
}
var ThinkTimeline = class {
  constructor(cap = 60) {
    this.events = [];
    /** Off by default; the settings switch turns it on. */
    this.enabled = false;
    this.cap = Math.max(4, cap);
  }
  reset() {
    this.events = [];
  }
  mark(phase, ordinal, at, note) {
    if (!this.enabled)
      return;
    if (phase === "tick") {
      const last = [...this.events].reverse().find((e) => e.phase === "tick" && e.ordinal === ordinal);
      if (last && at - last.at < 1e3)
        return;
    }
    this.events.push({ phase, ordinal, at, note });
    if (this.events.length > this.cap)
      this.events = this.events.slice(-this.cap);
  }
  all() {
    return [...this.events];
  }
  lines(limit = 6) {
    return thinkTimingLines(this.events, limit);
  }
};

// src/answer-render-watch.ts
function watchAnswerRenders(target, deps) {
  let queued = false;
  const run = () => {
    queued = false;
    if (deps.active())
      deps.apply();
  };
  const observer = new MutationObserver((records) => {
    if (queued || deps.busy() || !deps.active())
      return;
    for (const record of records) {
      if (record.addedNodes.length === 0)
        continue;
      queued = true;
      deps.schedule(run);
      return;
    }
  });
  observer.observe(target, { childList: true, subtree: true });
  return () => observer.disconnect();
}
function isManualToggleClick(target) {
  var _a;
  const el2 = target;
  return !!((_a = el2 == null ? void 0 : el2.closest) == null ? void 0 : _a.call(el2, ".callout-title, summary"));
}

// src/filter-guard.ts
var connected = (el2, probe) => probe ? probe(el2) : el2.isConnected !== false;
function colorAllowed(color, filter) {
  return filter.length === 0 || filter.includes(color);
}
function resolveParkTarget(lookup) {
  var _a;
  const { identity, ordinal, byIdentity, byOrdinal, filter, colorOf: colorOf2, isConnected } = lookup;
  const byId = identity ? byIdentity.get(identity) : void 0;
  const el2 = (_a = byId != null ? byId : byOrdinal.get(ordinal)) != null ? _a : null;
  const reason2 = byId ? "identity" : el2 ? "ordinal" : "missing";
  if (!el2)
    return { el: null, reason: "missing", color: null };
  if (!connected(el2, isConnected))
    return { el: null, reason: "detached", color: null };
  const color = colorOf2(el2);
  if (!colorAllowed(color, filter))
    return { el: null, reason: "filtered-out", color };
  return { el: el2, reason: reason2, color };
}
function strayOpenToggles(scan, filter, keep) {
  if (filter.length === 0)
    return [];
  return scan.filter((s) => s.open && s.el !== keep && !colorAllowed(s.color, filter)).map((s) => s.el);
}
function parkSkipLabel(res, ordinal) {
  var _a;
  if (res.el)
    return "";
  if (res.reason === "filtered-out") {
    return `filter guard: skipped toggle ${ordinal} (${(_a = res.color) != null ? _a : "?"} not in filter)`;
  }
  if (res.reason === "detached")
    return `filter guard: toggle ${ordinal} was re-rendered`;
  return `filter guard: toggle ${ordinal} not in the filtered plan`;
}

// src/run-step.ts
function isRefusedPark(reason2) {
  return reason2 === "missing" || reason2 === "detached" || reason2 === "filtered-out";
}
function nextActiveIdentity(identity, parked) {
  if (!parked)
    return null;
  return identity && identity.length > 0 ? identity : null;
}
function dwellPlan(now, holdMs, thinkMs, parked) {
  if (!parked)
    return { dwellUntil: 0, thinkMs: 0 };
  const hold = Math.max(0, Number.isFinite(holdMs) ? holdMs : 0);
  const think = Math.max(0, Number.isFinite(thinkMs) ? thinkMs : 0);
  return { dwellUntil: now + hold + think, thinkMs: think };
}

// src/settings-migrate.ts
var SETTINGS_VERSION = 4;
var isRecord = (v) => !!v && typeof v === "object" && !Array.isArray(v);
function sanitizeMemory(v) {
  if (!isRecord(v))
    return {};
  const out = {};
  for (const [path, cards] of Object.entries(v)) {
    if (!path || !Array.isArray(cards))
      continue;
    const kept = cards.filter(isRecord);
    if (kept.length)
      out[path] = kept;
  }
  return out;
}
function sanitizePerNote(v) {
  if (!isRecord(v))
    return {};
  const out = {};
  for (const [path, entry] of Object.entries(v)) {
    if (!path || !isRecord(entry))
      continue;
    const speed = Number(entry["speed"]);
    const hold = Number(entry["hold"]);
    if (!Number.isFinite(speed) || !Number.isFinite(hold))
      continue;
    out[path] = { speed, reverse: !!entry["reverse"], hold };
  }
  return out;
}
function migrateSettings(raw) {
  const from = Number(raw.settingsVersion) || 1;
  const settings = raw;
  let changed = false;
  if (from < 2) {
    settings.scrollMemory = sanitizeMemory(settings.scrollMemory);
    settings.scrollPerNote = sanitizePerNote(settings.scrollPerNote);
    if (!isRecord(settings.srs))
      settings.srs = {};
    changed = true;
  }
  if (from < 3 && "nestedEnter" in settings) {
    delete settings.nestedEnter;
    changed = true;
  }
  if (from < 4 && settings.color !== "default") {
    settings.color = "default";
    changed = true;
  }
  if (settings.settingsVersion !== SETTINGS_VERSION) {
    settings.settingsVersion = SETTINGS_VERSION;
    changed = true;
  }
  return { settings, from, changed };
}
function preserveSettingsData(settings) {
  const preserved = {};
  for (const key of ["scrollMemory", "srs", "researchRuns"]) {
    const value = settings[key];
    if (value !== void 0)
      preserved[key] = value;
  }
  return preserved;
}

// src/deeplink.ts
var COLORS = KIND_ORDER;
var KIND_ALIASES = {
  quest: "question",
  q: "question",
  hint: "tip",
  summary: "abstract",
  warn: "warning",
  caution: "warning",
  done: "success",
  check: "success",
  tldr: "abstract",
  faq: "question",
  help: "question",
  attention: "warning",
  fail: "failure",
  missing: "failure",
  error: "danger",
  cite: "quote"
};
function parseFilterParam(raw) {
  if (raw == null)
    return void 0;
  const text = raw.trim().toLowerCase();
  if (!text || text === "all" || text === "default" || text === "any")
    return [];
  if (text === "graded")
    return normalizeFilter(["red", "yellow", "green"]);
  if (text === "notes" || text === "ungraded" || text === "plain" || text === "other")
    return normalizeFilter(["other"]);
  if (text === "callouts" || text === "types")
    return normalizeFilter(UNGRADED_COLORS);
  if (text === "everything" || text === "graded+notes")
    return normalizeFilter(["red", "yellow", "green", "other"]);
  const picked = text.split(/[,+ ]+/).map((p) => p.trim()).map((p) => {
    var _a;
    return (_a = KIND_ALIASES[p]) != null ? _a : p;
  }).filter((p) => COLORS.includes(p));
  return picked.length ? normalizeFilter(picked) : void 0;
}
function parseDeepLink(params) {
  var _a, _b;
  const action = ((_a = params["action"]) != null ? _a : "").trim().toLowerCase();
  if (action !== "quiz" && action !== "autoscroll" && action !== "stop")
    return null;
  const link = { action };
  const file = (_b = params["file"]) == null ? void 0 : _b.trim();
  if (file)
    link.file = file;
  const filter = parseFilterParam(params["filter"]);
  if (filter)
    link.filter = filter;
  const seconds = Number(params["seconds"]);
  if (Number.isFinite(seconds) && seconds > 0)
    link.seconds = clampQuizSeconds(seconds);
  const speed = Number(params["speed"]);
  if (Number.isFinite(speed) && speed > 0)
    link.speed = Math.min(600, Math.round(speed));
  return link;
}

// src/quiz-perf.ts
var round1 = (n) => Math.round(n * 10) / 10;
function p95of(sorted) {
  var _a;
  if (!sorted.length)
    return 0;
  return (_a = sorted[Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * 0.95)))]) != null ? _a : 0;
}
var TimerAccuracy = class {
  constructor(capacity = 300) {
    this.capacity = capacity;
    this.items = [];
    this.open = null;
    /** ms of deliberate pause inside the open phase (never counted as drift). */
    this.paused = 0;
  }
  start(index, title, phase, scheduledMs, now) {
    this.open = { index, title, phase, scheduledMs, startedAt: now };
    this.paused = 0;
  }
  addPause(ms3) {
    if (Number.isFinite(ms3) && ms3 > 0)
      this.paused += ms3;
  }
  finish(now) {
    const o = this.open;
    if (!o)
      return null;
    this.open = null;
    const actualMs = Math.max(0, now - o.startedAt - this.paused);
    this.paused = 0;
    const item = {
      index: o.index,
      title: o.title,
      phase: o.phase,
      scheduledMs: Math.max(0, Math.round(o.scheduledMs)),
      actualMs: Math.round(actualMs),
      driftMs: Math.round(actualMs - o.scheduledMs)
    };
    this.items.push(item);
    if (this.items.length > this.capacity)
      this.items.shift();
    return item;
  }
  timings() {
    return [...this.items];
  }
  reset() {
    this.items = [];
    this.open = null;
    this.paused = 0;
  }
  report() {
    const items = this.items;
    if (!items.length) {
      return {
        questions: 0,
        meanDriftMs: 0,
        p95DriftMs: 0,
        totalDriftMs: 0,
        scheduledMs: 0,
        actualMs: 0,
        accuracy: 1,
        worst: null
      };
    }
    const abs = items.map((i) => Math.abs(i.driftMs)).sort((a, b) => a - b);
    const scheduled = items.reduce((a, i) => a + i.scheduledMs, 0);
    const actual = items.reduce((a, i) => a + i.actualMs, 0);
    const worst = items.reduce((a, b) => Math.abs(b.driftMs) > Math.abs(a.driftMs) ? b : a);
    return {
      questions: items.length,
      meanDriftMs: round1(abs.reduce((a, b) => a + b, 0) / abs.length),
      p95DriftMs: round1(p95of(abs)),
      totalDriftMs: Math.round(actual - scheduled),
      scheduledMs: scheduled,
      actualMs: actual,
      accuracy: scheduled > 0 ? Math.max(0, Math.min(1, 1 - Math.abs(actual - scheduled) / scheduled)) : 1,
      worst
    };
  }
};
var FreezeDetector = class {
  constructor(expectedGap = 250, factor = 3, capacity = 40) {
    this.expectedGap = expectedGap;
    this.factor = factor;
    this.capacity = capacity;
    this.events = [];
    this.skip = false;
  }
  ignoreNext() {
    this.skip = true;
  }
  tick(gapMs, phase = "question", at = 0) {
    if (this.skip) {
      this.skip = false;
      return null;
    }
    if (!Number.isFinite(gapMs) || gapMs <= this.expectedGap * this.factor)
      return null;
    const ev = { ms: Math.round(gapMs), phase, at };
    this.events.push(ev);
    if (this.events.length > this.capacity)
      this.events.shift();
    return ev;
  }
  reset() {
    this.events = [];
    this.skip = false;
  }
  report() {
    return {
      count: this.events.length,
      longestMs: this.events.reduce((a, e) => Math.max(a, e.ms), 0),
      totalMs: this.events.reduce((a, e) => a + e.ms, 0),
      events: [...this.events]
    };
  }
};
var signed = (n) => n > 0 ? `+${n}` : `${n}`;
var ms2 = (n) => `${Math.round(n)}ms`;
var sec = (v) => `${Math.round(v / 100) / 10}s`;
function perfVerdict(r) {
  const acc = Math.round(r.timer.accuracy * 100);
  if (r.freezes.count === 0 && acc >= 98 && r.quizRender.score >= 0.8 && !r.skippedStops) {
    return `Smooth run \u2014 timer ${acc}% accurate, no freezes.`;
  }
  const parts = [];
  if (acc < 98)
    parts.push(`timer ${acc}% accurate (${signed(r.timer.totalDriftMs)}ms over the run)`);
  if (r.freezes.count)
    parts.push(`${r.freezes.count} freeze${r.freezes.count === 1 ? "" : "s"}, longest ${r.freezes.longestMs}ms`);
  if (r.quizRender.score < 0.8)
    parts.push(`ring painting unevenly (${Math.round(r.quizRender.score * 100)}% stable)`);
  if (r.skippedStops)
    parts.push(`${r.skippedStops} stop${r.skippedStops === 1 ? "" : "s"} recovered after a jump`);
  const hint = r.freezes.count || r.quizRender.score < 0.8 ? " Try a shorter note, or turn the debug overlay off." : "";
  return `${parts.join("; ")}.${hint}`;
}
function formatQuizReport(r) {
  const t = r.timer;
  const q = r.quizRender;
  const lat = (name, l) => `| ${name} | ${l.count} | ${ms2(l.mean)} | ${ms2(l.p95)} | ${ms2(l.max)} |`;
  const out = [`**${perfVerdict(r)}**`, "", "### Timer accuracy"];
  if (!t.questions)
    out.push("No question finished yet \u2014 run a quiz to collect timings.");
  else {
    out.push(
      `- Questions measured: **${t.questions}**`,
      `- Accuracy: **${Math.round(t.accuracy * 100)}%** (scheduled ${sec(t.scheduledMs)}, actual ${sec(t.actualMs)})`,
      `- Drift: mean ${ms2(t.meanDriftMs)} \xB7 p95 ${ms2(t.p95DriftMs)} \xB7 total ${signed(t.totalDriftMs)}ms`
    );
    if (t.worst)
      out.push(
        `- Worst: Q${t.worst.index} "${t.worst.title}" (${t.worst.phase}) \u2014 ${signed(t.worst.driftMs)}ms vs ${sec(
          t.worst.scheduledMs
        )}`
      );
  }
  out.push("", "### Freezes");
  if (!r.freezes.count)
    out.push("None detected \u2014 every tick arrived within 750ms.");
  else {
    out.push(`- Count: **${r.freezes.count}** \xB7 longest ${ms2(r.freezes.longestMs)} \xB7 total ${ms2(r.freezes.totalMs)}`);
    for (const e of r.freezes.events.slice(-5))
      out.push(`  - ${ms2(e.ms)} during *${e.phase}*`);
  }
  out.push(
    "",
    "### Render + filter timings",
    "| Stage | Runs | Avg | p95 | Max |",
    "| --- | --- | --- | --- | --- |",
    lat("Colour filter", r.filter),
    lat("Badge render", r.badgeRender),
    lat("Scroll re-measure", r.remeasure),
    lat("Quiz self-heal", r.quizHeal),
    "",
    "### Timer paint cadence",
    `- ${q.paints} paints \xB7 avg ${ms2(q.meanGap)} \xB7 p95 ${ms2(q.p95Gap)} (target 250ms)`,
    `- Jitter ${ms2(q.jitter)} \xB7 dropped ${q.dropped} \xB7 stability **${Math.round(q.score * 100)}%**`,
    "",
    "### Autoscroll",
    `- Skipped stops: **${r.skippedStops}** (crossed but recovered \u2014 0 means nothing was missed)`
  );
  return out.join("\n");
}

// src/telemetry.ts
var Samples = class {
  constructor(capacity = 120) {
    this.capacity = capacity;
    this.buf = [];
    this.next = 0;
    this.seen = 0;
  }
  add(value) {
    if (!Number.isFinite(value))
      return;
    this.seen++;
    if (this.buf.length < this.capacity)
      this.buf.push(value);
    else {
      this.buf[this.next] = value;
      this.next = (this.next + 1) % this.capacity;
    }
  }
  get count() {
    return this.seen;
  }
  values() {
    return [...this.buf];
  }
  reset() {
    this.buf = [];
    this.next = 0;
    this.seen = 0;
  }
  percentile(p) {
    var _a;
    if (!this.buf.length)
      return 0;
    const sorted = [...this.buf].sort((a, b) => a - b);
    const idx = Math.min(
      sorted.length - 1,
      Math.max(0, Math.round((sorted.length - 1) * Math.min(100, Math.max(0, p)) / 100))
    );
    return (_a = sorted[idx]) != null ? _a : 0;
  }
  get mean() {
    if (!this.buf.length)
      return 0;
    return this.buf.reduce((a, b) => a + b, 0) / this.buf.length;
  }
  get max() {
    return this.buf.length ? Math.max(...this.buf) : 0;
  }
};
var RenderStability = class {
  /** @param expectedGap the cadence the caller aims for (quiz loop = 250 ms). */
  constructor(expectedGap = 250) {
    this.expectedGap = expectedGap;
    this.gaps = new Samples(120);
    this.last = null;
    this.paints = 0;
    this.dropped = 0;
  }
  mark(now) {
    if (!Number.isFinite(now))
      return;
    this.paints++;
    if (this.last !== null) {
      const gap = now - this.last;
      if (gap >= 0) {
        this.gaps.add(gap);
        if (gap > this.expectedGap * 2)
          this.dropped++;
      }
    }
    this.last = now;
  }
  reset() {
    this.gaps.reset();
    this.last = null;
    this.paints = 0;
    this.dropped = 0;
  }
  report() {
    const values = this.gaps.values();
    const jitter = values.length ? values.reduce((a, g) => a + Math.abs(g - this.expectedGap), 0) / values.length : 0;
    const score = values.length ? Math.max(0, Math.min(1, 1 - jitter / this.expectedGap)) : 1;
    return {
      paints: this.paints,
      meanGap: round(this.gaps.mean),
      p95Gap: round(this.gaps.percentile(95)),
      jitter: round(jitter),
      dropped: this.dropped,
      score: Math.round(score * 100) / 100
    };
  }
};
var Latency = class {
  constructor() {
    this.s = new Samples(60);
  }
  add(ms3) {
    this.s.add(ms3);
  }
  /** Time `fn`, record it, return its value. */
  measure(now, fn) {
    const t0 = now();
    try {
      return fn();
    } finally {
      this.add(now() - t0);
    }
  }
  reset() {
    this.s.reset();
  }
  report() {
    return {
      count: this.s.count,
      mean: round(this.s.mean),
      p95: round(this.s.percentile(95)),
      max: round(this.s.max)
    };
  }
};
var Telemetry = class {
  constructor() {
    this.quizRender = new RenderStability(250);
    this.remeasure = new Latency();
    this.quizHeal = new Latency();
    /** v1.4.7 — colour-filter evaluation while collecting stops. */
    this.filter = new Latency();
    /** v1.4.7 — per-question badge painting. */
    this.badgeRender = new Latency();
    this.timer = new TimerAccuracy();
    this.freezes = new FreezeDetector(250);
    /** v1.4.7 — stops crossed without parking (recovered on a later frame). */
    this.skippedStops = 0;
  }
  noteSkipped(n = 1) {
    if (n > 0)
      this.skippedStops += n;
  }
  reset() {
    this.quizRender.reset();
    this.remeasure.reset();
    this.quizHeal.reset();
    this.filter.reset();
    this.badgeRender.reset();
    this.timer.reset();
    this.freezes.reset();
    this.skippedStops = 0;
  }
  report() {
    return {
      quizRender: this.quizRender.report(),
      remeasure: this.remeasure.report(),
      quizHeal: this.quizHeal.report(),
      filter: this.filter.report(),
      badgeRender: this.badgeRender.report(),
      timer: this.timer.report(),
      freezes: this.freezes.report(),
      skippedStops: this.skippedStops
    };
  }
};
function round(n) {
  return Math.round(n * 10) / 10;
}

// src/scroll-anchor.ts
function anchorScrollTop(container, top, height, anchor) {
  return anchorOffset(
    top,
    height,
    container.clientHeight,
    anchor,
    Math.max(0, container.scrollHeight - container.clientHeight)
  );
}
function pickStops(targets, prevPos, pos, dir, visited, doneIdentities = /* @__PURE__ */ new Set(), activeIdentity = null) {
  const unvisited = (t) => !visited.has(t.key);
  const identityOf = (t) => {
    var _a;
    return (_a = t.identity) != null ? _a : t.page;
  };
  const reopens = (t) => doneIdentities.has(identityOf(t)) && (t.index === 0 || activeIdentity != null && identityOf(t) !== activeIdentity);
  const crossed = crossedTargets(targets, prevPos, pos, dir).filter((t) => unvisited(t) && !reopens(t));
  const missed = targets.filter(
    (t) => unvisited(t) && t.page >= 0 && !doneIdentities.has(identityOf(t)) && !crossed.some((c) => c.key === t.key) && (dir < 0 ? t.top > pos + 1 : t.top < pos - 1)
  );
  const queue = [...missed, ...crossed].sort((a, b) => dir < 0 ? b.top - a.top : a.top - b.top);
  return { stop: queue[0], missed, queue };
}
function targetsKey(container, cfg, anchor, boxes) {
  return `${container.clientHeight}|${cfg.a4}|${cfg.parity}|${cfg.pages.join(",")}|${anchor}|${layoutSignature(boxes)}`;
}
function anchoredTargets(boxes, cfg, container, anchor) {
  const heights = new Map(boxes.map((b) => [b.page, b.height]));
  return dwellTargets(boxes, cfg, container.clientHeight).map((t) => {
    var _a;
    return {
      ...t,
      top: anchorScrollTop(
        container,
        t.top,
        cfg.a4 && t.index > 0 ? container.clientHeight : (_a = heights.get(t.page)) != null ? _a : 0,
        anchor
      )
    };
  }).sort((a, b) => a.top - b.top);
}
function routeStopTops(container, box, a4, anchor) {
  const tops = a4 ? pageStops(box.top, box.height, container.clientHeight) : [box.top];
  return tops.map(
    (top, i) => anchorScrollTop(container, top, a4 && i > 0 ? container.clientHeight : box.height, anchor)
  );
}

// src/perf-report-modal.ts
var import_obsidian7 = require("obsidian");
var stampNow = () => (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").slice(0, 19);
function quizReportMarkdown(host) {
  var _a, _b;
  const note = (_b = (_a = host.app.workspace.getActiveFile()) == null ? void 0 : _a.basename) != null ? _b : "no note";
  return `# Performance report \u2014 ${note} \xB7 ${stampNow()} UTC

${formatQuizReport(host.perf.report())}
`;
}
async function appendPerfLog(host, body) {
  var _a, _b;
  const path = "perf-log.md";
  const entry = `
## ${(_b = (_a = host.app.workspace.getActiveFile()) == null ? void 0 : _a.basename) != null ? _b : "no note"} \u2014 ${stampNow()} UTC

${body}
`;
  try {
    if (await host.app.vault.adapter.exists(path))
      await host.app.vault.adapter.append(path, entry);
    else
      await host.app.vault.adapter.write(path, `# Autoscroll performance log
${entry}`);
  } catch (e) {
  }
}
async function exportPerfReport(host) {
  const report = quizReportMarkdown(host);
  try {
    await navigator.clipboard.writeText(report);
    new import_obsidian7.Notice("Performance report copied to clipboard.", 5e3);
  } catch (e) {
    new import_obsidian7.Notice(report.slice(0, 1200), 12e3);
  }
  if (host.settings.perfLog)
    await appendPerfLog(host, report);
}
var PerfReportModal = class extends import_obsidian7.Modal {
  constructor(host) {
    super(host.app);
    this.host = host;
    /** v1.9.28 — real Component so Obsidian can clean up rendered content (a Modal is not one). */
    this.view = new import_obsidian7.Component();
    this.body = quizReportMarkdown(host);
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("notion-toggle-perf-modal");
    contentEl.createEl("h2", { text: "Quiz performance report" });
    const md = contentEl.createDiv({ cls: "ntt-perf-body" });
    this.view.load();
    try {
      void import_obsidian7.MarkdownRenderer.render(this.host.app, this.body, md, "", this.view);
    } catch (e) {
      md.createEl("pre", { text: this.body });
    }
    const row = contentEl.createDiv({ cls: "ntt-perf-actions" });
    const copy = row.createEl("button", { text: "Copy report", cls: "mod-cta" });
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(this.body);
        new import_obsidian7.Notice("Report copied.");
      } catch (e) {
        new import_obsidian7.Notice("Clipboard unavailable on this device.");
      }
    };
    const save = row.createEl("button", { text: "Save to note" });
    save.onclick = async () => {
      await appendPerfLog(this.host, this.body);
      new import_obsidian7.Notice("Saved to perf-log.md");
    };
    row.createEl("button", { text: "Close" }).onclick = () => this.close();
  }
  onClose() {
    this.view.unload();
    this.contentEl.empty();
  }
};
function openPerfReport(host) {
  new PerfReportModal(host).open();
}

// src/maintenance.ts
function renameCardKey(store, oldPath, newPath) {
  if (oldPath === newPath)
    return { store, moved: false };
  if (!Object.prototype.hasOwnProperty.call(store, oldPath)) {
    return { store, moved: false };
  }
  const next = {};
  for (const [key, value] of Object.entries(store)) {
    if (key === oldPath)
      continue;
    next[key] = value;
  }
  next[newPath] = store[oldPath];
  return { store: next, moved: true };
}
function removeCardKey(store, path) {
  if (!Object.prototype.hasOwnProperty.call(store, path)) {
    return { store, removed: false };
  }
  const next = {};
  for (const [key, value] of Object.entries(store)) {
    if (key !== path)
      next[key] = value;
  }
  return { store: next, removed: true };
}
function pruneCards(store, existingPaths) {
  const alive = new Set(existingPaths);
  const next = {};
  const removed = [];
  for (const [key, value] of Object.entries(store)) {
    if (alive.has(key))
      next[key] = value;
    else
      removed.push(key);
  }
  return { store: next, removed: removed.sort() };
}
function scheduleStoreSummary(count) {
  if (count <= 0)
    return "No notes scheduled yet.";
  if (count === 1)
    return "1 note scheduled.";
  return `${count} notes scheduled.`;
}

// src/callout-catalog.ts
var NAMES = {
  red: "Red \u2014 didn't know",
  yellow: "Yellow \u2014 half known",
  green: "Green \u2014 known",
  question: "Question",
  info: "Info",
  note: "Note",
  abstract: "Abstract / summary",
  tip: "Tip / hint",
  warning: "Warning",
  success: "Success",
  todo: "Todo",
  important: "Important",
  failure: "Failure",
  danger: "Danger / error",
  bug: "Bug",
  example: "Example",
  quote: "Quote",
  other: "Ungraded \u2014 anything else"
};
function aliasesOf(kind) {
  return Object.entries(KIND_WORD_ALIASES).filter(([, target]) => target === kind).map(([word2]) => word2).sort();
}
function metaOf(kind) {
  var _a;
  const aliases = aliasesOf(kind);
  const graded = GRADED_COLORS.includes(kind);
  return {
    kind,
    icon: COLOR_ICON[kind],
    name: (_a = NAMES[kind]) != null ? _a : kind,
    word: graded ? `!recall-${kind}` : kind === "other" ? "(no matching type)" : `!${kind}`,
    aliases,
    param: kind
  };
}
var CALLOUT_META = CALLOUT_KINDS.map(metaOf);
var GRADED_META = [...GRADED_COLORS, "other"].map(metaOf);
function kindWords(kind) {
  const m = metaOf(kind);
  return [m.word, ...m.aliases.map((a) => `!${a}`)].join(" / ");
}

// src/callout-stats.ts
var REPORT_ORDER = [
  ...GRADED_COLORS,
  ...CALLOUT_KINDS,
  "other"
];
function percentOf(count, total) {
  if (!total || count <= 0)
    return 0;
  return Math.round(count / total * 1e3) / 10;
}
function countKinds(kinds) {
  var _a;
  const total = kinds.length;
  const tally = /* @__PURE__ */ new Map();
  for (const k of kinds)
    tally.set(k, ((_a = tally.get(k)) != null ? _a : 0) + 1);
  return REPORT_ORDER.map((kind) => {
    var _a2;
    const meta = metaOf(kind);
    const count = (_a2 = tally.get(kind)) != null ? _a2 : 0;
    return {
      kind,
      icon: meta.icon,
      name: meta.name,
      word: meta.word,
      count,
      percent: percentOf(count, total)
    };
  });
}
function presentKinds(rows) {
  return rows.filter((r) => r.count > 0).sort((a, b) => b.count - a.count);
}
function countBadge(row) {
  if (!row)
    return "";
  if (row.count === 0)
    return "0";
  return `${row.count} \xB7 ${row.percent}%`;
}
function breakdownTable(rows, total) {
  const present = presentKinds(rows);
  const head = ["| Type | Callout | Count | % of note |", "|---|---|---:|---:|"];
  const body = present.map(
    (r) => `| ${r.icon} ${r.name} | \`${r.word}\` | ${r.count} | ${r.percent}% |`
  );
  const foot = `| **Total** | | **${total}** | 100% |`;
  if (present.length === 0)
    return "No toggles found in this note.";
  return [...head, ...body, foot].join("\n");
}
function breakdownSummary(rows, total) {
  const present = presentKinds(rows);
  if (!present.length)
    return "no toggles";
  return `${total} toggles \xB7 ${present.map((r) => `${r.icon} ${r.count} (${r.percent}%)`).join(" \xB7 ")}`;
}

// src/callout-commands.ts
var import_obsidian8 = require("obsidian");

// src/callout-playground.ts
var PLAYGROUND_BASENAME = "Callout playground";
function example(kind, n) {
  const m = metaOf(kind);
  const word2 = GRADED_COLORS.includes(kind) ? `recall-${kind}` : kind;
  return [
    `> [!${word2}]- **${n}. ${m.icon} ${m.name}**`,
    `> Filter name: **${m.name}**`,
    `> Types that match: ${kindWords(kind)}`,
    `> Deep link: \`obsidian://notion-toggle?action=autoscroll&filter=${m.param}\``,
    ">",
    `> Ye answer ${m.icon} ${m.name} filter chunne par hi khulega.`,
    ""
  ].join("\n");
}
function playgroundMarkdown() {
  const kinds = [...GRADED_COLORS, ...CALLOUT_KINDS];
  const body = kinds.map((k, i) => example(k, i + 1)).join("\n");
  return [
    "# Callout playground",
    "",
    "Har supported toggle type ka ek live example. Autoscroll ya Quiz kholo,",
    "filter picker me koi bhi type chuno, aur dekho ki sirf wahi toggles ruk rahe hain.",
    "",
    `Total examples: ${kinds.length} (3 traffic light + ${CALLOUT_KINDS.length} built-in callouts).`,
    "",
    'Numbers note ke asli toggle numbers hain \u2014 "Odd toggles (1, 3, 5 \u2026)" inhi par chalta hai.',
    "",
    "---",
    "",
    body,
    "---",
    "",
    "## Counts",
    "",
    "Stats panel (Autoscroll revision stats) me **Callout breakdown** table har type ka",
    'count aur percentage dikhata hai, aur "Copy callout breakdown" command wahi table',
    "clipboard par de deta hai.",
    ""
  ].join("\n");
}
function playgroundPath(exists, folder = "") {
  const dir = folder ? `${folder.replace(/\/+$/, "")}/` : "";
  let name = `${dir}${PLAYGROUND_BASENAME}.md`;
  let n = 2;
  while (exists(name)) {
    name = `${dir}${PLAYGROUND_BASENAME} ${n}.md`;
    n += 1;
  }
  return name;
}

// src/callout-commands.ts
function registerCalloutCommands(plugin) {
  plugin.addCommand({
    id: "insert-callout-playground",
    name: "Insert callout type playground note",
    callback: async () => {
      var _a, _b, _c;
      const folder = (_c = (_b = (_a = plugin.app.workspace.getActiveFile()) == null ? void 0 : _a.parent) == null ? void 0 : _b.path) != null ? _c : "";
      const dir = folder === "/" ? "" : folder;
      const path = playgroundPath(
        (p) => plugin.app.vault.getAbstractFileByPath(p) !== null,
        dir
      );
      const file = await plugin.app.vault.create(path, playgroundMarkdown());
      await plugin.app.workspace.getLeaf(true).openFile(file);
      new import_obsidian8.Notice(`Playground note banaya: ${path}`);
    }
  });
  plugin.addCommand({
    id: "copy-callout-breakdown",
    name: "Copy callout breakdown (counts + %)",
    callback: async () => {
      const rows = plugin.calloutBreakdown();
      const total = rows.reduce((n, r) => n + r.count, 0);
      const table = breakdownTable(rows, total);
      await navigator.clipboard.writeText(table);
      new import_obsidian8.Notice(`Copied \u2014 ${breakdownSummary(rows, total)}`);
    }
  });
}

// src/padding-diagnose-view.ts
var import_obsidian9 = require("obsidian");

// src/padding-diagnose.ts
function px2(v) {
  if (!v)
    return 0;
  const m = /^\s*(-?\d*\.?\d+)(px)?\s*$/.exec(v);
  return m ? Math.round(parseFloat(m[1]) * 100) / 100 : 0;
}
var TOP_GAP_RE = /(^|[;\s{])(padding-top|margin-top|padding|margin|border-top(-width)?)\s*:/i;
function declaresTopGap(cssText) {
  return TOP_GAP_RE.test(cssText);
}
function topGapDeclarations(body) {
  return body.split(";").map((d) => d.trim()).filter((d) => d && TOP_GAP_RE.test(" " + d));
}
function ownerOf(entry, kind, input, px3) {
  var _a;
  const rules = (_a = entry.rules) != null ? _a : [];
  const bySource = (s) => rules.some((r) => r.source === s);
  if (bySource("theme") || bySource("snippet")) {
    const names = rules.filter((r) => r.source === "theme" || r.source === "snippet").map((r) => r.selector);
    return ["theme-or-snippet", `set by ${names.join(", ")}`];
  }
  if (bySource("plugin") && /ntt-/.test(rules.map((r) => r.selector).join(" "))) {
    return ["plugin", "Notion Toggle rule \u2014 should not exist since 1.7.3, please report"];
  }
  const isBody = /^body\b/.test(entry.label);
  if (isBody && kind === "padding-top" && input.isMobile && Math.abs(px3 - input.safeAreaTop) <= 1) {
    return ["obsidian", "Obsidian's own status-bar inset (expected)"];
  }
  if (/view-header|titlebar|mobile-toolbar/.test(entry.label)) {
    return ["obsidian", "Obsidian chrome"];
  }
  if (bySource("app"))
    return ["obsidian", "Obsidian default style"];
  if (bySource("inline"))
    return ["unknown", "inline style (set by script)"];
  if (bySource("plugin"))
    return ["unknown", "another plugin's stylesheet"];
  return input.theme || input.snippets.length ? ["theme-or-snippet", "no Obsidian rule explains it \u2014 likely theme / snippet"] : ["unknown", "source not found"];
}
function analyzeTopGap(input) {
  const findings = [];
  for (const e of input.chain) {
    const parts = [
      ["padding-top", e.paddingTop],
      ["margin-top", e.marginTop],
      ["border-top", e.borderTop]
    ];
    for (const [kind, v] of parts) {
      if (v <= 0.5)
        continue;
      const [owner, note] = ownerOf(e, kind, input, v);
      findings.push({ label: e.label, px: v, kind, owner, note });
    }
  }
  const expectedPx = findings.filter((f) => f.owner === "obsidian").reduce((s, f) => s + f.px, 0);
  const extraPx = findings.filter((f) => f.owner !== "obsidian").reduce((s, f) => s + f.px, 0);
  const suspects = [];
  if (findings.some((f) => f.owner === "theme-or-snippet")) {
    if (input.theme)
      suspects.push(`Theme: ${input.theme}`);
    for (const s of input.snippets)
      suspects.push(`Snippet: ${s}.css`);
  }
  return { findings, expectedPx, extraPx, verdict: extraPx > 0.5 ? "extra-gap" : "ok", suspects };
}
var OWNER_LABEL = {
  obsidian: "Obsidian",
  plugin: "Notion Toggle",
  "theme-or-snippet": "Theme / snippet",
  unknown: "Unknown"
};
function formatGapReport(input, r) {
  const out = [];
  out.push("# Top padding diagnostic");
  out.push("");
  out.push(
    r.verdict === "ok" ? "**Result: OK** \u2014 no extra top gap. Only Obsidian's own inset/header is above the note." : `**Result: ${r.extraPx}px extra top gap** not added by Obsidian.`
  );
  out.push("");
  out.push(`- Device: ${input.isMobile ? "mobile" : "desktop"}; autoscroll focus run: ${input.focusRun ? "on" : "off"}`);
  out.push(`- Obsidian safe-area inset: ${input.safeAreaTop}px; note starts at ${input.contentTop}px from the top`);
  out.push(`- Theme: ${input.theme || "default"}; snippets: ${input.snippets.length ? input.snippets.join(", ") : "none"}`);
  out.push("");
  if (!r.findings.length)
    out.push("No element above the note has top padding, margin or border.");
  else {
    out.push("| Element | Gap | Owner | Why |");
    out.push("|---|---|---|---|");
    for (const f of r.findings)
      out.push(`| \`${f.label}\` | ${f.kind} ${f.px}px | ${OWNER_LABEL[f.owner]} | ${f.note} |`);
  }
  const rules = input.chain.flatMap((e) => {
    var _a;
    return ((_a = e.rules) != null ? _a : []).map((h) => ({ e, h }));
  });
  if (rules.length) {
    out.push("");
    out.push("## Matching CSS rules");
    for (const { e, h } of rules)
      out.push(`- \`${e.label}\` \u2190 [${h.source}] \`${h.selector}\` { ${h.declaration} }`);
  }
  if (r.suspects.length) {
    out.push("");
    out.push("## Try this");
    out.push("Disable these one at a time (Settings \u2192 Appearance) and run the diagnostic again:");
    for (const s of r.suspects)
      out.push(`- ${s}`);
  }
  return out.join("\n");
}

// src/padding-diagnose-view.ts
function label(el2) {
  const cls = Array.from(el2.classList).slice(0, 3).map((c) => "." + c).join("");
  return el2.tagName.toLowerCase() + cls;
}
async function readSafe(app, path) {
  try {
    return await app.vault.adapter.exists(path) ? await app.vault.adapter.read(path) : "";
  } catch (e) {
    return "";
  }
}
function sourceOf(sheet, selector, theme, snippets) {
  var _a, _b, _c;
  const node = sheet.ownerNode;
  if (sheet.href && /app\.css/.test(sheet.href))
    return "app";
  if ((node == null ? void 0 : node.tagName) === "LINK")
    return "app";
  if (snippets && snippets.includes(selector.split(",")[0].trim()))
    return "snippet";
  if (theme && theme.includes(selector.split(",")[0].trim()))
    return "theme";
  if (/ntt-|notion-toggle/.test(selector) || /notion-toggle/.test((_a = node == null ? void 0 : node.id) != null ? _a : ""))
    return "plugin";
  if (((_b = node == null ? void 0 : node.id) == null ? void 0 : _b.startsWith("plugin")) || ((_c = node == null ? void 0 : node.getAttribute) == null ? void 0 : _c.call(node, "data-plugin")))
    return "plugin";
  return "unknown";
}
function rulesFor(el2, theme, snippets) {
  var _a;
  const hits = [];
  const style = (_a = el2.getAttribute("style")) != null ? _a : "";
  if (declaresTopGap(style)) {
    for (const d of topGapDeclarations(style))
      hits.push({ selector: "(inline)", declaration: d, source: "inline" });
  }
  for (const sheet of Array.from(el2.ownerDocument.styleSheets)) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch (e) {
      continue;
    }
    for (const rule of Array.from(rules)) {
      const r = rule;
      if (!r.selectorText || !r.style || !declaresTopGap(r.style.cssText))
        continue;
      let hit = false;
      try {
        hit = el2.matches(r.selectorText);
      } catch (e) {
        hit = false;
      }
      if (!hit)
        continue;
      for (const d of topGapDeclarations(r.style.cssText)) {
        hits.push({ selector: r.selectorText, declaration: d, source: sourceOf(sheet, r.selectorText, theme, snippets) });
      }
    }
  }
  return hits;
}
async function collectTopGap(app) {
  var _a, _b, _c, _d;
  const view = app.workspace.getActiveViewOfType(import_obsidian9.MarkdownView);
  if (!view)
    return null;
  const root = view.containerEl;
  const scroller = (_b = (_a = root.querySelector(".markdown-preview-view:not([style*='display: none'])")) != null ? _a : root.querySelector(".cm-scroller")) != null ? _b : root;
  const css = (_c = app.customCss) != null ? _c : {};
  const theme = (_d = css.theme) != null ? _d : "";
  const snippetNames = css.enabledSnippets ? Array.from(css.enabledSnippets) : [];
  const cfg = app.vault.configDir;
  const themeText = theme ? await readSafe(app, `${cfg}/themes/${theme}/theme.css`) : "";
  const snippetText = (await Promise.all(snippetNames.map((s) => readSafe(app, `${cfg}/snippets/${s}.css`)))).join("\n");
  const doc = root.ownerDocument;
  const chain = [];
  for (let el2 = scroller; el2; el2 = el2.parentElement) {
    const cs = doc.defaultView.getComputedStyle(el2);
    const entry = {
      label: label(el2),
      paddingTop: px2(cs.paddingTop),
      marginTop: px2(cs.marginTop),
      borderTop: px2(cs.borderTopWidth)
    };
    if (entry.paddingTop || entry.marginTop || entry.borderTop)
      entry.rules = rulesFor(el2, themeText, snippetText);
    chain.push(entry);
  }
  const bodyCs = doc.defaultView.getComputedStyle(doc.body);
  return {
    chain,
    safeAreaTop: px2(bodyCs.getPropertyValue("--safe-area-inset-top")),
    contentTop: Math.round(scroller.getBoundingClientRect().top),
    isMobile: doc.body.classList.contains("is-mobile"),
    focusRun: doc.body.classList.contains("ntt-focus-run"),
    theme,
    snippets: snippetNames
  };
}
var TopGapModal = class extends import_obsidian9.Modal {
  constructor(app, md, owner) {
    super(app);
    this.md = md;
    this.owner = owner;
  }
  onOpen() {
    this.titleEl.setText("Top padding diagnostic");
    const body = this.contentEl.createDiv({ cls: "ntt-gap-report" });
    void import_obsidian9.MarkdownRenderer.render(this.app, this.md, body, "", this.owner);
    const btn = this.contentEl.createEl("button", { text: "Copy report", cls: "mod-cta" });
    btn.onclick = async () => {
      await navigator.clipboard.writeText(this.md);
      new import_obsidian9.Notice("Report copied.");
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
function registerPaddingDiagnostic(plugin) {
  plugin.addCommand({
    id: "diagnose-top-padding",
    icon: "ruler",
    name: "Diagnose top padding (theme / snippets)",
    callback: async () => {
      const input = await collectTopGap(plugin.app);
      if (!input) {
        new import_obsidian9.Notice("Open a note first.");
        return;
      }
      new TopGapModal(plugin.app, formatGapReport(input, analyzeTopGap(input)), plugin).open();
    }
  });
}

// src/settings-tab.ts
var import_obsidian19 = require("obsidian");

// src/pause-scale.ts
var PAUSE_MIN_MS = 1e3;
var PAUSE_MAX_MS = 36e5;
var PAUSE_STEPS = 100;
var PAUSE_CHIPS = [
  { label: "10s", ms: 1e4 },
  { label: "20s", ms: 2e4 },
  { label: "30s", ms: 3e4 },
  { label: "60s", ms: 6e4 },
  { label: "1h", ms: 36e5 }
];
var LN = Math.log(PAUSE_MAX_MS / PAUSE_MIN_MS);
function roundPause(ms3) {
  const s = Math.min(PAUSE_MAX_MS, Math.max(PAUSE_MIN_MS, ms3)) / 1e3;
  if (s < 120)
    return Math.round(s) * 1e3;
  if (s < 600)
    return Math.round(s / 5) * 5e3;
  return Math.round(s / 60) * 6e4;
}
function sliderToPause(pos) {
  const p = Math.min(PAUSE_STEPS, Math.max(0, pos)) / PAUSE_STEPS;
  return roundPause(PAUSE_MIN_MS * Math.exp(LN * p));
}
function pauseToSlider(ms3) {
  const v = Math.min(PAUSE_MAX_MS, Math.max(PAUSE_MIN_MS, ms3));
  return Math.round(Math.log(v / PAUSE_MIN_MS) / LN * PAUSE_STEPS);
}
function formatPause(ms3) {
  const total = Math.round(ms3 / 1e3);
  if (total >= 3600)
    return total % 3600 === 0 ? `${total / 3600}h` : `${Math.floor(total / 3600)}h ${Math.round(total % 3600 / 60)}m`;
  if (total >= 60)
    return total % 60 === 0 ? `${total / 60}m` : `${Math.floor(total / 60)}m ${total % 60}s`;
  return `${total}s`;
}

// src/screen-pause-ui.ts
function renderScreenPause(parent, host) {
  var _a;
  const doc = parent.ownerDocument;
  const mk = (tag, cls, text) => {
    const e = doc.createElement(tag);
    e.className = cls;
    if (text != null)
      e.textContent = text;
    return e;
  };
  const box = mk("div", "ntt-pause");
  const head = mk("div", "ntt-pause-head");
  head.append(mk("span", "ntt-pause-label", "Pause on each screen"));
  const value = mk("span", "ntt-pause-value");
  head.append(value);
  const slider = mk("input", "ntt-pause-slider");
  slider.type = "range";
  slider.min = "0";
  slider.max = String(PAUSE_STEPS);
  slider.step = "1";
  slider.setAttribute("aria-label", "Pause on each screen");
  const scale = mk("div", "ntt-pause-scale");
  for (const t of ["1s", "1m", "1h"])
    scale.append(mk("span", "", t));
  const chips = mk("div", "ntt-pause-chips");
  const chipEls = [];
  const show = (ms3) => {
    value.textContent = formatPause(ms3);
    slider.value = String(pauseToSlider(ms3));
    for (const c of chipEls)
      c.classList.toggle("is-active", Number(c.dataset.ms) === ms3);
  };
  const commit = async (ms3) => {
    host.settings.scrollScreenDwellMs = clampScreenDwellMs(ms3);
    show(host.settings.scrollScreenDwellMs);
    await host.saveSettings();
    host.refreshScrollPlan();
  };
  for (const c of PAUSE_CHIPS) {
    const b = mk("button", "ntt-pause-chip", c.label);
    b.type = "button";
    b.dataset.ms = String(c.ms);
    b.addEventListener("click", () => void commit(c.ms));
    chipEls.push(b);
    chips.append(b);
  }
  slider.addEventListener("input", () => {
    value.textContent = formatPause(sliderToPause(Number(slider.value)));
  });
  slider.addEventListener("change", () => void commit(sliderToPause(Number(slider.value))));
  box.append(head, slider, scale, chips);
  parent.append(box);
  show(clampScreenDwellMs(host.settings.scrollScreenDwellMs));
  const setEnabled = (on) => {
    box.classList.toggle("is-disabled", !on);
    slider.disabled = !on;
    for (const c of chipEls)
      c.disabled = !on;
  };
  setEnabled(host.settings.scrollChunkTall || ((_a = host.settings.scrollAdvanceBy) != null ? _a : "toggles") !== "toggles");
  return { el: box, setEnabled };
}

// src/think-settings.ts
var import_obsidian11 = require("obsidian");

// src/modals.ts
var import_obsidian10 = require("obsidian");

// src/stats-panel.ts
var pct = (n) => `${Math.round(n * 100)}%`;
function reason(row) {
  if (row.fresh)
    return "never revised \u2014 new toggles get mixed in first";
  if (row.lapses >= 2)
    return `forgotten ${row.lapses}\xD7 \u2014 kept close`;
  if (row.due)
    return `recall ${pct(row.recall)} \u2014 due now`;
  if (row.difficulty >= 7)
    return `hard for you (D ${row.difficulty.toFixed(1)}) \u2014 comes back sooner`;
  if (row.stability >= 21)
    return `solid (${Math.round(row.stability)}d memory) \u2014 pushed far away`;
  return `recall ${pct(row.recall)} \u2014 not due yet`;
}
function weakRows(cards, total, now = Date.now(), opts = {}) {
  const from = Math.max(1, opts.from && opts.from > 0 ? opts.from : 1);
  const to = Math.min(total, opts.to && opts.to > 0 ? opts.to : total);
  const byPage = new Map(cards.map((c) => [c.page, c]));
  const rows = [];
  for (let page = from; page <= to; page++) {
    const card = byPage.get(page);
    if (!card)
      continue;
    const base = {
      ordinal: page,
      recall: retrievability(card, now),
      difficulty: card.difficulty,
      stability: card.stability,
      reps: card.reps,
      lapses: card.lapses,
      daysSince: elapsedDays(card, now),
      due: isDue2(card, now, opts.retention),
      fresh: isNewCard(card)
    };
    rows.push({ ...base, why: reason(base) });
  }
  rows.sort((a, b) => a.recall - b.recall || b.difficulty - a.difficulty || a.ordinal - b.ordinal);
  return typeof opts.limit === "number" ? rows.slice(0, opts.limit) : rows;
}
function rowLabel(row) {
  const bits = [`#${row.ordinal}`];
  bits.push(row.fresh ? "new" : `${pct(row.recall)} recall`);
  if (!row.fresh)
    bits.push(`D ${row.difficulty.toFixed(1)}`);
  if (!row.fresh)
    bits.push(`S ${row.stability.toFixed(1)}d`);
  if (row.lapses > 0)
    bits.push(`${row.lapses} lapse${row.lapses === 1 ? "" : "s"}`);
  return bits.join(" \xB7 ");
}
function orderExplainer(rows) {
  if (rows.length === 0)
    return "No revision history for this note yet \u2014 run a shuffle to build it.";
  const due = rows.filter((r) => r.due && !r.fresh).length;
  const fresh = rows.filter((r) => r.fresh).length;
  const first = rows[0];
  return `Shuffle visits the lowest recall first: #${first.ordinal} (${first.fresh ? "new" : pct(first.recall)}) leads, ${due} due and ${fresh} new toggle${fresh === 1 ? "" : "s"} queued.`;
}

// src/filter-picker.ts
var GRADED_OPTIONS = [
  { label: "\u26AA All toggles (no filter)", filter: [] },
  { label: `\u{1F534} ${metaOf("red").name}`, hint: "!recall-red", filter: ["red"], kind: "red" },
  { label: `\u{1F7E1} ${metaOf("yellow").name}`, hint: "!recall-yellow", filter: ["yellow"], kind: "yellow" },
  { label: `\u{1F7E2} ${metaOf("green").name}`, hint: "!recall-green", filter: ["green"], kind: "green" },
  { label: "\u{1F534}\u{1F7E1} Red + Yellow (weak spots)", filter: ["red", "yellow"] },
  { label: "\u{1F534}\u{1F7E1}\u{1F7E2} All graded toggles", filter: [...GRADED_COLORS] }
];
function filterGroups() {
  return [
    { id: "graded", label: "\u{1F534}\u{1F7E1}\u{1F7E2} Traffic light (recall grades)", open: true, options: GRADED_OPTIONS },
    {
      id: "callouts",
      label: `\u2753\u{1F4A1}\u{1F4DD} Callout types (${CALLOUT_KINDS.length})`,
      open: false,
      options: [
        ...CALLOUT_META.map((m) => ({
          label: `${m.icon} ${m.name}`,
          hint: kindWords(m.kind),
          filter: [m.kind],
          kind: m.kind
        })),
        { label: "\u2753\u{1F4A1}\u{1F4DD} All built-in callouts", filter: [...CALLOUT_KINDS] }
      ]
    },
    {
      id: "everything",
      label: "\u{1F310} Everything else",
      open: false,
      options: [
        {
          label: "\u26AA Ungraded \u2014 anything without a grade",
          hint: "plain toggles and every non-graded callout",
          filter: ["other"],
          kind: "other"
        },
        {
          label: "\u{1F534}\u{1F7E1}\u{1F7E2}\u26AA Everything, graded + ungraded",
          filter: [...GRADED_COLORS, "other"]
        }
      ]
    }
  ];
}
function flatFilterOptions() {
  return filterGroups().flatMap((g) => g.options);
}
function optionCount(opt, rows) {
  if (!opt.kind)
    return "";
  return countBadge(rows.find((r) => r.kind === opt.kind));
}
function isEmptyOption(opt, rows) {
  var _a, _b;
  if (!opt.kind)
    return false;
  return ((_b = (_a = rows.find((r) => r.kind === opt.kind)) == null ? void 0 : _a.count) != null ? _b : 0) === 0;
}

// src/modals.ts
function addSecondsPicker(setting, opts) {
  let text = null;
  setting.addSlider(
    (sl) => sl.setLimits(opts.sliderMin, opts.sliderMax, 1).setValue(Math.min(opts.sliderMax, Math.max(opts.sliderMin, opts.get()))).setDynamicTooltip().onChange(async (v) => {
      const value = opts.clamp(v);
      text == null ? void 0 : text.setValue(String(value));
      await opts.save(value);
    })
  );
  setting.addText((txt) => {
    text = txt;
    txt.inputEl.type = "number";
    txt.inputEl.min = String(opts.sliderMin);
    txt.inputEl.max = String(opts.max);
    txt.inputEl.setAttribute("aria-label", "seconds");
    txt.setValue(String(opts.get())).setPlaceholder(`${opts.sliderMin}\u2013${opts.max}s`);
    txt.inputEl.addClass("ntt-seconds-input");
    const commit = async () => {
      const value = opts.clamp(Number(txt.getValue()));
      txt.setValue(String(value));
      await opts.save(value);
      const slider = setting.controlEl.querySelector('input[type="range"]');
      if (slider)
        slider.value = String(Math.min(opts.sliderMax, Math.max(opts.sliderMin, value)));
    };
    txt.inputEl.addEventListener("change", () => void commit());
  });
}
var ScrollStatsModal = class extends import_obsidian10.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onOpen() {
    var _a, _b, _c;
    this.titleEl.setText("Autoscroll revision stats");
    const path = (_c = (_b = this.plugin.scrollNotePath) != null ? _b : (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _c : "";
    const cards = this.plugin.scrollCards(path);
    const stats = this.plugin.scrollDeckStats();
    const total = Math.max(this.plugin.scrollTotalItems, cards.length);
    const rows = weakRows(cards, total, Date.now(), {
      from: this.plugin.settings.scrollShuffleFrom,
      to: this.plugin.settings.scrollShuffleTo,
      retention: this.plugin.settings.scrollRetention,
      limit: 20
    });
    if (stats) {
      this.contentEl.createDiv({ cls: "notion-toggle-deck-summary", text: deckSummary(stats) });
    }
    this.contentEl.createDiv({ cls: "notion-toggle-deck-summary", text: orderExplainer(rows) });
    const list = this.contentEl.createDiv({ cls: "notion-toggle-stats-list" });
    for (const row of rows) {
      const item = list.createDiv({ cls: "notion-toggle-stats-row" });
      item.createDiv({ cls: "notion-toggle-stats-head", text: rowLabel(row) });
      item.createDiv({ cls: "notion-toggle-stats-why", text: row.why });
    }
    if (rows.length === 0) {
      list.createDiv({ text: "Run a shuffle session on this note to build its history." });
    }
    const forecast = this.plugin.scrollForecast();
    if (forecast.some((n) => n > 0)) {
      this.contentEl.createDiv({
        cls: "notion-toggle-deck-forecast",
        text: `Due next 7 days: ${forecast.join(" \xB7 ")}`
      });
    }
    const kinds = this.plugin.calloutBreakdown();
    const noteTotal = kinds.reduce((n, r) => n + r.count, 0);
    const box = this.contentEl.createDiv({ cls: "ntt-breakdown" });
    box.createDiv({ cls: "notion-toggle-deck-summary", text: "Callout breakdown" });
    box.createDiv({ cls: "ntt-filter-summary", text: breakdownSummary(kinds, noteTotal) });
    const table = box.createEl("table", { cls: "ntt-breakdown-table" });
    const head = table.createEl("tr");
    for (const h of ["Type", "Callout", "Count", "%"])
      head.createEl("th", { text: h });
    for (const row of presentKinds(kinds)) {
      const tr = table.createEl("tr");
      tr.createEl("td", { text: `${row.icon} ${row.name}` });
      tr.createEl("td", { text: row.word });
      tr.createEl("td", { text: String(row.count) });
      tr.createEl("td", { text: `${row.percent}%` });
    }
    if (noteTotal === 0)
      box.createDiv({ text: "No toggles in this note yet." });
  }
  onClose() {
    this.contentEl.empty();
  }
};
function renderFilterPicker(host, active, rows, onPick) {
  const list = host.createDiv({ cls: "notion-toggle-color-list" });
  for (const group of filterGroups()) {
    const hasActive = group.options.some((o) => sameFilter(o.filter, active));
    const box = list.createEl("details", { cls: "ntt-filter-group" });
    box.open = group.open || hasActive;
    box.createEl("summary", { text: group.label, cls: "ntt-filter-group-title" });
    for (const opt of group.options) {
      const btn = box.createEl("button", { cls: "notion-toggle-color-btn ntt-filter-row" });
      const main = btn.createDiv({ cls: "ntt-filter-main" });
      main.createSpan({ text: opt.label, cls: "ntt-filter-label" });
      const badge = optionCount(opt, rows);
      if (badge)
        main.createSpan({ text: badge, cls: "ntt-filter-count" });
      if (opt.hint)
        btn.createDiv({ text: opt.hint, cls: "ntt-filter-hint" });
      if (isEmptyOption(opt, rows))
        btn.addClass("is-empty");
      if (sameFilter(opt.filter, active))
        btn.addClass("is-suggested");
      btn.onclick = async () => {
        await onPick(opt.filter);
      };
    }
  }
}
var ScrollFilterModal = class extends import_obsidian10.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onOpen() {
    this.setTitle("Autoscroll \u2014 revise which toggles?");
    const rows = this.plugin.calloutBreakdown();
    this.contentEl.createDiv({
      cls: "ntt-filter-summary",
      text: breakdownSummary(rows, rows.reduce((n, r) => n + r.count, 0))
    });
    renderFilterPicker(this.contentEl, this.plugin.settings.scrollFilter, rows, async (filter) => {
      await this.plugin.setScrollFilter(filter);
      this.close();
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var QUIZ_FILTER_OPTIONS = flatFilterOptions();
var QuizFilterModal = class extends import_obsidian10.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onOpen() {
    this.setTitle("Quiz \u2014 ask about which toggles?");
    const rows = this.plugin.calloutBreakdown();
    this.contentEl.createDiv({
      cls: "ntt-filter-summary",
      text: breakdownSummary(rows, rows.reduce((n, r) => n + r.count, 0))
    });
    renderFilterPicker(this.contentEl, this.plugin.quizFilterColors(), rows, async (filter) => {
      await this.plugin.setQuizFilter(filter);
      this.close();
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ScrollModeModal = class extends import_obsidian10.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
    this.modeBtns = [];
    this.hintEl = null;
    this.summaryEl = null;
    this.resumeBtn = null;
  }
  /** Repaint selection + hint without closing the sheet. */
  paint() {
    var _a, _b;
    const s = this.plugin.settings;
    for (const { mode, btn } of this.modeBtns)
      btn.toggleClass("is-suggested", s.scrollMode === mode);
    const empty = s.scrollMode === "custom" && ((_a = s.scrollPicks) != null ? _a : []).length === 0 || (s.scrollMode === "route" || s.scrollMode === "shuffle") && ((_b = s.scrollRoute) != null ? _b : []).length === 0;
    if (this.hintEl) {
      this.hintEl.setText(
        empty ? "Add toggle numbers below \u2014 until then autoscroll pauses at every toggle." : `Autoscroll pauses at: ${modeLabel(this.plugin.modeConfig())}`
      );
      this.hintEl.toggleClass("is-warning", empty);
    }
    if (this.resumeBtn)
      this.resumeBtn.toggleClass("is-hidden", !empty);
    if (this.summaryEl) {
      const stats = this.plugin.scrollDeckStats();
      this.summaryEl.setText(stats ? deckSummary(stats) : "");
    }
  }
  /** Save + rebuild the live plan so edits apply to a running scroll. */
  async commit(toast = false) {
    await this.plugin.saveSettings();
    this.plugin.refreshScrollPlan();
    if (toast && !this.plugin.settings.scrollQuiet) {
      new import_obsidian10.Notice(planSummary(this.plugin.modeConfig()));
    }
    this.paint();
  }
  onOpen() {
    this.setTitle("Autoscroll \u2014 pause at");
    const list = this.contentEl.createDiv({ cls: "notion-toggle-color-list" });
    const options = [
      { label: "\u221E Every toggle", mode: "all" },
      { label: "1\uFE0F\u20E3 Odd questions (1, 3, 5 \u2026)", mode: "odd" },
      { label: "2\uFE0F\u20E3 Even questions (2, 4, 6 \u2026)", mode: "even" },
      { label: "\u270D\uFE0F Custom list", mode: "custom" },
      { label: "\u{1F9ED} Route (my own order)", mode: "route" },
      { label: "\u{1F500} Shuffle (weakest first)", mode: "shuffle" }
    ];
    this.modeBtns = [];
    for (const opt of options) {
      const btn = list.createEl("button", { text: opt.label, cls: "notion-toggle-color-btn" });
      this.modeBtns.push({ mode: opt.mode, btn });
      btn.onclick = async () => {
        var _a;
        if (opt.mode === "shuffle") {
          await this.plugin.rebuildShuffleRoute();
          await this.commit(true);
          return;
        }
        if (opt.mode === "route") {
          const saved = (_a = this.plugin.settings.scrollUserRoute) != null ? _a : [];
          if (saved.length)
            this.plugin.settings.scrollRoute = [...saved];
        }
        this.plugin.settings.scrollMode = opt.mode;
        await this.commit();
      };
    }
    this.hintEl = this.contentEl.createDiv({ cls: "notion-toggle-mode-hint" });
    this.resumeBtn = this.contentEl.createEl("button", {
      text: "\u25B6 Resume with every toggle",
      cls: "notion-toggle-color-btn ntt-resume-btn"
    });
    this.resumeBtn.onclick = async () => {
      this.plugin.settings.scrollMode = "all";
      await this.commit(true);
      await this.plugin.setAutoScrollEnabled(true);
      this.close();
    };
    new import_obsidian10.Setting(this.contentEl).setName("Custom list").setDesc("Toggle numbers to stop at, e.g. 2, 5, 9.").addText((t) => {
      var _a;
      t.setPlaceholder("2, 5, 9").setValue(((_a = this.plugin.settings.scrollPicks) != null ? _a : []).join(", ")).onChange(async (v) => {
        this.plugin.settings.scrollPicks = parsePicks(v);
        await this.commit();
      });
      t.inputEl.addEventListener("blur", () => void this.commit());
    });
    new import_obsidian10.Setting(this.contentEl).setName("Route").setDesc("Your own visit order, e.g. 7, 2, 9, 2. Saved across vault reloads.").addText((t) => {
      var _a, _b;
      t.setPlaceholder("7, 2, 9").setValue(
        ((_b = (_a = this.plugin.settings.scrollRoute) != null ? _a : this.plugin.settings.scrollUserRoute) != null ? _b : []).join(
          ", "
        )
      ).onChange(async (v) => {
        const route = parseRoute(v);
        this.plugin.settings.scrollRoute = route;
        this.plugin.settings.scrollUserRoute = route;
        await this.commit();
      });
      t.inputEl.addEventListener("blur", () => void this.commit());
    });
    new import_obsidian10.Setting(this.contentEl).setName("Loop the route").setDesc("Route khatam hone par phir se pehle waypoint se.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollLoopRoute).onChange(async (v) => {
        this.plugin.settings.scrollLoopRoute = v;
        await this.commit(true);
      })
    );
    new import_obsidian10.Setting(this.contentEl).setName("Shuffle range").setDesc("Limit shuffle to these toggle numbers (0 = whole note).").addText(
      (t) => t.setPlaceholder("from").setValue(String(this.plugin.settings.scrollShuffleFrom || "")).onChange(async (v) => {
        this.plugin.settings.scrollShuffleFrom = Math.max(0, Math.floor(Number(v) || 0));
        await this.commit(true);
      })
    ).addText(
      (t) => t.setPlaceholder("to").setValue(String(this.plugin.settings.scrollShuffleTo || "")).onChange(async (v) => {
        this.plugin.settings.scrollShuffleTo = Math.max(0, Math.floor(Number(v) || 0));
        await this.commit(true);
      })
    );
    const stats = this.plugin.scrollDeckStats();
    this.summaryEl = this.contentEl.createDiv({
      cls: "notion-toggle-deck-summary",
      text: stats ? deckSummary(stats) : ""
    });
    if (stats) {
      const forecast = this.plugin.scrollForecast();
      if (forecast.some((n) => n > 0)) {
        this.contentEl.createDiv({
          cls: "notion-toggle-deck-forecast",
          text: `Due next 7 days: ${forecast.join(" \xB7 ")}`
        });
      }
    }
    new import_obsidian10.Setting(this.contentEl).setName("Tall toggles screen-by-screen").setDesc("Long answers are read one screen at a time before moving on.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollChunkTall).onChange(async (v) => {
        this.plugin.settings.scrollChunkTall = v;
        await this.commit();
      })
    );
    new import_obsidian10.Setting(this.contentEl).setName("Advance by").setDesc("Toggles, full screens, or both in Reading View.").addDropdown(
      (dd) => dd.addOptions({ toggles: "Toggles", screens: "Screens", both: "Toggles + screens" }).setValue(normalizeAdvanceBy(this.plugin.settings.scrollAdvanceBy)).onChange(async (v) => {
        this.plugin.settings.scrollAdvanceBy = normalizeAdvanceBy(v);
        await this.commit();
        this.plugin.refreshScrollPlan();
      })
    );
    new import_obsidian10.Setting(this.contentEl).setName("Screen overlap").setDesc("Keep part of the previous screen visible between stops.").addSlider(
      (sl) => sl.setLimits(0, 0.5, 0.05).setValue(clampScreenOverlap(this.plugin.settings.scrollScreenOverlap)).setDynamicTooltip().onChange(async (v) => {
        this.plugin.settings.scrollScreenOverlap = clampScreenOverlap(v);
        await this.commit();
        this.plugin.refreshScrollPlan();
      })
    );
    this.paint();
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ScrollDwellModal = class extends import_obsidian10.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onOpen() {
    this.setTitle("Autoscroll \u2014 pause for");
    const list = this.contentEl.createDiv({ cls: "notion-toggle-color-list" });
    const quick = [5, 10, 20, 30, 60, 120, 300, 600, 1800, 3600];
    const current = clampHold(this.plugin.settings.scrollHold);
    for (const secs of quick) {
      const btn = list.createEl("button", {
        text: formatDwell(secs),
        cls: "notion-toggle-color-btn"
      });
      if (secs === current)
        btn.addClass("is-suggested");
      btn.onclick = async () => {
        this.plugin.settings.scrollHold = clampDwellSeconds2(secs);
        await this.plugin.saveSettings();
        this.plugin.refreshScrollPlan();
        new import_obsidian10.Notice(`Autoscroll pauses for ${formatDwell(secs)}.`);
        this.close();
      };
    }
    new import_obsidian10.Setting(this.contentEl).setName("Custom seconds").setDesc(`1 \u2013 ${DWELL_PRESETS[DWELL_PRESETS.length - 1]} seconds.`).addText(
      (t) => t.setPlaceholder(String(current)).onChange(async (v) => {
        const n = clampDwellSeconds2(Number(v), current);
        this.plugin.settings.scrollHold = n;
        await this.plugin.saveSettings();
      })
    );
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ScrollSpeedModal = class extends import_obsidian10.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onOpen() {
    this.setTitle("Autoscroll speed");
    const list = this.contentEl.createDiv({ cls: "notion-toggle-color-list" });
    const active = multiplierFromSpeed(this.plugin.settings.scrollSpeed);
    for (const mult of SPEED_MULTIPLIERS) {
      const btn = list.createEl("button", { text: `${mult}x`, cls: "notion-toggle-color-btn" });
      if (mult === active)
        btn.addClass("is-suggested");
      btn.onclick = async () => {
        this.plugin.settings.scrollSpeed = speedFromMultiplier(mult);
        await this.plugin.saveSettings();
        this.plugin.refreshScrollPlan();
        new import_obsidian10.Notice(`Autoscroll speed: ${mult}x`);
        this.close();
      };
    }
  }
  onClose() {
    this.contentEl.empty();
  }
};
var MobileToolbarGuideModal = class extends import_obsidian10.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onOpen() {
    var _a, _b;
    this.modalEl.addClass("ntt-guide");
    this.setTitle("Mobile toolbar \u2014 minimal setup");
    const progress = this.contentEl.createDiv({ cls: "ntt-guide-progress" });
    progress.setText(
      `Checklist: ${guideProgress((_a = this.plugin.settings.toolbarGuideDone) != null ? _a : [])} added`
    );
    const steps = this.contentEl.createEl("ol", { cls: "ntt-guide-steps" });
    for (const step of TOOLBAR_STEPS)
      steps.createEl("li", { text: step });
    new import_obsidian10.Setting(this.contentEl).setName("Open Obsidian settings").setDesc("Mobile \u2192 Manage toolbar me seedha jump (agar version support kare).").addButton(
      (btn) => btn.setButtonText("Open settings").onClick(() => {
        var _a2, _b2;
        try {
          const setting = this.app.setting;
          (_a2 = setting == null ? void 0 : setting.open) == null ? void 0 : _a2.call(setting);
          (_b2 = setting == null ? void 0 : setting.openTabById) == null ? void 0 : _b2.call(setting, "mobile");
        } catch (e) {
          new import_obsidian10.Notice("Settings manually kholo: \u2699\uFE0F \u2192 Mobile \u2192 Manage toolbar");
        }
      })
    ).addButton(
      (btn) => btn.setButtonText("Reset checklist").onClick(async () => {
        this.plugin.settings.toolbarGuideDone = [];
        await this.plugin.saveSettings();
        this.contentEl.empty();
        this.onOpen();
        this.contentEl.scrollTop = 0;
      })
    );
    this.contentEl.createEl("h3", { text: "Ye commands add karo (tap = tick \u2713)" });
    const done = new Set((_b = this.plugin.settings.toolbarGuideDone) != null ? _b : []);
    for (const cmd of [...TOOLBAR_COMMANDS].sort((a, b) => a.priority - b.priority)) {
      const row = new import_obsidian10.Setting(this.contentEl).setName(cmd.name).setDesc(cmd.why).addToggle(
        (tg) => tg.setValue(done.has(cmd.id)).onChange(async () => {
          var _a2;
          this.plugin.settings.toolbarGuideDone = toggleGuideDone(
            (_a2 = this.plugin.settings.toolbarGuideDone) != null ? _a2 : [],
            cmd.id
          );
          await this.plugin.saveSettings();
          progress.setText(
            `Checklist: ${guideProgress(this.plugin.settings.toolbarGuideDone)} added`
          );
        })
      );
      row.settingEl.addClass("ntt-guide-row");
      if (done.has(cmd.id))
        row.settingEl.addClass("is-done");
    }
    this.contentEl.createDiv({
      cls: "ntt-guide-tip",
      text: "Obsidian toolbar ko khud manage karta hai. Purane buttons aapko Mobile \u2192 Manage toolbar mein manually hatane honge; unke commands aur shortcuts ab bhi kaam karenge."
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var QuizSecondsModal = class extends import_obsidian10.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onOpen() {
    this.setTitle("Quiz \u2014 time per question");
    const list = this.contentEl.createDiv({ cls: "notion-toggle-color-list" });
    const current = clampQuizSeconds(this.plugin.settings.quizSeconds);
    for (const seconds of QUIZ_PRESETS) {
      const btn = list.createEl("button", {
        // v1.4.0 — friendly labels ("10s", "5m", "1h") since presets span units now.
        text: formatQuizSeconds(seconds),
        cls: "notion-toggle-color-btn"
      });
      if (seconds === current)
        btn.addClass("is-suggested");
      btn.onclick = async () => {
        this.plugin.settings.quizSeconds = clampQuizSeconds(seconds);
        await this.plugin.saveSettings();
        new import_obsidian10.Notice(`Quiz: ${formatQuizSeconds(clampQuizSeconds(seconds))} per question.`);
        this.close();
      };
    }
    const input = this.contentEl.createEl("input", { cls: "ntt-modal-input" });
    input.type = "number";
    input.min = String(QUIZ_SECONDS_MIN);
    input.max = String(QUIZ_SECONDS_MAX);
    input.value = String(current);
    input.placeholder = `Custom seconds (${QUIZ_SECONDS_MIN}\u2013${QUIZ_SECONDS_MAX})`;
    const actions = this.contentEl.createDiv({ cls: "ntt-modal-actions" });
    const save = actions.createEl("button", { text: "Save" });
    save.addClass("mod-cta");
    save.onclick = async () => {
      const seconds = clampQuizSeconds(Number(input.value));
      this.plugin.settings.quizSeconds = seconds;
      await this.plugin.saveSettings();
      new import_obsidian10.Notice(`Quiz: ${formatQuizSeconds(seconds)} per question.`);
      this.close();
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var QuickQAModal = class extends import_obsidian10.Modal {
  constructor(app, plugin, onSubmit) {
    super(app);
    this.plugin = plugin;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl } = this;
    this.setTitle("Quick Q&A toggle");
    contentEl.createEl("label", { text: "Question" });
    this.questionEl = contentEl.createEl("textarea", { cls: "ntt-modal-input" });
    this.questionEl.rows = 2;
    this.questionEl.placeholder = "Type the question...";
    contentEl.createEl("label", { text: "Answer" });
    this.answerEl = contentEl.createEl("textarea", { cls: "ntt-modal-input" });
    this.answerEl.rows = 4;
    this.answerEl.placeholder = "Type the answer...";
    const buttonContainer = contentEl.createDiv({ cls: "ntt-modal-actions" });
    const cancelBtn = buttonContainer.createEl("button", { text: "Cancel" });
    cancelBtn.onclick = () => this.close();
    const submitBtn = buttonContainer.createEl("button", { text: "Insert toggle", cls: "mod-cta" });
    submitBtn.onclick = () => {
      this.onSubmit({
        question: this.questionEl.value,
        answer: this.answerEl.value
      });
      this.close();
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ColorPickerModal = class extends import_obsidian10.Modal {
  constructor(app, onPick) {
    super(app);
    this.onPick = onPick;
  }
  onOpen() {
    const { contentEl } = this;
    this.setTitle("Toggle colour");
    const list = contentEl.createDiv({ cls: "notion-toggle-color-list" });
    for (const color of TOGGLE_COLORS) {
      if (!color.callout)
        continue;
      const btn = list.createEl("button", { text: color.label });
      btn.addClass("notion-toggle-color-btn");
      btn.dataset.color = color.callout;
      btn.onclick = () => {
        this.onPick(color.id);
        this.close();
      };
    }
  }
  onClose() {
    this.contentEl.empty();
  }
};
var DueNotesModal = class extends import_obsidian10.Modal {
  constructor(app, due, onPick) {
    super(app);
    this.due = due;
    this.onPick = onPick;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.setTitle(`Due for recall (${this.due.length})`);
    for (const { path, card } of this.due) {
      const row = contentEl.createDiv({ cls: "ntt-due-row" });
      const btn = row.createEl("button", { text: path.replace(/\.md$/, "") });
      btn.addClass("ntt-due-btn");
      row.createSpan({ text: ` ${nextDueLabel(card, Date.now())} \xB7 ease ${card.ease}` });
      btn.addEventListener("click", () => {
        this.close();
        this.onPick(path);
      });
    }
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/think-settings.ts
function playCountdownPreview(target, seconds, icon, win = window) {
  const total = Math.max(1, clampThinkSeconds(seconds));
  let left = total * 1e3;
  const paint = () => {
    var _a, _b;
    (_a = target.empty) == null ? void 0 : _a.call(target);
    target.textContent = "";
    if (isIconImage(icon)) {
      const img = target.createEl ? target.createEl("img") : target.ownerDocument.createElement("img");
      img.src = icon;
      img.alt = "";
      (_b = img.addClass) == null ? void 0 : _b.call(img, "ntt-think-preview-img");
      if (!target.createEl)
        target.appendChild(img);
      const text = target.ownerDocument.createElement("span");
      text.textContent = ` ${thinkCountdownLabel(left, "")}`.trimEnd();
      target.appendChild(text);
    } else {
      target.textContent = thinkCountdownLabel(left, icon);
    }
  };
  paint();
  const id = win.setInterval(() => {
    left -= 1e3;
    if (left <= 0) {
      win.clearInterval(id);
      target.textContent = "answer released \u2714";
      return;
    }
    paint();
  }, 1e3);
  return () => win.clearInterval(id);
}
function renderThinkSettings(containerEl, host) {
  const s = host.settings;
  new import_obsidian11.Setting(containerEl).setName("Think time before the answer").setDesc("Toggle opens showing only the question; the answer is released after the think window.").addToggle(
    (tg) => tg.setValue(s.scrollThinkEnabled).onChange(async (v) => {
      s.scrollThinkEnabled = v;
      await host.saveSettings();
    })
  );
  new import_obsidian11.Setting(containerEl).setName("Start from question number").setDesc("35 = start at question 35, then continue. 35,40,48 = only those questions, in that order. Ranges such as 35-40 work too. Stop the run before changing; colour filters still apply.").addText((t) => {
    var _a, _b;
    return t.setValue(((_a = s.scrollStartSequence) == null ? void 0 : _a.length) ? s.scrollStartSequence.join(",") : String((_b = s.scrollStartNumber) != null ? _b : 1)).onChange(async (v) => {
      const numbers = parseQuestionSelection(v);
      t.inputEl.setCustomValidity(numbers ? "" : "Enter a positive question number, comma list, or range.");
      t.inputEl.setAttribute("aria-invalid", String(!numbers));
      if (!numbers)
        return;
      s.scrollStartNumber = clampStartNumber(numbers[0]);
      s.scrollStartSequence = numbers.length > 1 ? numbers : [];
      await host.saveSettings();
    });
  });
  const practice = new import_obsidian11.Setting(containerEl).setName("Practice questions");
  for (const [mode, label2] of [["all", "All"], ["odd", "Odd"], ["even", "Even"]]) {
    practice.addButton((b) => {
      var _a;
      b.setButtonText(label2);
      b.buttonEl.setAttribute("aria-pressed", String(((_a = s.scrollMode) != null ? _a : "all") === mode));
      b.onClick(async () => {
        s.scrollMode = mode;
        await host.saveSettings();
        practice.controlEl.querySelectorAll("button").forEach((el2) => el2.setAttribute("aria-pressed", String(el2.textContent === label2)));
      });
    });
  }
  const row = new import_obsidian11.Setting(containerEl).setName("Think seconds").setDesc(
    `Currently ${formatDwell(clampThinkSeconds(s.scrollThinkSeconds))}. Per-toggle override: put \u{1F914}20s or ?30s in the question title. Per-note override: add "think: 20s" to the note's frontmatter. Tap the question to reveal early.`
  );
  addSecondsPicker(row, {
    sliderMin: Math.max(1, THINK_SECONDS_MIN),
    sliderMax: 60,
    max: THINK_SECONDS_MAX,
    get: () => clampThinkSeconds(s.scrollThinkSeconds),
    clamp: clampThinkSeconds,
    save: async (v) => {
      s.scrollThinkSeconds = v;
      await host.saveSettings();
    }
  });
  const preview = new import_obsidian11.Setting(containerEl).setName("Preview the countdown").setDesc("Plays the selected think window here, with your countdown face.");
  const badge = preview.controlEl.createSpan({ cls: "ntt-think-preview", text: "\u2014" });
  let stop = null;
  preview.addButton(
    (b) => b.setButtonText("Play").onClick(() => {
      var _a;
      stop == null ? void 0 : stop();
      stop = playCountdownPreview(badge, s.scrollThinkSeconds, (_a = s.scrollThinkIcon) != null ? _a : "\u{1F914}");
    })
  );
  new import_obsidian11.Setting(containerEl).setName("Countdown icon").setDesc("Any emoji or text (\u{1F914}, \u{1F4AD}, Think\u2026), or an image path/URL ending in .png, .gif, .svg or .webp.").addText(
    (t) => {
      var _a;
      return t.setPlaceholder("\u{1F914}").setValue((_a = s.scrollThinkIcon) != null ? _a : "\u{1F914}").onChange(async (v) => {
        s.scrollThinkIcon = v.trim() || "\u{1F914}";
        await host.saveSettings();
      });
    }
  );
  new import_obsidian11.Setting(containerEl).setName("Distraction-free mode").setDesc(
    "Hide the status bar, view header and mobile toolbar during the think countdown and the rest of the run, so opening an answer never makes the screen blink."
  ).addToggle(
    (tg) => tg.setValue(s.scrollFocusChrome).onChange(async (v) => {
      s.scrollFocusChrome = v;
      await host.saveSettings();
    })
  );
  new import_obsidian11.Setting(containerEl).setName("Reduced motion").setDesc("Countdown and answer reveal become instant \u2014 no fades, no transitions.").addToggle(
    (tg) => tg.setValue(s.scrollReducedMotion).onChange(async (v) => {
      s.scrollReducedMotion = v;
      await host.saveSettings();
    })
  );
  new import_obsidian11.Setting(containerEl).setName("Timing debug overlay").setDesc("Log the exact toggle-open, countdown-start and answer-release timestamps on screen.").addToggle(
    (tg) => tg.setValue(s.scrollTimingDebug).onChange(async (v) => {
      s.scrollTimingDebug = v;
      await host.saveSettings();
    })
  );
}

// src/research/settings.ts
var import_obsidian12 = require("obsidian");

// src/research/cache.ts
var RESEARCH_CACHE_TTL_MS = 15 * 60 * 1e3;
var RESEARCH_CACHE_MAX = 60;
function cacheKey(op, body) {
  return `${op}:${stableStringify(body)}`;
}
function stableStringify(value) {
  var _a;
  if (value === null || typeof value !== "object")
    return (_a = JSON.stringify(value)) != null ? _a : "null";
  if (Array.isArray(value))
    return `[${value.map(stableStringify).join(",")}]`;
  const obj = value;
  const keys = Object.keys(obj).filter((k) => obj[k] !== void 0).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}
var ResearchCache = class {
  constructor(ttlMs = RESEARCH_CACHE_TTL_MS, max = RESEARCH_CACHE_MAX, now = () => Date.now()) {
    this.ttlMs = ttlMs;
    this.max = max;
    this.now = now;
    this.entries = /* @__PURE__ */ new Map();
  }
  get(key) {
    const hit = this.entries.get(key);
    if (!hit)
      return void 0;
    if (hit.expiresAt <= this.now()) {
      this.entries.delete(key);
      return void 0;
    }
    this.entries.delete(key);
    this.entries.set(key, hit);
    return hit.value;
  }
  set(key, value) {
    this.entries.delete(key);
    this.entries.set(key, { value, expiresAt: this.now() + this.ttlMs });
    while (this.entries.size > this.max) {
      const oldest = this.entries.keys().next().value;
      if (oldest === void 0)
        break;
      this.entries.delete(oldest);
    }
  }
  clear() {
    this.entries.clear();
  }
  get size() {
    return this.entries.size;
  }
};

// src/research/client.ts
var ResearchError = class extends Error {
  constructor(code, message, status = 0, retryAfterSec = null) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryAfterSec = retryAfterSec;
    this.name = "ResearchError";
  }
};
var PLUGIN_KEY_PATTERN = /^ntr_[A-Za-z0-9_-]{16,}$/;
function isPlainHttpRemote(url) {
  if (!/^http:\/\//i.test(url))
    return false;
  try {
    const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
    if (host === "localhost" || host === "::1" || host.endsWith(".local") || host.endsWith(".localhost"))
      return false;
    if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host))
      return false;
    return true;
  } catch (e) {
    return true;
  }
}
function normalizeBridgeUrl(raw) {
  let s = raw.trim();
  if (!s)
    return "";
  if (!/^https?:\/\//i.test(s))
    s = `https://${s}`;
  try {
    const u = new URL(s);
    return `${u.protocol}//${u.host}`;
  } catch (e) {
    return s.replace(/\/+$/, "");
  }
}
function bridgeConfigured(settings) {
  return normalizeBridgeUrl(settings.researchBridgeUrl).length > 0 && settings.researchPluginKey.trim().length > 0;
}
function describeError(err) {
  if (err instanceof ResearchError) {
    switch (err.code) {
      case "not_configured":
        return "Research is not set up yet \u2014 add the bridge URL and plugin key in Settings \u2192 Notion Toggle \u2192 Web research.";
      case "unauthorized":
        return "The plugin key was rejected. Create a new key in the research dashboard and paste it in settings.";
      case "rate_limited":
        return err.retryAfterSec ? `Too many requests \u2014 try again in ${err.retryAfterSec}s.` : "Too many requests \u2014 wait a moment and try again.";
      case "payment_required":
        return "The research workspace is out of credits. Top up in the dashboard, then try again.";
      case "network":
        return `Could not reach the research bridge: ${err.message}`;
      case "timeout":
        return err.message;
      default:
        return err.message;
    }
  }
  return err instanceof Error ? err.message : String(err);
}
var DEFAULT_TIMEOUTS_MS = Object.freeze({
  health: 15e3,
  search: 75e3,
  perplexity: 75e3,
  extract: 9e4,
  answer: 3e5,
  factcheck: 3e5,
  recall: 36e4,
  tasks: 3e4
});
function timeoutMessage(op, ms3) {
  const secs = Math.round(ms3 / 1e3);
  const what = {
    health: "The bridge health check",
    search: "Web search",
    perplexity: "Perplexity search",
    extract: "Reading the page",
    answer: "The researched answer",
    factcheck: "Fact-checking",
    recall: "Recall card generation",
    tasks: "Deep research status"
  };
  return `${what[op]} timed out after ${secs}s. Check the connection, then try again \u2014 or ask a narrower question.`;
}
var ResearchClient = class {
  constructor(opts) {
    var _a, _b, _c, _d, _e;
    this.base = normalizeBridgeUrl(opts.bridgeUrl);
    this.key = opts.pluginKey.trim();
    this.transport = opts.transport;
    this.cache = (_a = opts.cache) != null ? _a : null;
    this.clientVersion = (_b = opts.clientVersion) != null ? _b : "obsidian-notion-toggle";
    this.timeouts = { ...DEFAULT_TIMEOUTS_MS, ...(_c = opts.timeoutsMs) != null ? _c : {} };
    this.schedule = (_d = opts.setTimeout) != null ? _d : (fn, ms3) => setTimeout(fn, ms3);
    this.cancel = (_e = opts.clearTimeout) != null ? _e : (h) => clearTimeout(h);
  }
  /** The ceiling this client applies to `op` (ms). */
  timeoutFor(op) {
    return this.timeouts[op];
  }
  get configured() {
    return this.base.length > 0 && this.key.length > 0;
  }
  endpoint(path) {
    return `${this.base}/api/public/research${path.startsWith("/") ? path : `/${path}`}`;
  }
  health() {
    return this.request("health", "GET", "/health");
  }
  search(req) {
    return this.cached("search", req, () => this.request("search", "POST", "/search", req));
  }
  perplexity(req) {
    return this.cached("perplexity", req, () => this.request("perplexity", "POST", "/perplexity", req));
  }
  extract(req) {
    return this.cached(
      "extract",
      req,
      () => this.request("extract", "POST", "/extract", req)
    );
  }
  answer(req) {
    return this.request("answer", "POST", "/answer", req);
  }
  factCheck(req) {
    return this.request("factcheck", "POST", "/factcheck", req);
  }
  recall(req) {
    return this.request("recall", "POST", "/recall", req);
  }
  createTask(req) {
    return this.request("tasks", "POST", "/tasks", req);
  }
  pollTask(runId) {
    return this.request("tasks", "GET", `/tasks/${encodeURIComponent(runId)}`);
  }
  listTasks(opts = {}) {
    const params = new URLSearchParams();
    if (opts.limit)
      params.set("limit", String(opts.limit));
    if (opts.includeResult)
      params.set("include", "result");
    const qs = params.toString();
    return this.request("tasks", "GET", `/tasks${qs ? `?${qs}` : ""}`);
  }
  async cached(op, body, run) {
    if (!this.cache)
      return run();
    const key = cacheKey(op, body);
    const hit = this.cache.get(key);
    if (hit)
      return { ...hit, cached: true };
    const fresh = await run();
    this.cache.set(key, fresh);
    return fresh;
  }
  async request(op, method, path, body) {
    var _a, _b, _c, _d, _e, _f;
    if (!this.configured)
      throw new ResearchError("not_configured", "Research bridge is not configured");
    let res;
    try {
      res = await this.withTimeout(op, this.transport({
        url: this.endpoint(path),
        method,
        headers: {
          Authorization: `Bearer ${this.key}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Client": this.clientVersion
        },
        body: body === void 0 ? void 0 : JSON.stringify(body)
      }));
    } catch (err) {
      if (err instanceof ResearchError)
        throw err;
      throw new ResearchError("network", err instanceof Error ? err.message : String(err));
    }
    const parsed = parseJson(res.text);
    if (res.status >= 200 && res.status < 300) {
      if (parsed === void 0)
        throw new ResearchError("internal", "The bridge returned an unreadable answer", res.status);
      return parsed;
    }
    const errBody = parsed;
    const code = (_b = (_a = errBody == null ? void 0 : errBody.error) == null ? void 0 : _a.code) != null ? _b : codeForStatus(res.status);
    const message = (_d = (_c = errBody == null ? void 0 : errBody.error) == null ? void 0 : _c.message) != null ? _d : `Bridge request failed (${res.status})`;
    throw new ResearchError(code, message, res.status, (_f = (_e = errBody == null ? void 0 : errBody.error) == null ? void 0 : _e.retryAfterSec) != null ? _f : null);
  }
  /** Race `work` against the op's ceiling; a loss becomes a `timeout` ResearchError (status 0 — nothing came back). */
  withTimeout(op, work) {
    const ms3 = this.timeoutFor(op);
    if (!(ms3 > 0) || !Number.isFinite(ms3))
      return work;
    return new Promise((resolve, reject) => {
      let settled = false;
      const handle = this.schedule(() => {
        if (settled)
          return;
        settled = true;
        reject(new ResearchError("timeout", timeoutMessage(op, ms3), 0));
      }, ms3);
      work.then(
        (value) => {
          if (settled)
            return;
          settled = true;
          this.cancel(handle);
          resolve(value);
        },
        (err) => {
          if (settled)
            return;
          settled = true;
          this.cancel(handle);
          reject(err);
        }
      );
    });
  }
};
function parseJson(text) {
  if (!text)
    return void 0;
  try {
    return JSON.parse(text);
  } catch (e) {
    return void 0;
  }
}
function codeForStatus(status) {
  if (status === 401 || status === 403)
    return "unauthorized";
  if (status === 400 || status === 422)
    return "invalid_request";
  if (status === 402)
    return "payment_required";
  if (status === 404)
    return "not_found";
  if (status === 429)
    return "rate_limited";
  if (status === 502 || status === 503 || status === 504)
    return "provider_error";
  return "internal";
}
var URL_RE = /https?:\/\/[^\s<>()\]"'`]+/g;
function extractUrls(text) {
  var _a;
  const out = [];
  for (const m of (_a = text.match(URL_RE)) != null ? _a : []) {
    const cleaned = m.replace(/[.,;:!?)]+$/, "");
    if (!out.includes(cleaned))
      out.push(cleaned);
  }
  return out.slice(0, 20);
}
function stripFrontmatter(text) {
  return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}
function clipForRecall(text, max = 6e4) {
  const t = stripFrontmatter(text).trim();
  if (t.length <= max)
    return t;
  const cut = t.lastIndexOf("\n\n", max);
  return t.slice(0, cut > max * 0.6 ? cut : max);
}

// src/research/types.ts
var DEFAULT_RESEARCH_SETTINGS = {
  researchBridgeUrl: "",
  researchPluginKey: "",
  researchSearchMode: "fast",
  researchEffort: "low",
  researchRecallCount: 8,
  researchRecallStyle: "qa",
  researchInsertStyle: "toggle",
  researchInsertTarget: "cursor",
  researchIncludeSources: true,
  researchCache: true,
  researchDefaultPreset: "report",
  researchRuns: [],
  researchLanguage: ""
};
var SEARCH_MODE_LABELS = {
  turbo: "Turbo \u2014 fastest",
  fast: "Fast \u2014 under a second (default)",
  basic: "Basic \u2014 richer excerpts",
  advanced: "Advanced \u2014 deepest, ~3 s"
};
var EFFORT_LABELS = {
  low: "Low \u2014 quick lookup",
  medium: "Medium \u2014 balanced",
  high: "High \u2014 deep, slower"
};
var RECALL_STYLE_LABELS = {
  qa: "Question \u2192 answer",
  mcq: "Multiple choice",
  cloze: "Fill in the blank"
};
var PRESET_LABELS = {
  report: "Research report",
  key_facts: "Key facts",
  compare: "Compare options",
  timeline: "Timeline",
  literature: "Literature summary"
};
var PRESET_DEFAULT_PROCESSOR = {
  report: "core",
  key_facts: "base",
  compare: "core",
  timeline: "base",
  literature: "pro"
};
var PROCESSOR_LABELS = {
  lite: "Lite \u2014 ~10\u201340 s",
  base: "Base \u2014 ~15\u2013100 s",
  core: "Core \u2014 ~1\u20135 min",
  pro: "Pro \u2014 ~2\u201310 min"
};
var VERDICT_LABELS = {
  supported: "Supported",
  partially_supported: "Partially supported",
  contradicted: "Contradicted",
  unverifiable: "Unverifiable"
};
var VERDICT_CALLOUT = {
  supported: "success",
  partially_supported: "warning",
  contradicted: "danger",
  unverifiable: "question"
};

// src/research/settings.ts
function renderResearchSettings(containerEl, host) {
  const s = host.settings;
  new import_obsidian12.Setting(containerEl).setName("Web research (v1.7.0)").setHeading();
  containerEl.createDiv({
    cls: "setting-item-description ntt-research-hint",
    text: "Ask the web, fact-check, search and turn any text into recall toggles \u2014 powered by Parallel and Perplexity through your own research bridge. Create a plugin key in the bridge dashboard, paste both values here, then press Test."
  });
  new import_obsidian12.Setting(containerEl).setName("Bridge URL").setDesc("The address of your research dashboard, e.g. https://your-bridge.lovable.app").addText((txt) => {
    txt.inputEl.type = "url";
    txt.inputEl.addClass("ntt-research-wide");
    txt.setPlaceholder("https://\u2026").setValue(s.researchBridgeUrl);
    txt.inputEl.addEventListener("change", async () => {
      s.researchBridgeUrl = normalizeBridgeUrl(txt.getValue());
      txt.setValue(s.researchBridgeUrl);
      await host.saveSettings();
      if (isPlainHttpRemote(s.researchBridgeUrl))
        new import_obsidian12.Notice("This address uses plain http, so the plugin key travels unencrypted. Use https unless this is a local test server.", 8e3);
    });
  });
  new import_obsidian12.Setting(containerEl).setName("Plugin key").setDesc("Starts with ntr_. Dashboard \u2192 Keys \u2192 New key. Revoke it there any time.").addText((txt) => {
    txt.inputEl.type = "password";
    txt.inputEl.autocomplete = "off";
    txt.inputEl.addClass("ntt-research-wide");
    txt.setPlaceholder("ntr_\u2026").setValue(s.researchPluginKey);
    txt.inputEl.addEventListener("change", async () => {
      const v = txt.getValue().trim();
      s.researchPluginKey = v;
      await host.saveSettings();
      if (v && !PLUGIN_KEY_PATTERN.test(v))
        new import_obsidian12.Notice("That does not look like a plugin key (ntr_\u2026). Saved anyway \u2014 press Test to check.");
    });
  }).addExtraButton(
    (btn) => btn.setIcon("eye").setTooltip("Show / hide").onClick(() => {
      const input = containerEl.querySelector('input[placeholder="ntr_\u2026"]');
      if (input)
        input.type = input.type === "password" ? "text" : "password";
    })
  );
  const status = new import_obsidian12.Setting(containerEl).setName("Connection").setDesc(host.research.configured ? "Press Test to check the key and the providers." : "Add the URL and key above first.");
  status.addButton(
    (btn) => btn.setButtonText("Test").setCta().onClick(async () => {
      btn.setDisabled(true).setButtonText("Testing\u2026");
      try {
        const h = await host.research.client().health();
        const providers = [h.providers.parallel ? "Parallel \u2713" : "Parallel \u2717", h.providers.perplexity ? "Perplexity \u2713" : "Perplexity \u2717", h.providers.ai ? "AI \u2713" : "AI \u2717"];
        status.setDesc(
          h.key ? `Connected as key \u201C${h.key.name}\u201D (${h.key.prefix}\u2026). ${providers.join(" \xB7 ")}. Bridge v${h.version}.` : `Bridge reachable (v${h.version}) but the key was not recognised. ${providers.join(" \xB7 ")}.`
        );
        new import_obsidian12.Notice(h.key ? "Research bridge connected" : "Bridge reachable \u2014 check the plugin key", 5e3);
      } catch (err) {
        status.setDesc(describeError(err));
        new import_obsidian12.Notice(describeError(err), 8e3);
      } finally {
        btn.setDisabled(false).setButtonText("Test");
      }
    })
  );
  status.addExtraButton(
    (btn) => btn.setIcon("external-link").setTooltip("Open the dashboard").onClick(() => {
      const url = normalizeBridgeUrl(s.researchBridgeUrl);
      if (!url) {
        new import_obsidian12.Notice("Add the bridge URL first.");
        return;
      }
      window.open(`${url}/dashboard`, "_blank");
    })
  );
  new import_obsidian12.Setting(containerEl).setName("Insert as").setDesc("Toggle = a collapsible question toggle in your usual style. Markdown = plain text, no toggle.").addDropdown((dd) => {
    dd.addOption("toggle", "Toggle (recommended)").addOption("markdown", "Plain markdown");
    dd.setValue(s.researchInsertStyle).onChange(async (v) => {
      s.researchInsertStyle = v;
      await host.saveSettings();
    });
  });
  new import_obsidian12.Setting(containerEl).setName("Insert where").setDesc("Below the cursor line, or at the end of the note.").addDropdown((dd) => {
    dd.addOption("cursor", "Below the cursor").addOption("end", "End of the note");
    dd.setValue(s.researchInsertTarget).onChange(async (v) => {
      s.researchInsertTarget = v;
      await host.saveSettings();
    });
  });
  new import_obsidian12.Setting(containerEl).setName("Sources list").setDesc("Append a numbered Sources list under answers, fact-checks and recall sets.").addToggle(
    (tg) => tg.setValue(s.researchIncludeSources).onChange(async (v) => {
      s.researchIncludeSources = v;
      await host.saveSettings();
    })
  );
  new import_obsidian12.Setting(containerEl).setName("Search mode").setDesc("Default for \u201CWeb search\u201D. Fast is right for almost everything.").addDropdown((dd) => {
    for (const [id, label2] of Object.entries(SEARCH_MODE_LABELS))
      dd.addOption(id, label2);
    dd.setValue(s.researchSearchMode).onChange(async (v) => {
      s.researchSearchMode = v;
      await host.saveSettings();
    });
  });
  new import_obsidian12.Setting(containerEl).setName("Answer effort").setDesc("Default for \u201CAsk the web\u201D and fact-checks.").addDropdown((dd) => {
    for (const [id, label2] of Object.entries(EFFORT_LABELS))
      dd.addOption(id, label2);
    dd.setValue(s.researchEffort).onChange(async (v) => {
      s.researchEffort = v;
      await host.saveSettings();
    });
  });
  new import_obsidian12.Setting(containerEl).setName("Recall toggles per request").setDesc("How many question toggles \u201CRecall toggles\u201D generates (3\u201320).").addSlider((sl) => {
    sl.setLimits(3, 20, 1).setDynamicTooltip().setValue(s.researchRecallCount).onChange(async (v) => {
      s.researchRecallCount = v;
      await host.saveSettings();
    });
  });
  new import_obsidian12.Setting(containerEl).setName("Recall style").setDesc("Q&A toggles, multiple choice with an Answer line, or fill-in-the-blank.").addDropdown((dd) => {
    for (const [id, label2] of Object.entries(RECALL_STYLE_LABELS))
      dd.addOption(id, label2);
    dd.setValue(s.researchRecallStyle).onChange(async (v) => {
      s.researchRecallStyle = v;
      await host.saveSettings();
    });
  });
  new import_obsidian12.Setting(containerEl).setName("Answer language").setDesc("Leave empty to match the question. e.g. Hindi, Hinglish, English.").addText((txt) => {
    txt.setPlaceholder("auto").setValue(s.researchLanguage);
    txt.inputEl.addEventListener("change", async () => {
      s.researchLanguage = txt.getValue().trim().slice(0, 40);
      await host.saveSettings();
    });
  });
  new import_obsidian12.Setting(containerEl).setName("Deep research default shape").setDesc("Preselected in the deep-research dialog.").addDropdown((dd) => {
    for (const [id, label2] of Object.entries(PRESET_LABELS))
      dd.addOption(id, label2);
    dd.setValue(s.researchDefaultPreset).onChange(async (v) => {
      s.researchDefaultPreset = v;
      await host.saveSettings();
    });
  });
  new import_obsidian12.Setting(containerEl).setName("On-device cache").setDesc("Repeat searches within 15 minutes are answered instantly without using credits.").addToggle(
    (tg) => tg.setValue(s.researchCache).onChange(async (v) => {
      s.researchCache = v;
      if (!v)
        host.research.clearCache();
      await host.saveSettings();
    })
  ).addExtraButton(
    (btn) => btn.setIcon("trash").setTooltip("Clear cache now").onClick(() => {
      host.research.clearCache();
      new import_obsidian12.Notice("Research cache cleared");
    })
  );
  const active = s.researchRuns.filter((r) => r.status === "queued" || r.status === "running").length;
  const ready = s.researchRuns.filter((r) => r.status === "completed" && !r.consumed).length;
  new import_obsidian12.Setting(containerEl).setName("Background runs").setDesc(`${active} running \xB7 ${ready} ready to insert \xB7 ${s.researchRuns.length} remembered (max 20).`).addButton(
    (btn) => btn.setButtonText("Forget finished").onClick(async () => {
      s.researchRuns = s.researchRuns.filter((r) => r.status === "queued" || r.status === "running");
      await host.saveSettings();
      new import_obsidian12.Notice("Finished runs forgotten");
    })
  );
}

// src/voice/settings.ts
var import_obsidian15 = require("obsidian");

// src/voice/wire.ts
var import_obsidian14 = require("obsidian");

// src/voice/bar.ts
var import_obsidian13 = require("obsidian");
var BARS = 56;
var VoiceBar = class {
  constructor(actions, startedAt, look) {
    this.actions = actions;
    this.startedAt = startedAt;
    this.look = look;
    this.bars = [];
    this.levels = new Array(BARS).fill(0);
    this.shown = "";
    this.pausedMs = 0;
    this.pausedAt = 0;
    this.lift = 0;
    this.el = document.body.createDiv({ cls: "ntt-voice-bar", attr: { role: "region", "aria-label": "Voice mode" } });
    const top = this.el.createDiv({ cls: "ntt-voice-top" });
    this.timeEl = top.createSpan({ cls: "ntt-voice-time", text: "0:00" });
    this.statusEl = top.createSpan({ cls: "ntt-voice-status", text: "Listening\u2026" });
    this.textEl = this.el.createDiv({ cls: "ntt-voice-text", attr: { "aria-live": "polite" } });
    this.textEl.setText("Bolna shuru kijiye\u2026 text yahan dikhega");
    this.textEl.addClass("is-empty");
    this.wave = this.el.createDiv({ cls: "ntt-voice-wave" });
    for (let i = 0; i < BARS; i++)
      this.bars.push(this.wave.createDiv({ cls: "ntt-voice-b" }));
    const row = this.el.createDiv({ cls: "ntt-voice-row" });
    const cancel = row.createEl("button", { cls: "ntt-voice-btn ntt-voice-cancel", attr: { "aria-label": "Discard recording" } });
    (0, import_obsidian13.setIcon)(cancel, "x");
    this.pauseBtn = row.createEl("button", { cls: "ntt-voice-btn ntt-voice-pause", attr: { "aria-label": "Pause" } });
    (0, import_obsidian13.setIcon)(this.pauseBtn, "pause");
    const done = row.createEl("button", { cls: "ntt-voice-btn ntt-voice-done", attr: { "aria-label": "Finish and write" } });
    (0, import_obsidian13.setIcon)(done, "check");
    cancel.onclick = () => this.actions.cancel();
    done.onclick = () => this.actions.done();
    this.pauseBtn.onclick = () => this.actions.togglePause();
    this.timer = window.setInterval(() => this.tick(), 250);
    if (look) {
      this.el.toggleClass("is-compact", look.style === "compact");
      this.el.toggleClass("is-accent", look.wave === "accent");
      this.setLift(look.lift);
      this.enableDrag();
    }
  }
  setLift(px3) {
    const max = Math.max(0, window.innerHeight - this.el.offsetHeight - 120);
    this.lift = Math.round(Math.min(max, Math.max(-60, px3)));
    this.el.style.setProperty("--ntt-voice-lift", `${this.lift}px`);
  }
  /** v1.9.4 — long-press the card (not a button), then slide up or down. */
  enableDrag() {
    let timer = 0;
    let startY = 0;
    let startLift = 0;
    let dragging = false;
    const end = () => {
      var _a;
      window.clearTimeout(timer);
      if (dragging) {
        dragging = false;
        this.el.removeClass("is-dragging");
        (_a = this.look) == null ? void 0 : _a.onMoved(this.lift);
      }
    };
    this.el.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button"))
        return;
      startY = e.clientY;
      startLift = this.lift;
      timer = window.setTimeout(() => {
        var _a;
        dragging = true;
        this.el.addClass("is-dragging");
        try {
          this.el.setPointerCapture(e.pointerId);
        } catch (e2) {
        }
        (_a = navigator.vibrate) == null ? void 0 : _a.call(navigator, 15);
      }, 400);
    });
    this.el.addEventListener("pointermove", (e) => {
      if (!dragging) {
        if (Math.abs(e.clientY - startY) > 10)
          window.clearTimeout(timer);
        return;
      }
      e.preventDefault();
      this.setLift(startLift + (startY - e.clientY));
    });
    this.el.addEventListener("pointerup", end);
    this.el.addEventListener("pointercancel", end);
  }
  tick() {
    const now = this.pausedAt || Date.now();
    const s = Math.max(0, Math.floor((now - this.startedAt - this.pausedMs) / 1e3));
    this.timeEl.setText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
  }
  /** v1.9.3 — Lovable-style wave: newest sound in the centre, spreading out
   *  to both sides, tall in the middle and tapering to dots at the edges. */
  level(l) {
    const v = Math.min(1, Math.sqrt(l * 12));
    this.levels.unshift(v);
    this.levels.pop();
    const mid = (BARS - 1) / 2;
    for (let i = 0; i < BARS; i++) {
      const d = Math.abs(i - mid);
      const taper = Math.cos(d / (mid + 1) * (Math.PI / 2));
      const h = this.levels[Math.floor(d)] * taper;
      this.bars[i].style.transform = `scaleY(${0.1 + h * 0.9})`;
    }
  }
  setPaused(p) {
    if (p)
      this.pausedAt = Date.now();
    else if (this.pausedAt) {
      this.pausedMs += Date.now() - this.pausedAt;
      this.pausedAt = 0;
    }
    this.el.toggleClass("is-paused", p);
    (0, import_obsidian13.setIcon)(this.pauseBtn, p ? "mic" : "pause");
    this.pauseBtn.setAttr("aria-label", p ? "Resume" : "Pause");
    this.status(p ? "Paused" : "Listening\u2026");
  }
  status(text) {
    this.statusEl.setText(text);
  }
  /** Live transcript box: shows what has been written so far (last ~400 chars). */
  transcript(piece) {
    this.shown = (this.shown + piece).slice(-400);
    this.textEl.removeClass("is-empty");
    this.textEl.setText(this.shown.trimStart());
    this.textEl.scrollTop = this.textEl.scrollHeight;
  }
  finishing() {
    this.el.addClass("is-finishing");
    this.status("Writing\u2026");
  }
  destroy() {
    window.clearInterval(this.timer);
    this.el.remove();
  }
};

// src/voice/client.ts
var DEFAULT_VOICE_ENDPOINT = "https://project--c35eb88f-50bf-4da0-b80f-c79f43c5b539.lovable.app/api/public/transcribe";
var OLD_VOICE_ENDPOINTS = ["https://notion-toggle-voice.lovable.app/api/public/transcribe"];
function upgradeVoiceEndpoint(current) {
  const v = typeof current === "string" ? current.trim().replace(/\/+$/, "") : "";
  if (!v || OLD_VOICE_ENDPOINTS.includes(v))
    return DEFAULT_VOICE_ENDPOINT;
  return v;
}
var DEFAULT_VOICE_SETTINGS = {
  voiceEndpoint: DEFAULT_VOICE_ENDPOINT,
  voiceKey: "",
  voiceLanguages: "hi,en",
  voiceScript: "roman",
  voiceKeywords: "",
  voiceFab: true,
  voiceBarLift: 0,
  voiceBarStyle: "full",
  voiceBarWave: "muted",
  voiceKeepAwake: true,
  voiceAccuracy: "accurate",
  voiceRescueFolder: "Voice recordings",
  voiceUsageDay: "",
  voiceUsageSec: 0,
  voicePending: [],
  voiceAutoLink: true,
  voiceTermLink: false,
  voicePhraseLink: false,
  voiceTermMinLen: 7,
  voiceTermMaxNotes: 0
};
var VOICE_REQUEST_TIMEOUT_MS = 45e3;
function withTimeout(transport, ms3 = VOICE_REQUEST_TIMEOUT_MS) {
  return (req) => {
    let timer;
    const late = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`timed out after ${Math.round(ms3 / 1e3)} s`)), ms3);
    });
    return Promise.race([transport(req), late]).finally(() => clearTimeout(timer));
  };
}
var VoiceError = class extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
    this.name = "VoiceError";
  }
  get retryable() {
    return this.status === 0 || this.status === 429 || this.status >= 500;
  }
};
function friendlyError(status, msg) {
  if (status === 402)
    return "Lovable workspace ke AI credits khatam ho gaye. Credits add karein \u2014 audio save kar diya gaya hai, baad me apne aap likh diya jayega.";
  if (status === 429)
    return "Abhi bahut zyada requests ho gayi. Thodi der me apne aap dobara try hoga.";
  if (status === 401)
    return "Voice key galat hai. Settings \u2192 Voice mode me sahi key daalein.";
  if (status === 0)
    return "Internet nahi hai. Audio save ho gaya \u2014 net aate hi apne aap likh diya jayega.";
  return msg;
}
async function checkServer(transport, s) {
  var _a, _b;
  let res;
  try {
    res = await transport({ url: s.voiceEndpoint.trim(), method: "GET", headers: { "x-voice-key": s.voiceKey.trim() } });
  } catch (e) {
    return { ok: false, text: `Server tak nahi pahunche (${e.message || "network"})` };
  }
  let d = {};
  try {
    d = JSON.parse(res.text);
  } catch (e) {
  }
  if (d.ai === "ok")
    return { ok: true, text: "Server AI ready" };
  if ((_a = d.ai) == null ? void 0 : _a.startsWith("not_checked"))
    return { ok: false, text: "Server ne voice key nahi maani \u2014 Settings me sahi key daalein" };
  if (d.problem === "no_credits")
    return { ok: false, text: "Server AI: Lovable credits khatam" };
  if (d.problem === "ai_key_broken" || d.problem === "missing_secret")
    return { ok: false, text: 'Server ki AI key band hai (workspace move?) \u2014 Lovable me bhejiye: "Voice health check karke fix karo"' };
  if (typeof d.ok !== "boolean")
    return { ok: true, text: `Server reachable (${res.status}), health check not available` };
  return { ok: false, text: `Server AI problem (${(_b = d.problem) != null ? _b : res.status})` };
}
function isUndoCommand(text) {
  return /^(pichh?la|last|aakhri)\s+(wala\s+)?(mitao|hatao|delete\s*karo|delete|undo|remove)[.!।]?$/i.test(text.trim());
}
function wavSeconds(wav, rate = 16e3) {
  return Math.max(0, (wav.byteLength - 44) / (rate * 2));
}
function buildContext(title, before) {
  const tail = before.replace(/\s+/g, " ").trim().slice(-200);
  return [title ? `Note title: ${title}.` : "", tail ? `Text just before: "${tail}"` : ""].filter(Boolean).join(" ");
}
function buildPrompt(s, context = "") {
  const parts = [
    "Dictated personal notes for Obsidian. Write clean, punctuated sentences.",
    s.voiceScript === "roman" ? "Write Hindi words in Roman (Latin) letters as Hinglish, e.g. 'aaj ki meeting mein humne baat ki'. Keep English words in English." : "Write each language in its own script."
  ];
  if (s.voiceKeywords.trim())
    parts.push(`Words that may appear: ${s.voiceKeywords.trim()}.`);
  if (context)
    parts.push(context);
  return parts.join(" ");
}
function buildMultipart(fields, wav) {
  const boundary = "----ntvoice" + Math.random().toString(16).slice(2);
  const enc = new TextEncoder();
  const parts = [];
  for (const [k, v] of Object.entries(fields)) {
    if (!v)
      continue;
    parts.push(enc.encode(`--${boundary}\r
Content-Disposition: form-data; name="${k}"\r
\r
${v}\r
`));
  }
  parts.push(enc.encode(`--${boundary}\r
Content-Disposition: form-data; name="file"; filename="speech.wav"\r
Content-Type: audio/wav\r
\r
`));
  parts.push(new Uint8Array(wav));
  parts.push(enc.encode(`\r
--${boundary}--\r
`));
  const len = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return { body: out.buffer, contentType: `multipart/form-data; boundary=${boundary}` };
}
async function transcribe(transport, s, wav, context = "") {
  if (!s.voiceEndpoint.trim() || !s.voiceKey.trim())
    throw new VoiceError("Add the voice key in Settings \u2192 Notion Toggle \u2192 Voice mode.", 401);
  const { body, contentType } = buildMultipart({ prompt: buildPrompt(s, context), languages: s.voiceLanguages, script: s.voiceScript, polish: "1" }, wav);
  let res;
  try {
    res = await transport({ url: s.voiceEndpoint.trim(), method: "POST", headers: { "x-voice-key": s.voiceKey.trim() }, body, contentType });
  } catch (e) {
    throw new VoiceError(`No connection (${e.message || "network"})`, 0);
  }
  let data = {};
  try {
    data = JSON.parse(res.text);
  } catch (e) {
  }
  if (res.status < 200 || res.status >= 300)
    throw new VoiceError(data.error || `Transcription failed (${res.status})`, res.status);
  if (typeof data.text !== "string")
    throw new VoiceError("Voice service returned no transcript. Audio will be saved; try again.", 502);
  const transcript = cleanPiece(data.text);
  if (!transcript)
    throw new VoiceError("No speech text returned. Audio will be saved for retry.", 422);
  return transcript;
}
async function transcribeWithRetry(transport, s, wav, context = "", sleep = (ms3) => new Promise((r) => setTimeout(r, ms3))) {
  let last = null;
  for (let i = 0; i < 3; i++) {
    try {
      return await transcribe(transport, s, wav, context);
    } catch (e) {
      last = e instanceof VoiceError ? e : new VoiceError(String(e));
      if (!last.retryable)
        throw last;
      if (i < 2)
        await sleep(1500 * 2 ** i);
    }
  }
  throw last != null ? last : new VoiceError("Transcription did not complete.", 502);
}
function cleanPiece(text) {
  return text.replace(/\s*(?:\.{2,}|…)\s*$/g, "").replace(/^\s*(?:\.{2,}|…)\s*/g, "").replace(/\s*(?:\.{2,}|…)\s+(?=\p{Ll})/gu, " ").replace(/\s*(?:\.{2,}|…)\s+(?=\p{Lu}|\d)/gu, ". ").trim();
}
function autoLink(text, titles, skip = "") {
  const names = [...new Set(titles.map((t) => t.trim()))].filter((t) => t.length >= 3 && t.toLowerCase() !== skip.toLowerCase()).sort((a, b) => b.length - a.length);
  if (!names.length || !text)
    return text;
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const protect = /\[\[[^\]]*\]\]|`[^`]*`|https?:\/\/\S+/g;
  const parts = [];
  let i = 0;
  for (const m of text.matchAll(protect)) {
    parts.push({ t: text.slice(i, m.index), lock: false }, { t: m[0], lock: true });
    i = m.index + m[0].length;
  }
  parts.push({ t: text.slice(i), lock: false });
  for (const name of names) {
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${esc(name)})(?=$|[^\\p{L}\\p{N}])`, "iu");
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      if (p.lock)
        continue;
      const m = re.exec(p.t);
      if (!m)
        continue;
      const at = m.index + m[1].length;
      const said = m[2];
      const link = said === name ? `[[${name}]]` : `[[${name}|${said}]]`;
      parts.splice(k, 1, { t: p.t.slice(0, at), lock: false }, { t: link, lock: true }, { t: p.t.slice(at + said.length), lock: false });
      break;
    }
  }
  return parts.map((p) => p.t).join("");
}
var COMMON = new Set("because between without through another something everything anything important question answer however actually already problem example different together sometimes tomorrow yesterday morning evening probably remember understand nothing whatever whenever wherever students teacher chapter question questions lekin kyunki isliye matlab jaisa wahan yahan bahut sabse hamesha".split(" "));
function termsOf(body) {
  const out = /* @__PURE__ */ new Set();
  const clean = body.replace(/```[\s\S]*?```|`[^`]*`|\[\[[^\]]*\]\]|https?:\/\/\S+/g, " ");
  for (const m of clean.matchAll(/[\p{L}][\p{L}\p{M}'-]{3,}/gu)) {
    const w = m[0].toLowerCase();
    if (!COMMON.has(w))
      out.add(w);
  }
  return out;
}
function clampTermOpts(minLen, maxNotes) {
  const n = (v, d, lo, hi) => {
    const x = Math.round(Number(v));
    return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d;
  };
  return { minLen: n(minLen, 7, 4, 15), maxNotes: Number(maxNotes) === 0 ? 0 : n(maxNotes, 3, 1, 10) };
}
function autoMaxNotes(noteCount) {
  return noteCount < 100 ? 2 : noteCount <= 1e3 ? 3 : 5;
}
var TERM_PRESETS = {
  balanced: { label: "Balanced (7 letters, auto)", minLen: 7, maxNotes: 0 },
  technical: { label: "Medical / technical (9 letters, auto)", minLen: 9, maxNotes: 0 },
  more: { label: "More links (5 letters, 5 notes)", minLen: 5, maxNotes: 5 },
  fewer: { label: "Fewer links (9 letters, 2 notes)", minLen: 9, maxNotes: 2 }
};
function linkTerms(text, index, skip = "", max = 3, minLen = 7, maxNotes = 3) {
  const protect = /\[\[[^\]]*\]\]|`[^`]*`|https?:\/\/\S+/g;
  const parts = [];
  let i = 0;
  for (const m of text.matchAll(protect)) {
    parts.push({ t: text.slice(i, m.index), lock: false }, { t: m[0], lock: true });
    i = m.index + m[0].length;
  }
  parts.push({ t: text.slice(i), lock: false });
  const seen = /* @__PURE__ */ new Set();
  let made = 0;
  const out = parts.map((p) => {
    if (p.lock)
      return p.t;
    return p.t.replace(/[\p{L}][\p{L}\p{M}'-]{3,}/gu, (w) => {
      var _a;
      const key = w.toLowerCase();
      if ([...w].length < minLen || COMMON.has(key))
        return w;
      if (made >= max || seen.has(key))
        return w;
      const notes = ((_a = index.get(key)) != null ? _a : []).filter((n) => n.toLowerCase() !== skip.toLowerCase());
      if (!notes.length || notes.length > maxNotes)
        return w;
      seen.add(key);
      made++;
      return `[[${notes[0]}|${w}]]`;
    });
  });
  return out.join("");
}
var WORD = /[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu;
var PHRASE_N = 4;
var SAME = { mein: "me", mai: "me", main: "me", mei: "me", nahin: "nahi", nhi: "nahi", hain: "hai", he: "hai", hy: "hai", ko: "ko", kr: "kar", karo: "kar", ki: "ki", kee: "ki", ke: "ke", ka: "ka", aur: "aur", or: "aur", bhi: "bhi", hum: "hum", ham: "hum", wo: "vo", woh: "vo", vah: "vo", ye: "ye", yeh: "ye", yah: "ye" };
var norm = (w) => {
  var _a;
  const l = w.toLowerCase().replace(/’/g, "'");
  return (_a = SAME[l]) != null ? _a : l;
};
function shinglesOf(body) {
  const out = /* @__PURE__ */ new Map();
  let heading = "";
  const clean = body.replace(/^---[\s\S]*?\n---\n/, "").replace(/```[\s\S]*?```/g, "");
  for (const line of clean.split("\n")) {
    const h = /^#{1,6}\s+(.+)$/.exec(line);
    if (h) {
      heading = h[1].replace(/[#|\[\]^]/g, "").trim();
      continue;
    }
    const words = [...line.replace(/\[\[[^\]]*\]\]|`[^`]*`|https?:\/\/\S+/g, " ").matchAll(WORD)].map((m) => norm(m[0]));
    for (let i = 0; i + PHRASE_N <= words.length; i++) {
      const k = words.slice(i, i + PHRASE_N).join(" ");
      if (!out.has(k))
        out.set(k, heading);
    }
  }
  return out;
}
function linkPhrases(text, index, skip = "", max = 2) {
  const locked = [];
  for (const m of text.matchAll(/\[\[[^\]]*\]\]|`[^`]*`|https?:\/\/\S+/g))
    locked.push([m.index, m.index + m[0].length]);
  const words = [...text.matchAll(WORD)].filter((m) => !locked.some(([a, b]) => m.index >= a && m.index < b));
  const low = words.map((m) => norm(m[0]));
  const hits = (i) => {
    var _a;
    return ((_a = index.get(low.slice(i, i + PHRASE_N).join(" "))) != null ? _a : []).filter((h) => h.note.toLowerCase() !== skip.toLowerCase());
  };
  const edits = [];
  for (let i = 0; i + PHRASE_N <= words.length && edits.length < max; ) {
    const first = hits(i);
    const notes = [...new Set(first.map((h) => h.note))];
    if (!notes.length || notes.length > 2) {
      i++;
      continue;
    }
    const target = first[0];
    let j = i;
    while (j + 1 + PHRASE_N <= words.length && hits(j + 1).some((h) => h.note === target.note))
      j++;
    const lastWord = words[j + PHRASE_N - 1];
    const from = words[i].index;
    const to = lastWord.index + lastWord[0].length;
    const said = text.slice(from, to);
    if (/[\n\[\]]/.test(said)) {
      i++;
      continue;
    }
    edits.push({ from, to, link: `[[${target.note}${target.heading ? "#" + target.heading : ""}|${said}]]` });
    i = j + PHRASE_N;
  }
  let out = text;
  for (const e of edits.reverse())
    out = out.slice(0, e.from) + e.link + out.slice(e.to);
  return out;
}

// src/voice/wake.ts
var RESUME_WAIT_MS = 1500;
async function resumeWithin(ctx, ms3) {
  if (ctx.state === "running")
    return true;
  let timer;
  const late = new Promise((r) => {
    timer = setTimeout(r, ms3);
  });
  try {
    await Promise.race([ctx.resume().catch(() => void 0), late]);
  } finally {
    clearTimeout(timer);
  }
  return ctx.state === "running";
}

// src/voice/audio.ts
var TARGET_RATE = 16e3;
function downsample(input, fromRate, toRate = TARGET_RATE) {
  if (fromRate <= toRate)
    return input;
  const ratio = fromRate / toRate;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  let pos = 0;
  for (let i = 0; i < outLen; i++) {
    const next = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let n = 0;
    for (let j = Math.floor(pos); j < next; j++) {
      sum += input[j];
      n++;
    }
    out[i] = n ? sum / n : 0;
    pos = next;
  }
  return out;
}
function concat(chunks) {
  const len = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Float32Array(len);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}
function rms(chunk) {
  if (!chunk.length)
    return 0;
  let s = 0;
  for (let i = 0; i < chunk.length; i++)
    s += chunk[i] * chunk[i];
  return Math.sqrt(s / chunk.length);
}
function normalize(samples) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++)
    peak = Math.max(peak, Math.abs(samples[i]));
  if (peak < 1e-4)
    return samples;
  const gain = Math.min(8, 0.9 / peak);
  if (gain <= 1.05)
    return samples;
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++)
    out[i] = samples[i] * gain;
  return out;
}
function encodeWav(samples, sampleRate) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const tag = (o2, s) => {
    for (let i = 0; i < s.length; i++)
      v.setUint8(o2 + i, s.charCodeAt(i));
  };
  tag(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  tag(36, "data");
  v.setUint32(40, samples.length * 2, true);
  let o = 44;
  for (let i = 0; i < samples.length; i++) {
    const x = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(o, x < 0 ? x * 32768 : x * 32767, true);
    o += 2;
  }
  return buf;
}
function hasSpeech(samples, rate = TARGET_RATE, threshold = 0.012) {
  const win = Math.floor(rate * 0.05);
  let voiced = 0;
  for (let i = 0; i + win <= samples.length; i += win) {
    if (rms(samples.subarray(i, i + win)) > threshold)
      voiced++;
  }
  return voiced * 0.05 >= 0.3;
}
var Segmenter = class {
  constructor(softSec = 3, hardSec = 12, pauseMs = 700, threshold = 0.012) {
    this.softSec = softSec;
    this.hardSec = hardSec;
    this.pauseMs = pauseMs;
    this.threshold = threshold;
    this.quietMs = 0;
    this.floor = 0.01;
  }
  reset() {
    this.quietMs = 0;
  }
  /** Feed one chunk; returns true when the piece should be cut now. */
  push(level, chunkMs, pieceSec) {
    this.floor = level < this.floor ? level : this.floor * 0.995 + level * 5e-3;
    const quiet = level < Math.max(this.threshold, this.floor * 2);
    this.quietMs = quiet ? this.quietMs + chunkMs : 0;
    if (pieceSec >= this.hardSec)
      return true;
    return pieceSec >= this.softSec && this.quietMs >= this.pauseMs;
  }
};
function joinPiece(before, piece) {
  const t = piece.trim();
  if (!t)
    return "";
  if (/^(- |\d+\. |#{1,6} |\||> )/.test(t) && before && !/\n$/.test(before))
    return "\n" + t;
  const last = before.slice(before.lastIndexOf("\n") + 1).trim();
  if (last.startsWith("|") && !t.startsWith("|"))
    return (/\n$/.test(before) ? "\n" : "\n\n") + t;
  if (!before || /[\s\n]$/.test(before))
    return t;
  return " " + t;
}
function splitLong(samples, rate = TARGET_RATE, minSec = 10, maxSec = 20) {
  const out = [];
  const win = Math.max(1, Math.floor(rate * 0.05));
  let start = 0;
  while (samples.length - start > maxSec * rate) {
    let best = start + maxSec * rate;
    let bestLevel = Infinity;
    for (let i = start + minSec * rate; i + win <= start + maxSec * rate; i += win) {
      const l = rms(samples.subarray(i, i + win));
      if (l < bestLevel) {
        bestLevel = l;
        best = i + Math.floor(win / 2);
      }
    }
    out.push([start, best]);
    start = best;
  }
  if (samples.length > start)
    out.push([start, samples.length]);
  return out;
}

// src/voice/recorder.ts
var VoiceRecorder = class {
  /** v1.9.20 — accurate: wait ~6 s and a real pause before sending, so each piece is a full thought. */
  constructor(ev, mode = "accurate") {
    this.ev = ev;
    this.stream = null;
    this.ctx = null;
    this.node = null;
    this.source = null;
    this.chunks = [];
    this.pieceSamples = 0;
    this.paused = false;
    this.startedAt = 0;
    this.seg = mode === "fast" ? new Segmenter(3, 12, 700) : new Segmenter(6, 20, 900);
  }
  /** v1.9.6 — screen turning off: send what was said so far right away. */
  onHidden() {
    if (this.chunks.length)
      this.flush(false);
  }
  /** v1.9.6 — back on screen: wake the audio engine, or re-open the mic if
   *  the phone took it away. Returns true when the mic had to be re-opened. */
  async revive() {
    var _a, _b;
    if (!this.ctx)
      return false;
    const track = (_a = this.stream) == null ? void 0 : _a.getAudioTracks()[0];
    if (track && track.readyState === "live" && this.ctx.state !== "closed") {
      if (this.ctx.state !== "running")
        await resumeWithin(this.ctx, RESUME_WAIT_MS);
      return false;
    }
    const keep = this.startedAt;
    if (this.node)
      this.node.onaudioprocess = null;
    (_b = this.stream) == null ? void 0 : _b.getTracks().forEach((t) => t.stop());
    try {
      await this.ctx.close();
    } catch (e) {
    }
    await this.start();
    this.startedAt = keep;
    return true;
  }
  async start() {
    const md = navigator.mediaDevices;
    if (!(md == null ? void 0 : md.getUserMedia))
      throw new Error("This device does not allow microphone access here.");
    const Ctx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Ctx();
    void this.ctx.resume().catch(() => void 0);
    try {
      this.stream = await md.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
      });
      await resumeWithin(this.ctx, RESUME_WAIT_MS);
      this.source = this.ctx.createMediaStreamSource(this.stream);
      this.node = this.ctx.createScriptProcessor(4096, 1, 1);
      const rate = this.ctx.sampleRate;
      this.node.onaudioprocess = (e) => {
        if (this.paused)
          return;
        const raw = new Float32Array(e.inputBuffer.getChannelData(0));
        const level = rms(raw);
        this.ev.onLevel(level);
        const small = downsample(raw, rate);
        this.chunks.push(small);
        this.pieceSamples += small.length;
        const chunkMs = raw.length / rate * 1e3;
        if (this.seg.push(level, chunkMs, this.pieceSamples / TARGET_RATE))
          this.flush(false);
      };
      this.source.connect(this.node);
      this.node.connect(this.ctx.destination);
      this.startedAt = Date.now();
    } catch (error) {
      await this.stop(false);
      throw error;
    }
  }
  setPaused(p) {
    this.paused = p;
  }
  get isPaused() {
    return this.paused;
  }
  flush(final) {
    const samples = concat(this.chunks);
    this.chunks = [];
    this.pieceSamples = 0;
    this.seg.reset();
    const useful = samples.length > TARGET_RATE * 0.4 && hasSpeech(samples);
    this.ev.onPiece(useful ? encodeWav(normalize(samples), TARGET_RATE) : null, final);
  }
  /** Stop and hand out the last piece (send=false discards it). */
  async stop(send) {
    var _a, _b, _c, _d;
    if (this.node)
      this.node.onaudioprocess = null;
    if (send)
      this.flush(true);
    else
      this.chunks = [];
    (_a = this.stream) == null ? void 0 : _a.getTracks().forEach((t) => t.stop());
    try {
      (_b = this.node) == null ? void 0 : _b.disconnect();
      (_c = this.source) == null ? void 0 : _c.disconnect();
      await ((_d = this.ctx) == null ? void 0 : _d.close());
    } catch (e) {
    }
    this.stream = null;
    this.ctx = null;
    this.node = null;
  }
};

// src/voice/cursor.ts
var CursorAnchor = class {
  constructor(offset) {
    this.offset = offset;
    this.placed = offset;
  }
  /** Call with the editor's current cursor offset before writing. */
  follow(cursor) {
    if (cursor !== this.placed)
      this.offset = cursor;
    return this.offset;
  }
  /** Call after inserting `length` characters at the anchor. */
  wrote(length) {
    this.offset += length;
    this.placed = this.offset;
    return this.offset;
  }
};

// src/voice/session.ts
var DictationSession = class {
  constructor(d) {
    this.d = d;
    this.next = 0;
    this.flushed = 0;
    this.results = /* @__PURE__ */ new Map();
    this.pending = 0;
    this.finals = [];
    this.ended = false;
    this.writing = false;
  }
  add(wav) {
    const id = this.next++;
    if (!wav) {
      this.results.set(id, "");
      this.drain();
      return;
    }
    this.pending++;
    this.d.onPending(this.pending);
    this.d.transcribe(wav).then((t) => this.results.set(id, t)).catch(async (e) => {
      this.d.onError(e);
      const path = await this.d.rescue(wav, e).catch(() => null);
      this.results.set(id, path ? `[voice not written \u2014 audio saved: ${path}]` : "");
    }).finally(() => {
      this.pending--;
      this.d.onPending(this.pending);
      this.drain();
    });
  }
  /** v1.9.19 — writes one piece at a time (awaited), and an error in one piece never stops the rest. */
  drain() {
    if (this.writing)
      return;
    this.writing = true;
    void (async () => {
      var _a, _b;
      try {
        while (this.results.has(this.flushed)) {
          const t = this.results.get(this.flushed);
          this.results.delete(this.flushed);
          this.flushed++;
          try {
            if (this.d.undo && isUndoCommand(t)) {
              this.d.undo();
              continue;
            }
            const piece = joinPiece(this.d.before(), t);
            if (piece) {
              await this.d.write(piece);
              try {
                (_b = (_a = this.d).afterWrite) == null ? void 0 : _b.call(_a, piece);
              } catch (e) {
              }
            }
          } catch (e) {
            this.d.onError(e);
          }
        }
      } finally {
        this.writing = false;
      }
      if (this.results.has(this.flushed))
        return this.drain();
      if (this.ended && this.flushed === this.next)
        this.finals.splice(0).forEach((f) => f());
    })();
  }
  /** Resolves once every piece added so far is written. */
  end() {
    this.ended = true;
    return new Promise((r) => {
      this.finals.push(r);
      this.drain();
    });
  }
};

// src/voice/wire.ts
var voiceTransport = withTimeout(async (req) => {
  const res = await (0, import_obsidian14.requestUrl)({ url: req.url, method: req.method, headers: req.headers, body: req.body, contentType: req.contentType, throw: false });
  return { status: res.status, text: res.text };
});
function withVoiceDefaults(settings) {
  const s = settings;
  for (const [k, v] of Object.entries(DEFAULT_VOICE_SETTINGS))
    if (s[k] === void 0 || s[k] === null)
      s[k] = Array.isArray(v) ? [...v] : v;
  s.voiceEndpoint = upgradeVoiceEndpoint(s.voiceEndpoint);
  return settings;
}
var VoiceSetupModal = class extends import_obsidian14.Modal {
  constructor(host, then) {
    super(host.app);
    this.host = host;
    this.then = then;
  }
  onOpen() {
    const s = this.host.settings;
    this.contentEl.addClass("ntt-voice-setup");
    this.titleEl.setText("Set up voice mode");
    this.contentEl.createEl("p", { text: "Paste your voice key once (Lovable \u2192 Settings \u2192 Secrets \u2192 VOICE_PLUGIN_KEY). After that, just tap the mic." });
    const input = this.contentEl.createEl("input", { type: "password", attr: { placeholder: "Voice key" } });
    const row = this.contentEl.createDiv({ cls: "ntt-voice-setup-row" });
    const paste = row.createEl("button", { text: "Paste" });
    const go = row.createEl("button", { text: "Connect & start", cls: "mod-cta" });
    paste.onclick = async () => {
      try {
        input.value = (await navigator.clipboard.readText()).trim();
      } catch (e) {
        new import_obsidian14.Notice("Long-press the box and paste instead.");
      }
    };
    go.onclick = async () => {
      var _a, _b;
      const key = input.value.trim();
      if (!key)
        return void new import_obsidian14.Notice("Paste the key first.");
      go.disabled = true;
      go.setText("Checking\u2026");
      const old = s.voiceKey;
      s.voiceKey = key;
      try {
        await transcribe(voiceTransport, s, encodeWav(new Float32Array(16e3), 16e3));
      } catch (e) {
        const msg = e.message;
        if (!/empty|no speech/i.test(msg)) {
          s.voiceKey = old;
          go.disabled = false;
          go.setText("Connect & start");
          return void new import_obsidian14.Notice(`Voice: ${msg}`, 8e3);
        }
      }
      await ((_b = (_a = this.host).saveSettings) == null ? void 0 : _b.call(_a));
      new import_obsidian14.Notice("Voice mode is connected \u2713");
      this.close();
      this.then();
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
var today = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
function addUsage(s, sec2) {
  if (s.voiceUsageDay !== today()) {
    s.voiceUsageDay = today();
    s.voiceUsageSec = 0;
  }
  s.voiceUsageSec += sec2;
}
var marker = (path) => `[voice not written \u2014 audio saved: ${path}]`;
var TermIndex = class {
  constructor(plugin) {
    this.plugin = plugin;
    this.byNote = /* @__PURE__ */ new Map();
    this.shingles = /* @__PURE__ */ new Map();
    this.ready = null;
    const vault = plugin.app.vault;
    const drop = (f) => {
      this.byNote.delete(f.basename);
      this.shingles.delete(f.basename);
    };
    for (const ev of ["modify", "delete", "rename"]) {
      try {
        plugin.registerEvent(vault.on(ev, (f) => {
          if (f instanceof import_obsidian14.TFile) {
            drop(f);
            if (ev === "modify")
              void this.read(f);
          }
        }));
      } catch (e) {
      }
    }
  }
  async read(f) {
    try {
      const body = await this.plugin.app.vault.cachedRead(f);
      this.byNote.set(f.basename, termsOf(body));
      this.shingles.set(f.basename, shinglesOf(body));
    } catch (e) {
    }
  }
  load() {
    var _a;
    return (_a = this.ready) != null ? _a : this.ready = Promise.all(this.plugin.app.vault.getMarkdownFiles().map((f) => this.read(f))).then(() => void 0);
  }
  async phrases() {
    var _a;
    await this.load();
    const idx = /* @__PURE__ */ new Map();
    for (const [note, map] of this.shingles)
      for (const [k, heading] of map)
        ((_a = idx.get(k)) != null ? _a : idx.set(k, []).get(k)).push({ note, heading });
    return idx;
  }
  async get() {
    var _a;
    await this.load();
    const idx = /* @__PURE__ */ new Map();
    for (const [note, terms] of this.byNote)
      for (const t of terms)
        ((_a = idx.get(t)) != null ? _a : idx.set(t, []).get(t)).push(note);
    return idx;
  }
};
var termIndex = null;
async function linkAll(p, s, text, current) {
  if (s.voicePhraseLink) {
    termIndex != null ? termIndex : termIndex = new TermIndex(p);
    text = linkPhrases(text, await termIndex.phrases(), current);
  }
  if (s.voiceAutoLink)
    text = autoLink(text, p.app.vault.getMarkdownFiles().map((f) => f.basename), current);
  if (s.voiceTermLink) {
    termIndex != null ? termIndex : termIndex = new TermIndex(p);
    const o = clampTermOpts(s.voiceTermMinLen, s.voiceTermMaxNotes);
    const maxNotes = o.maxNotes || autoMaxNotes(p.app.vault.getMarkdownFiles().length);
    text = linkTerms(text, await termIndex.get(), current, 3, o.minLen, maxNotes);
  }
  return text;
}
var saveOf = (p) => {
  var _a, _b;
  return (_b = (_a = p.saveSettings) == null ? void 0 : _a.call(p)) != null ? _b : Promise.resolve();
};
var AUDIO_EXT = ["m4a", "mp3", "wav", "ogg", "opus", "webm", "aac", "flac", "3gp", "mp4"];
var PROGRESS = /%% voice-progress: (\d+)\/(\d+) %%/;
var AudioPicker = class extends import_obsidian14.FuzzySuggestModal {
  constructor(app, pick) {
    super(app);
    this.pick = pick;
    this.setPlaceholder("Kaunsi recording likhni hai? (m4a, mp3, wav\u2026)");
  }
  getItems() {
    return this.app.vault.getFiles().filter((f) => AUDIO_EXT.includes(f.extension.toLowerCase())).sort((a, b) => b.stat.mtime - a.stat.mtime);
  }
  getItemText(f) {
    return f.path;
  }
  onChooseItem(f) {
    this.pick(f);
  }
};
async function transcribeFile(p, s, file) {
  var _a, _b, _c;
  if (!s.voiceKey.trim())
    return void new import_obsidian14.Notice("Pehle Settings \u2192 Voice mode me key daalein.");
  const vault = p.app.vault;
  const notice = new import_obsidian14.Notice(`Voice: "${file.name}" padh raha hoon\u2026`, 0);
  let samples;
  try {
    const AC = (_a = window.AudioContext) != null ? _a : window.webkitAudioContext;
    const ctx = new AC();
    const buf = await ctx.decodeAudioData((await vault.readBinary(file)).slice(0));
    void ctx.close();
    const mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i2 = 0; i2 < d.length; i2++)
        mono[i2] += d[i2] / buf.numberOfChannels;
    }
    samples = downsample(mono, buf.sampleRate, TARGET_RATE);
  } catch (e) {
    notice.hide();
    return void new import_obsidian14.Notice("Voice: ye audio format phone nahi khol paya. Recorder me m4a/mp3/wav chuniye.", 1e4);
  }
  const parts = splitLong(samples);
  const dir = file.parent && file.parent.path !== "/" ? file.parent.path + "/" : "";
  const path = `${dir}${file.basename} \u2014 transcript.md`;
  let note = vault.getAbstractFileByPath(path);
  if (!(note instanceof import_obsidian14.TFile))
    note = await vault.create(path, `![[${file.name}]]

%% voice-progress: 0/${parts.length} %%
`);
  const target = note;
  const startAt = Number((_c = (_b = PROGRESS.exec(await vault.read(target))) == null ? void 0 : _b[1]) != null ? _c : parts.length);
  const title = target.basename;
  let i = startAt;
  try {
    for (; i < parts.length; i++) {
      notice.setMessage(`Voice: "${file.name}" likh raha hoon\u2026 ${i + 1}/${parts.length}`);
      const piece = normalize(samples.subarray(parts[i][0], parts[i][1]));
      let text = "";
      if (hasSpeech(piece)) {
        const wav = encodeWav(piece, TARGET_RATE);
        const body = await vault.read(target);
        try {
          text = await transcribeWithRetry(voiceTransport, s, wav, buildContext(file.basename, body.replace(PROGRESS, "").slice(-200)));
        } catch (e) {
          if (!(e instanceof VoiceError) || !/empty|no speech/i.test(e.message))
            throw e;
        }
        if (text)
          text = await linkAll(p, s, text, title);
        addUsage(s, wavSeconds(wav));
      }
      const next = i + 1;
      await vault.process(target, (c) => {
        const m = PROGRESS.exec(c);
        const before = m ? c.slice(0, m.index) : c;
        const tag = next < parts.length ? `%% voice-progress: ${next}/${parts.length} %%
` : "";
        return before.replace(/\n$/, "") + (text ? joinPiece(before.replace(/\n$/, ""), text) : "") + "\n" + tag;
      });
    }
    notice.hide();
    new import_obsidian14.Notice(`Voice: poori recording likh di \u2713 (${parts.length} hisse)`, 6e3);
  } catch (e) {
    notice.hide();
    new import_obsidian14.Notice(`Voice: ${i}/${parts.length} hisse likhe. ${friendlyError(e instanceof VoiceError ? e.status : -1, e.message)} Command dobara chalayein \u2014 wahin se aage likhega.`, 12e3);
  } finally {
    await saveOf(p);
  }
  await p.app.workspace.getLeaf(false).openFile(target);
}
var VoiceController = class {
  constructor(plugin) {
    this.plugin = plugin;
    this.rec = null;
    this.bar = null;
    this.session = null;
    this.wake = null;
    this.fab = null;
    this.starting = false;
    this.finishing = false;
    this.screenOff = null;
    this.retrying = false;
  }
  get s() {
    return this.plugin.settings;
  }
  get active() {
    return !!this.rec;
  }
  toggle() {
    if (this.starting || this.finishing)
      return;
    if (this.rec)
      void this.finish(true);
    else
      void this.start();
  }
  async start() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    if (this.starting || this.finishing || this.rec)
      return;
    const view = this.plugin.app.workspace.getActiveViewOfType(import_obsidian14.MarkdownView);
    if (!view)
      return void new import_obsidian14.Notice("Open a note first, then start voice mode.");
    if (!this.s.voiceKey.trim()) {
      new VoiceSetupModal(this.plugin, () => void this.start()).open();
      return;
    }
    if (!view.editor) {
      new import_obsidian14.Notice("Open this note in edit mode, then start voice mode.");
      return;
    }
    this.starting = true;
    const notePath = (_b = (_a = view.file) == null ? void 0 : _a.path) != null ? _b : "";
    const firstEditor = view.editor;
    const liveEditor = () => {
      let found = null;
      try {
        this.plugin.app.workspace.iterateAllLeaves((leaf) => {
          var _a2, _b2;
          const v = leaf.view;
          if (!found && v instanceof import_obsidian14.MarkdownView && ((_a2 = v.file) == null ? void 0 : _a2.path) === notePath && ((_b2 = v.getMode) == null ? void 0 : _b2.call(v)) !== "preview")
            found = v.editor;
        });
      } catch (e) {
      }
      return found != null ? found : notePath ? null : firstEditor;
    };
    const editorNow = () => {
      var _a2;
      return (_a2 = liveEditor()) != null ? _a2 : firstEditor;
    };
    const editor = firstEditor;
    const anchor = new CursorAnchor(editor.posToOffset(editor.getCursor("to")));
    const here = (ed) => Math.min(anchor.follow(ed.posToOffset(ed.getCursor("to"))), ed.getValue().length);
    const write = (ed, text) => {
      const at = here(ed);
      anchor.offset = at;
      ed.replaceRange(text, ed.offsetToPos(at));
      ed.setCursor(ed.offsetToPos(anchor.wrote(text.length)));
    };
    const safeWrite = async (text) => {
      const ed = liveEditor();
      if (ed) {
        try {
          const before = ed.getValue().length;
          write(ed, text);
          if (ed.getValue().length >= before + text.length)
            return;
        } catch (e) {
        }
      }
      const file = this.plugin.app.vault.getAbstractFileByPath(notePath);
      if (file instanceof import_obsidian14.TFile) {
        try {
          await this.plugin.app.vault.process(file, (c) => {
            const at = Math.min(anchor.offset, c.length);
            anchor.offset = at + text.length;
            return c.slice(0, at) + text + c.slice(at);
          });
          return;
        } catch (e) {
        }
      }
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
      }
      new import_obsidian14.Notice(`Voice: note me likh nahi paya \u2014 text clipboard me copy kar diya. Paste kar lijiye:
${text.slice(0, 200)}`, 15e3);
    };
    const title = (_d = (_c = view.file) == null ? void 0 : _c.basename) != null ? _d : "";
    let last = null;
    this.session = new DictationSession({
      transcribe: async (wav) => {
        const ed = editorNow();
        const ctx = buildContext(title, ed.getValue().slice(0, here(ed)));
        let t = await transcribeWithRetry(voiceTransport, this.s, wav, ctx);
        t = await linkAll(this.plugin, this.s, t, title);
        addUsage(this.s, wavSeconds(wav));
        void saveOf(this.plugin);
        return t;
      },
      undo: () => {
        if (!last)
          return void new import_obsidian14.Notice("Voice: mitane ke liye kuch nahi hai.");
        const { at, len } = last;
        const editor2 = editorNow();
        editor2.replaceRange("", editor2.offsetToPos(at), editor2.offsetToPos(at + len));
        anchor.follow(at);
        editor2.setCursor(editor2.offsetToPos(at));
        last = null;
        new import_obsidian14.Notice("Voice: pichhla hissa hata diya \u2713");
      },
      write: (t) => {
        const ed = editorNow();
        last = { at: here(ed), len: t.length };
        return safeWrite(t);
      },
      afterWrite: (t) => {
        var _a2;
        try {
          (_a2 = this.bar) == null ? void 0 : _a2.transcript(t);
        } catch (e) {
        }
      },
      before: () => {
        const ed = editorNow();
        return ed.getValue().slice(0, here(ed));
      },
      rescue: async (wav) => {
        const path = await this.rescue(wav);
        if (path && notePath) {
          this.s.voicePending.push({ path, note: notePath });
          await saveOf(this.plugin);
        }
        return path;
      },
      onPending: (n) => {
        var _a2, _b2;
        return (_b2 = this.bar) == null ? void 0 : _b2.status(n ? `Writing ${n} piece${n > 1 ? "s" : ""}\u2026` : ((_a2 = this.rec) == null ? void 0 : _a2.isPaused) ? "Paused" : "Listening\u2026");
      },
      onError: (e) => new import_obsidian14.Notice(`Voice: ${friendlyError(e instanceof VoiceError ? e.status : -1, e.message)}`, 8e3)
    });
    const session = this.session;
    this.rec = new VoiceRecorder({
      onLevel: (l) => {
        var _a2;
        return (_a2 = this.bar) == null ? void 0 : _a2.level(l);
      },
      onPiece: (wav) => session.add(wav)
    }, this.s.voiceAccuracy === "fast" ? "fast" : "accurate");
    try {
      await this.rec.start();
    } catch (e) {
      this.rec = null;
      this.starting = false;
      this.session = null;
      const msg = e.name === "NotAllowedError" ? "Microphone permission was denied. Allow it for Obsidian in system settings." : e.message;
      new import_obsidian14.Notice(`Voice: ${msg}`, 8e3);
      return;
    }
    this.starting = false;
    (_e = this.fab) == null ? void 0 : _e.addClass("is-hidden");
    this.bar = new VoiceBar(
      {
        cancel: () => void this.finish(false),
        done: () => void this.finish(true),
        togglePause: () => {
          var _a2;
          if (!this.rec)
            return;
          this.rec.setPaused(!this.rec.isPaused);
          (_a2 = this.bar) == null ? void 0 : _a2.setPaused(this.rec.isPaused);
        }
      },
      this.rec.startedAt,
      {
        lift: (_f = this.s.voiceBarLift) != null ? _f : 0,
        style: (_g = this.s.voiceBarStyle) != null ? _g : "full",
        wave: (_h = this.s.voiceBarWave) != null ? _h : "muted",
        onMoved: (lift) => {
          var _a2, _b2;
          this.s.voiceBarLift = lift;
          void ((_b2 = (_a2 = this.plugin).saveSettings) == null ? void 0 : _b2.call(_a2));
        }
      }
    );
    this.watchScreen();
    if (this.s.voiceKeepAwake) {
      try {
        this.wake = (_j = await ((_i = navigator.wakeLock) == null ? void 0 : _i.request("screen"))) != null ? _j : null;
      } catch (e) {
        this.wake = null;
      }
    }
  }
  /** v1.9.6 — keep going around screen-off: send the audio captured so far when
   *  the screen goes off, and on return wake the mic and the keep-awake lock. */
  watchScreen() {
    let hiddenAt = 0;
    const h = async () => {
      var _a, _b;
      const rec = this.rec;
      if (!rec)
        return;
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return rec.onHidden();
      }
      if (hiddenAt) {
        const sec2 = Math.round((Date.now() - hiddenAt) / 1e3);
        hiddenAt = 0;
        if (sec2 >= 3)
          new import_obsidian14.Notice(`Voice: screen ${sec2} sec band rahi. Usse pehle ka sab bol bhej diya gaya; band screen ke dauran phone mic rok sakta hai.`, 7e3);
      }
      try {
        if (await rec.revive())
          new import_obsidian14.Notice("Voice: mic re-opened after the screen was off \u2014 keep talking.", 5e3);
      } catch (e) {
        new import_obsidian14.Notice(`Voice: could not re-open the mic (${e.message}). Tap \u2713 to save what you said.`, 8e3);
      }
      if (this.s.voiceKeepAwake) {
        try {
          this.wake = (_b = await ((_a = navigator.wakeLock) == null ? void 0 : _a.request("screen"))) != null ? _b : this.wake;
        } catch (e) {
        }
      }
    };
    const fn = () => void h();
    document.addEventListener("visibilitychange", fn);
    this.screenOff = () => document.removeEventListener("visibilitychange", fn);
  }
  async finish(send) {
    var _a, _b, _c, _d;
    if (this.starting || this.finishing)
      return;
    (_a = this.screenOff) == null ? void 0 : _a.call(this);
    this.screenOff = null;
    const rec = this.rec;
    const bar = this.bar;
    const session = this.session;
    if (!rec || !session)
      return;
    this.finishing = true;
    this.rec = null;
    await rec.stop(send);
    void ((_b = this.wake) == null ? void 0 : _b.release().catch(() => void 0));
    this.wake = null;
    if (!send) {
      (_c = this.fab) == null ? void 0 : _c.removeClass("is-hidden");
      bar == null ? void 0 : bar.destroy();
      this.bar = null;
      this.session = null;
      this.finishing = false;
      return;
    }
    bar == null ? void 0 : bar.finishing();
    await session.end();
    await new Promise((r) => setTimeout(r, 900));
    bar == null ? void 0 : bar.destroy();
    (_d = this.fab) == null ? void 0 : _d.removeClass("is-hidden");
    if (this.bar === bar)
      this.bar = null;
    if (this.session === session)
      this.session = null;
    this.finishing = false;
  }
  async rescue(wav) {
    const vault = this.plugin.app.vault;
    const folder = (this.s.voiceRescueFolder || "Voice recordings").replace(/^\/+|\/+$/g, "");
    if (!vault.getAbstractFileByPath(folder))
      await vault.createFolder(folder).catch(() => void 0);
    const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const path = `${folder}/voice-${stamp}-${Math.random().toString(36).slice(2, 6)}.wav`;
    await vault.createBinary(path, wav);
    return path;
  }
  /** v1.9.9 — write saved recordings into their notes once the internet / credits are back. */
  async retryPending(manual = false) {
    const list = this.s.voicePending;
    if (this.retrying || !list.length) {
      if (manual)
        new import_obsidian14.Notice("Voice: koi bacha hua audio nahi hai \u2713");
      return;
    }
    this.retrying = true;
    const vault = this.plugin.app.vault;
    let done = 0;
    try {
      for (const item of [...list]) {
        const wavFile = vault.getAbstractFileByPath(item.path);
        const note = vault.getAbstractFileByPath(item.note);
        if (!(wavFile instanceof import_obsidian14.TFile)) {
          list.splice(list.indexOf(item), 1);
          continue;
        }
        let text;
        try {
          text = await transcribeWithRetry(voiceTransport, this.s, await vault.readBinary(wavFile));
          text = await linkAll(this.plugin, this.s, text, item.note.replace(/^.*\//, "").replace(/\.md$/, ""));
        } catch (e) {
          if (manual)
            new import_obsidian14.Notice(`Voice: ${friendlyError(e instanceof VoiceError ? e.status : -1, e.message)}`, 8e3);
          break;
        }
        addUsage(this.s, wavSeconds(await vault.readBinary(wavFile)));
        if (note instanceof import_obsidian14.TFile)
          await vault.process(note, (c) => c.replace(marker(item.path), text));
        await vault.delete(wavFile).catch(() => void 0);
        list.splice(list.indexOf(item), 1);
        done++;
      }
    } finally {
      this.retrying = false;
      await saveOf(this.plugin);
    }
    if (done)
      new import_obsidian14.Notice(`Voice: ${done} bacha hua hissa note me likh diya \u2713${list.length ? ` (${list.length} baaki)` : ""}`, 6e3);
  }
  /** v1.9.9 — 5-second check on the real phone; writes a report into the note. */
  async selfTest() {
    const view = this.plugin.app.workspace.getActiveViewOfType(import_obsidian14.MarkdownView);
    if (!view)
      return void new import_obsidian14.Notice("Pehle koi note kholein, phir self-test chalayein.");
    if (this.rec)
      return void new import_obsidian14.Notice("Pehle chal rahi recording band karein.");
    const lines = [`> [!info]- Voice self-test ${(/* @__PURE__ */ new Date()).toLocaleString()}`];
    const add = (ok, t) => lines.push(`> ${ok ? "\u2705" : "\u274C"} ${t}`);
    add(!!this.s.voiceKey.trim(), "Voice key saved");
    add(navigator.onLine !== false, "Internet");
    if (this.s.voiceKey.trim()) {
      const h = await checkServer(voiceTransport, this.s);
      add(h.ok, h.text);
    }
    const pieces = [];
    let peak = 0;
    const rec = new VoiceRecorder({ onLevel: (l) => peak = Math.max(peak, l), onPiece: (w) => w && pieces.push(w) });
    const notice = new import_obsidian14.Notice("Self-test: 5 second kuch boliye\u2026 (jaise 'aaj 2 + 3 = 5')", 6e3);
    try {
      await rec.start();
      add(true, "Microphone opened");
      await new Promise((r) => setTimeout(r, 5e3));
      await rec.stop(true);
      add(peak > 0.02, `Voice heard (level ${peak.toFixed(2)})`);
    } catch (e) {
      add(false, `Microphone: ${e.message}`);
    }
    notice.hide();
    const sec2 = pieces.reduce((a, w) => a + wavSeconds(w), 0);
    add(sec2 > 0, `Speech captured: ${sec2.toFixed(1)} s`);
    if (pieces.length && this.s.voiceKey.trim()) {
      const t0 = Date.now();
      try {
        const out = [];
        for (const w of pieces)
          out.push(await transcribe(voiceTransport, this.s, w));
        addUsage(this.s, sec2);
        add(true, `Server reply in ${((Date.now() - t0) / 1e3).toFixed(1)} s`);
        lines.push(`> Text: ${out.join(" ").trim() || "(empty)"}`);
      } catch (e) {
        add(false, `Server: ${friendlyError(e instanceof VoiceError ? e.status : -1, e.message)}`);
      }
    }
    lines.push(`> Platform: ${navigator.userAgent.slice(0, 120)}`);
    const ed = view.editor;
    ed.replaceRange(`
${lines.join("\n")}
`, ed.getCursor("to"));
    await saveOf(this.plugin);
    new import_obsidian14.Notice("Self-test report note me likh di \u2014 screenshot bhejein.", 6e3);
  }
  destroy() {
    void this.finish(false);
  }
};
var refreshFab = () => {
};
function refreshVoiceFab() {
  refreshFab();
}
function installVoice(plugin) {
  withVoiceDefaults(plugin.settings);
  const ctl = new VoiceController(plugin);
  plugin.addRibbonIcon("mic", "Voice mode \u2014 speak to write", () => ctl.toggle());
  plugin.addCommand({ id: "voice-mode-toggle", name: "Voice mode: start / finish", icon: "mic", callback: () => ctl.toggle() });
  plugin.addCommand({ id: "voice-mode-cancel", name: "Voice mode: discard recording", icon: "x", checkCallback: (check) => {
    if (!ctl.active)
      return false;
    if (!check)
      void ctl.finish(false);
    return true;
  } });
  plugin.addCommand({ id: "voice-mode-self-test", name: "Voice mode: self-test (5 sec)", icon: "stethoscope", callback: () => void ctl.selfTest() });
  plugin.addCommand({ id: "voice-mode-retry", name: "Voice mode: write saved recordings now", icon: "refresh-cw", callback: () => void ctl.retryPending(true) });
  plugin.addCommand({ id: "voice-mode-file", name: "Voice mode: transcribe audio file", icon: "file-audio", callback: () => new AudioPicker(plugin.app, (f) => void transcribeFile(plugin, plugin.settings, f)).open() });
  try {
    plugin.registerEvent(plugin.app.workspace.on("file-menu", (menu, f) => {
      if (f instanceof import_obsidian14.TFile && AUDIO_EXT.includes(f.extension.toLowerCase()))
        menu.addItem((it) => it.setTitle("Voice: transcribe to note").setIcon("file-audio").onClick(() => void transcribeFile(plugin, plugin.settings, f)));
    }));
  } catch (e) {
  }
  const onOnline = () => void ctl.retryPending();
  window.addEventListener("online", onOnline);
  plugin.register(() => window.removeEventListener("online", onOnline));
  plugin.app.workspace.onLayoutReady(() => setTimeout(() => void ctl.retryPending(), 4e3));
  const s = plugin.settings;
  {
    const fab = document.body.createEl("button", { cls: "ntt-voice-fab", attr: { "aria-label": "Voice mode \u2014 tap to speak" } });
    (0, import_obsidian14.setIcon)(fab, "mic");
    fab.onclick = () => ctl.toggle();
    ctl.fab = fab;
    const sync = () => {
      fab.toggleClass("is-off", !plugin.app.workspace.getActiveViewOfType(import_obsidian14.MarkdownView));
      fab.toggleClass("is-disabled", !s.voiceFab);
      fab.toggleClass("is-autoscrolling", !!plugin.scrollRunning);
    };
    refreshFab = sync;
    plugin.addCommand({ id: "voice-mode-fab", name: "Voice mode: show / hide floating mic button", icon: "mic", callback: async () => {
      s.voiceFab = !s.voiceFab;
      sync();
      await saveOf(plugin);
      new import_obsidian14.Notice(s.voiceFab ? "Floating mic button ON" : "Floating mic button OFF");
    } });
    plugin.registerEvent(plugin.app.workspace.on("active-leaf-change", sync));
    plugin.app.workspace.onLayoutReady(sync);
    plugin.register(() => fab.remove());
  }
  plugin.register(() => ctl.destroy());
}

// src/voice/settings.ts
function renderVoiceSettings(containerEl, host) {
  const s = withVoiceDefaults(host.settings);
  const save = () => host.saveSettings();
  new import_obsidian15.Setting(containerEl).setName("Voice mode (v1.9.0)").setHeading();
  new import_obsidian15.Setting(containerEl).setName("Floating mic button").setDesc("Note par neeche-daayein gol mic button. OFF karte hi turant chhup jaata hai. Mic ribbon aur command se phir bhi chalega.").addToggle(
    (t) => t.setValue(s.voiceFab).onChange(async (v) => {
      s.voiceFab = v;
      refreshVoiceFab();
      await save();
    })
  );
  containerEl.createDiv({
    cls: "setting-item-description",
    text: "Tap the mic in the ribbon (or the 'Voice mode' command / mobile toolbar), speak, then tap \u2713. Long talks are written piece by piece while you speak."
  });
  const text = (name, desc, key, password = false) => new import_obsidian15.Setting(containerEl).setName(name).setDesc(desc).addText((t) => {
    var _a;
    if (password) {
      t.inputEl.type = "password";
      t.inputEl.autocomplete = "off";
    }
    t.setValue(String((_a = s[key]) != null ? _a : "")).onChange(async (v) => {
      s[key] = v.trim();
      await save();
    });
  });
  text("Voice key", "The key from your Lovable voice project (VOICE_PLUGIN_KEY).", "voiceKey", true);
  text("Voice address", "Transcription address of the voice project (\u2026/api/public/transcribe).", "voiceEndpoint");
  text("Languages", "Languages you speak, e.g. hi,en", "voiceLanguages");
  new import_obsidian15.Setting(containerEl).setName("Hindi written as").addDropdown(
    (d) => d.addOption("roman", "Hinglish (Roman letters)").addOption("native", "Devanagari").setValue(s.voiceScript).onChange(async (v) => {
      s.voiceScript = v;
      await save();
    })
  );
  text("Special words", "Names or terms you often say, comma separated.", "voiceKeywords");
  text("Rescue folder", "If writing fails, the audio is saved here so nothing is lost.", "voiceRescueFolder");
  new import_obsidian15.Setting(containerEl).setName("Voice card look").setDesc("Tip: long-press the voice card and slide it up or down to move it.").addDropdown(
    (d) => {
      var _a;
      return d.addOption("full", "With live text").addOption("compact", "Compact (wave + buttons)").setValue((_a = s.voiceBarStyle) != null ? _a : "full").onChange(async (v) => {
        s.voiceBarStyle = v;
        await save();
      });
    }
  ).addDropdown(
    (d) => {
      var _a;
      return d.addOption("muted", "Grey wave").addOption("accent", "Colour wave").setValue((_a = s.voiceBarWave) != null ? _a : "muted").onChange(async (v) => {
        s.voiceBarWave = v;
        await save();
      });
    }
  ).addButton(
    (btn) => btn.setButtonText("Reset position").onClick(async () => {
      s.voiceBarLift = 0;
      await save();
      new import_obsidian15.Notice("Voice card is back in its normal spot.");
    })
  );
  new import_obsidian15.Setting(containerEl).setName("Listening: accurate or fast").setDesc("Accurate (default): poora vaakya sun kar likhta hai \u2014 galtiyan kam, text ~6 sec baad. Fast: text jaldi, par galtiyan zyada.").addDropdown(
    (d) => {
      var _a;
      return d.addOption("accurate", "Accurate").addOption("fast", "Fast").setValue((_a = s.voiceAccuracy) != null ? _a : "accurate").onChange(async (v) => {
        s.voiceAccuracy = v === "fast" ? "fast" : "accurate";
        await save();
      });
    }
  );
  new import_obsidian15.Setting(containerEl).setName("Keep screen on while recording").setDesc("Zaroor ON rakhein \u2014 screen lock hone par phone mic rok sakta hai.").addToggle(
    (t) => t.setValue(s.voiceKeepAwake).onChange(async (v) => {
      s.voiceKeepAwake = v;
      await save();
    })
  );
  new import_obsidian15.Setting(containerEl).setName("Auto-link note names").setDesc("Bolte waqt kisi bane hue note ka naam aaye to wo [[link]] ban jayega.").addToggle(
    (t) => t.setValue(s.voiceAutoLink).onChange(async (v) => {
      s.voiceAutoLink = v;
      await save();
    })
  );
  new import_obsidian15.Setting(containerEl).setName("Advanced: link terms from other notes").setDesc("Thinking mode \u2014 bolte waqt koi khaas shabd (jaise 'ophthalmologist') kisi aur note me likha ho, to us note se link ho jayega. Shabd ki lambai aur notes ki ginti neeche ke 2 slider se badlein; ek hisse me max 3 link. Note-name linking alag hai aur waise hi chalta hai.").addToggle(
    (t) => t.setValue(s.voiceTermLink).onChange(async (v) => {
      s.voiceTermLink = v;
      await save();
    })
  );
  let minS = null;
  let maxS = null;
  new import_obsidian15.Setting(containerEl).setName("Term link: preset").setDesc("Ek tap me sahi setting. Shuru me 'Balanced' rakhein; doctor/science notes ke liye 'Medical / technical'.").addDropdown((d) => {
    var _a;
    d.addOption("", "Custom");
    for (const [k, v] of Object.entries(TERM_PRESETS))
      d.addOption(k, v.label);
    const cur = Object.entries(TERM_PRESETS).find(([, v]) => v.minLen === s.voiceTermMinLen && v.maxNotes === s.voiceTermMaxNotes);
    d.setValue((_a = cur == null ? void 0 : cur[0]) != null ? _a : "").onChange(async (k) => {
      const p = TERM_PRESETS[k];
      if (!p)
        return;
      s.voiceTermMinLen = p.minLen;
      s.voiceTermMaxNotes = p.maxNotes;
      await save();
      minS == null ? void 0 : minS.setValue(p.minLen);
      maxS == null ? void 0 : maxS.setValue(p.maxNotes);
      new import_obsidian15.Notice(`Term link: ${p.label}`);
    });
  });
  new import_obsidian15.Setting(containerEl).setName("Term link: shortest word").setDesc("Itne ya zyada letter wala shabd hi link banega. Sujhav: 7; medical/technical ke liye 8\u20139. 5 se kam par aam shabd bhi link hone lagenge.").addSlider((sl) => {
    minS = sl;
    sl.setLimits(4, 15, 1).setValue(s.voiceTermMinLen || 7).setDynamicTooltip().onChange(async (v) => {
      s.voiceTermMinLen = v;
      await save();
    });
  });
  new import_obsidian15.Setting(containerEl).setName("Term link: max notes").setDesc("0 = Auto (vault ke size se: 100 se kam notes \u2192 2, 1000 tak \u2192 3, zyada \u2192 5). Bahut link aayein to pehle ise ghatayein.").addSlider((sl) => {
    var _a;
    maxS = sl;
    sl.setLimits(0, 10, 1).setValue((_a = s.voiceTermMaxNotes) != null ? _a : 0).setDynamicTooltip().onChange(async (v) => {
      s.voiceTermMaxNotes = v;
      await save();
    });
  });
  new import_obsidian15.Setting(containerEl).setName("Advanced: link matching lines").setDesc("Bolte waqt 4 ya zyada shabdon ki line agar kisi aur note me hu-ba-hu likhi ho, to wo line us note (aur uske heading) se link ho jayegi, jaise [[My work#Voice|offline me live text nahi dikhega]]. 2 se zyada notes me mili line ko aam maan kar chhod diya jata hai; ek hisse me max 2 line-link.").addToggle(
    (t) => t.setValue(s.voicePhraseLink).onChange(async (v) => {
      s.voicePhraseLink = v;
      await save();
    })
  );
  const mins = s.voiceUsageDay === (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) ? s.voiceUsageSec / 60 : 0;
  new import_obsidian15.Setting(containerEl).setName("Today's voice use").setDesc(`${mins.toFixed(1)} min bola aaj. Har minute Lovable workspace ke AI credits use karta hai. Bacha hua audio: ${s.voicePending.length}.`);
  new import_obsidian15.Setting(containerEl).setName("Test connection").addButton(
    (b) => b.setButtonText("Test").onClick(async () => {
      try {
        await transcribe(voiceTransport, s, encodeWav(new Float32Array(16e3), 16e3));
        new import_obsidian15.Notice("Voice mode is connected \u2713");
      } catch (e) {
        const msg = e.message;
        new import_obsidian15.Notice(/empty|no speech/i.test(msg) ? "Voice mode is connected \u2713" : `Voice: ${msg}`, 8e3);
      }
    })
  );
}

// src/outline-settings.ts
var import_obsidian17 = require("obsidian");

// src/outline-command.ts
var import_obsidian16 = require("obsidian");

// src/outline-service.ts
var MAX_OUTLINE_INPUT_CHARS = 2e4;
var DEFAULT_OUTLINE_SETTINGS = {
  outlineServiceUrl: "",
  outlineAccessKey: "",
  outlineMaxToggles: 12
};
var OutlineError = class extends Error {
  constructor(code, message, status = 0, retryAfterSec = null) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryAfterSec = retryAfterSec;
    this.name = "OutlineError";
  }
};
function normalizeServiceUrl(raw) {
  const s = raw.trim();
  if (!s)
    return "";
  const withScheme = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    return `${u.protocol}//${u.host}`;
  } catch (e) {
    return withScheme.replace(/\/+$/, "");
  }
}
function outlineEndpoint(baseUrl) {
  return `${normalizeServiceUrl(baseUrl)}/api/public/outline`;
}
function outlineInput(selection, noteText) {
  const sel = selection.trim();
  if (sel)
    return { text: sel.slice(0, MAX_OUTLINE_INPUT_CHARS), fromSelection: true };
  return { text: noteText.trim().slice(0, MAX_OUTLINE_INPUT_CHARS), fromSelection: false };
}
function buildOutlineBody(text, opts) {
  return JSON.stringify({
    text,
    format: opts.format,
    calloutType: opts.calloutType || "note",
    collapsed: opts.collapsed,
    boldTitle: opts.boldTitle,
    maxToggles: Math.min(Math.max(Math.round(opts.maxToggles) || 12, 1), 40),
    language: "auto"
  });
}
function togglesToMarkdown(toggles, opts) {
  return toggles.map((t) => {
    if (opts.format === "details") {
      const open = opts.collapsed ? "" : " open";
      const title2 = opts.boldTitle ? `<b>${t.title}</b>` : t.title;
      const body = t.body ? `

${t.body}
` : "\n";
      return `<details${open}>
<summary>${title2}</summary>${body}
</details>`;
    }
    const fold = opts.collapsed ? "-" : "+";
    const title = opts.boldTitle ? `**${t.title}**` : t.title;
    const head = `> [!${opts.calloutType || "note"}]${fold} ${title}`;
    if (!t.body)
      return head;
    return [head, ...t.body.split("\n").map((l) => l ? `> ${l}` : ">")].join("\n");
  }).join("\n\n");
}
function parseOutlineResponse(res, opts) {
  var _a, _b, _c, _d;
  let parsed = null;
  try {
    parsed = JSON.parse(res.text);
  } catch (e) {
    parsed = null;
  }
  if (res.status < 200 || res.status >= 300) {
    const err = (_a = parsed == null ? void 0 : parsed.error) != null ? _a : {};
    throw new OutlineError((_b = err.code) != null ? _b : "provider_error", (_c = err.message) != null ? _c : `The outline service answered ${res.status}.`, res.status, (_d = err.retryAfterSec) != null ? _d : null);
  }
  const body = parsed;
  const toggles = Array.isArray(body == null ? void 0 : body.toggles) ? body.toggles.filter((t) => t && typeof t.title === "string").map((t) => ({ title: String(t.title).trim(), body: typeof t.body === "string" ? t.body : "" })).filter((t) => t.title) : [];
  if (!toggles.length)
    throw new OutlineError("empty", "The outline service found nothing to turn into toggles. Try a longer selection.", res.status);
  const markdown = typeof (body == null ? void 0 : body.markdown) === "string" && body.markdown.trim() ? body.markdown.trimEnd() : togglesToMarkdown(toggles, opts);
  return { markdown, toggles };
}
async function requestOutline(transport, settings, text, opts) {
  if (!settings.outlineServiceUrl.trim())
    throw new OutlineError("not_configured", "Add your outline service address in the plugin settings first.");
  if (!settings.outlineAccessKey.trim())
    throw new OutlineError("not_configured", "Add the outline access key in the plugin settings first.");
  if (!text.trim())
    throw new OutlineError("invalid_request", "Select some text first.");
  let res;
  try {
    res = await transport({
      url: outlineEndpoint(settings.outlineServiceUrl),
      method: "POST",
      headers: { "Content-Type": "application/json", "x-outline-key": settings.outlineAccessKey.trim() },
      body: buildOutlineBody(text, opts)
    });
  } catch (err) {
    throw new OutlineError("network", `Could not reach the outline service: ${err instanceof Error ? err.message : String(err)}`);
  }
  return parseOutlineResponse(res, opts);
}
async function testOutlineService(transport, settings) {
  var _a;
  if (!settings.outlineServiceUrl.trim())
    throw new OutlineError("not_configured", "Add the service address first.");
  const res = await transport({ url: outlineEndpoint(settings.outlineServiceUrl), method: "GET", headers: {} });
  let body = null;
  try {
    body = JSON.parse(res.text);
  } catch (e) {
    body = null;
  }
  if (res.status !== 200 || !(body == null ? void 0 : body.ok))
    throw new OutlineError("provider_error", `The service answered ${res.status}. Check the address.`, res.status);
  if (body.configured === false)
    throw new OutlineError("not_configured", "The service is up but its access key is not set yet.", res.status);
  return `Connected \u2014 ${(_a = body.model) != null ? _a : "model ready"}${body.version ? ` (v${body.version})` : ""}.`;
}
function describeOutlineError(err) {
  if (err instanceof OutlineError) {
    if (err.code === "unauthorized")
      return "That access key was rejected. Check the key in the plugin settings.";
    if (err.code === "rate_limited")
      return `Too many requests. Try again${err.retryAfterSec ? ` in ${err.retryAfterSec}s` : " in a moment"}.`;
    if (err.code === "payment_required")
      return "The outline service is out of AI credits. Top up, then try again.";
    return err.message;
  }
  return err instanceof Error ? err.message : String(err);
}

// src/outline-command.ts
var OUTLINE_COMMAND_ID = "outline-with-ai";
var obsidianTransport = async (req) => {
  const res = await (0, import_obsidian16.requestUrl)({ url: req.url, method: req.method, headers: req.headers, body: req.body, throw: false });
  return { status: res.status, text: res.text };
};
function outlineOptions(s) {
  return {
    format: s.format === "details" ? "details" : "callout",
    calloutType: s.calloutType || "note",
    collapsed: s.defaultCollapsed !== false,
    boldTitle: s.boldSummary !== false,
    maxToggles: s.outlineMaxToggles || 12
  };
}
function writeOutline(editor, markdown) {
  const cursor = editor.getCursor("to");
  const line = editor.getLine(cursor.line);
  const block = line.trim().length ? `

${markdown}
` : `${markdown}
`;
  editor.replaceRange(block, { line: cursor.line, ch: line.length });
  editor.setCursor({ line: cursor.line + block.split("\n").length - 1, ch: 0 });
}
function registerOutlineCommand(plugin, transport = obsidianTransport) {
  plugin.addCommand({
    id: OUTLINE_COMMAND_ID,
    icon: "sparkles",
    name: "Outline selection with AI",
    editorCallback: async (editor) => {
      const { text, fromSelection } = outlineInput(editor.getSelection(), editor.getValue());
      if (!text) {
        new import_obsidian16.Notice("Select some text first, then run Outline with AI.");
        return;
      }
      const notice = new import_obsidian16.Notice(fromSelection ? "Outlining the selection\u2026" : "Outlining this note\u2026", 0);
      try {
        const out = await requestOutline(transport, plugin.settings, text, outlineOptions(plugin.settings));
        notice.hide();
        writeOutline(editor, out.markdown);
        new import_obsidian16.Notice(`Added ${out.toggles.length} toggle${out.toggles.length === 1 ? "" : "s"}.`);
      } catch (err) {
        notice.hide();
        new import_obsidian16.Notice(describeOutlineError(err), 8e3);
      }
    }
  });
}

// src/outline-settings.ts
function renderOutlineSettings(containerEl, host, transport = obsidianTransport) {
  const s = host.settings;
  new import_obsidian17.Setting(containerEl).setName("Outline with AI (v1.8.23)").setHeading();
  containerEl.createDiv({
    cls: "setting-item-description",
    text: "Select any text in a note and run \u201COutline selection with AI\u201D \u2014 it comes back as a row of same-level toggles you can nest yourself with Indent / Outdent. Paste your outline service address and its access key below, then press Test."
  });
  new import_obsidian17.Setting(containerEl).setName("Service address").setDesc("e.g. https://your-app.lovable.app").addText((txt) => {
    txt.inputEl.type = "url";
    txt.setPlaceholder("https://\u2026").setValue(s.outlineServiceUrl);
    txt.inputEl.addEventListener("change", async () => {
      s.outlineServiceUrl = normalizeServiceUrl(txt.getValue());
      txt.setValue(s.outlineServiceUrl);
      await host.saveSettings();
    });
  });
  new import_obsidian17.Setting(containerEl).setName("Access key").setDesc("The key set on the outline service. It never leaves this vault except in the request to that service.").addText((txt) => {
    txt.inputEl.type = "password";
    txt.setPlaceholder("outline key").setValue(s.outlineAccessKey);
    txt.inputEl.addEventListener("change", async () => {
      s.outlineAccessKey = txt.getValue().trim();
      await host.saveSettings();
    });
  });
  new import_obsidian17.Setting(containerEl).setName("Toggles per run").setDesc("Upper bound; the outline may come back shorter.").addSlider((sl) => {
    sl.setLimits(3, 40, 1).setValue(s.outlineMaxToggles || 12).setDynamicTooltip().onChange(async (v) => {
      s.outlineMaxToggles = v;
      await host.saveSettings();
    });
  });
  new import_obsidian17.Setting(containerEl).setName("Test the connection").addButton((btn) => {
    btn.setButtonText("Test").onClick(async () => {
      btn.setDisabled(true);
      try {
        new import_obsidian17.Notice(await testOutlineService(transport, s), 6e3);
      } catch (err) {
        new import_obsidian17.Notice(describeOutlineError(err), 8e3);
      } finally {
        btn.setDisabled(false);
      }
    });
  });
}

// src/settings-reset-ui.ts
var import_obsidian18 = require("obsidian");

// src/settings-reset.ts
var DEFAULT_SETTINGS_FOR_RESET = {
  typedAutoLink: true,
  ...DEFAULT_POMODORO,
  ...DEFAULT_AUTOSCROLL,
  ...DEFAULT_QUIZ,
  ...DEFAULT_RESEARCH_SETTINGS,
  ...DEFAULT_OUTLINE_SETTINGS,
  calloutType: "question",
  defaultCollapsed: true,
  boldSummary: true,
  autoContinue: true,
  format: "callout",
  numberedByDefault: false,
  color: "default",
  mcqOptionCount: 4,
  matchRowCount: 4,
  addAnswerLine: true,
  minimalNames: true,
  srs: {},
  autoReview: true,
  scrollFab: true,
  toolbarGuideDone: [],
  scrollBarClassic: false,
  scrollQuiet: true,
  scrollForceReading: true,
  scrollRestoreMode: true,
  quizFilter: [],
  quizMinimalUi: true,
  perfLog: false,
  ...DEFAULT_NOTION_WRITING,
  settingsVersion: SETTINGS_VERSION
};
function resetSettingsToDefaults(settings) {
  const defaults = JSON.parse(JSON.stringify(DEFAULT_SETTINGS_FOR_RESET));
  return Object.assign(defaults, preserveSettingsData(settings));
}

// src/settings-reset-ui.ts
var ResetSettingsModal = class extends import_obsidian18.Modal {
  constructor(app, onReset) {
    super(app);
    this.onReset = onReset;
  }
  onOpen() {
    this.setTitle("Reset plugin settings?");
    this.contentEl.createEl("p", {
      text: "This restores preferences to their defaults. Recall progress and research runs will be kept."
    });
    new import_obsidian18.Setting(this.contentEl).addButton(
      (button3) => button3.setWarning().setButtonText("Reset settings").onClick(async () => {
        await this.onReset();
        this.close();
      })
    );
    new import_obsidian18.Setting(this.contentEl).addButton(
      (button3) => button3.setButtonText("Cancel").onClick(() => this.close())
    );
  }
  onClose() {
    this.contentEl.empty();
  }
};
function renderSettingsReset(containerEl, app, plugin, onResetComplete) {
  containerEl.addClass("ntt-settings-compact");
  const compactStyles = document.createElement("style");
  compactStyles.textContent = `
    .ntt-settings-compact .setting-item { padding-block: 0.45em; }
    .ntt-settings-compact .setting-item-info { padding-block: 0; min-width: 0; }
    .ntt-settings-compact .setting-item-description { margin-top: 0.15em; line-height: 1.35; }
    .ntt-settings-compact .setting-item-control { gap: 0.35em; }
  `;
  containerEl.prepend(compactStyles);
  new import_obsidian18.Setting(containerEl).setName("Reset all settings").setDesc("Restore plugin preferences to their defaults. Recall progress and research runs are kept.").addButton(
    (button3) => button3.setWarning().setButtonText("Reset settings").onClick(() => {
      new ResetSettingsModal(app, async () => {
        plugin.settings = resetSettingsToDefaults(plugin.settings);
        await plugin.saveSettings();
        plugin.refreshTimerDurations();
        plugin.renderTimer();
        plugin.syncScrollFab();
        new import_obsidian18.Notice("Settings restored. Recall progress and research runs were kept.");
        onResetComplete();
      }).open();
    })
  );
}

// src/settings-tab.ts
var NotionToggleSettingTab = class extends import_obsidian19.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    var _a;
    const { containerEl } = this;
    containerEl.empty();
    renderSettingsReset(containerEl, this.app, this.plugin, () => this.display());
    new import_obsidian19.Setting(containerEl).setName("Auto-link note names while typing").setDesc("Likhe hue words bane note ke naam se match hon to [[link]] banenge. Voice linking alag rahegi.").addToggle((toggle) => toggle.setValue(this.plugin.settings.typedAutoLink).onChange(async (value) => {
      this.plugin.settings.typedAutoLink = value;
      await this.plugin.saveSettings();
    }));
    new import_obsidian19.Setting(containerEl).setName("Toggle colour").setDesc("Traffic-light colours for active recall: red = hard, yellow = revise, green = mastered. Plain = clean black Notion look.").addDropdown((dropdown) => {
      for (const c of TOGGLE_COLORS)
        dropdown.addOption(c.id, c.label);
      dropdown.setValue(this.plugin.settings.color);
      dropdown.onChange(async (value) => {
        this.plugin.settings.color = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Auto-numbering").setDesc('New toggles get 1., 2., 3., ... automatically \u2014 you never type the number. Use "Renumber toggles in note" to fix gaps.').addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.numberedByDefault);
      toggle.onChange(async (value) => {
        this.plugin.settings.numberedByDefault = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("MCQ options").setDesc("How many checkbox options a new MCQ toggle gets (2-6).").addSlider((slider) => {
      slider.setLimits(2, 6, 1).setDynamicTooltip();
      slider.setValue(this.plugin.settings.mcqOptionCount);
      slider.onChange(async (value) => {
        this.plugin.settings.mcqOptionCount = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Match the following rows").setDesc("How many rows a new match table gets (2-8).").addSlider((slider) => {
      slider.setLimits(2, 8, 1).setDynamicTooltip();
      slider.setValue(this.plugin.settings.matchRowCount);
      slider.onChange(async (value) => {
        this.plugin.settings.matchRowCount = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Auto-add Answer line").setDesc('Add an "**Answer:** " line inside new MCQ / match toggles.').addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.addAnswerLine);
      toggle.onChange(async (value) => {
        this.plugin.settings.addAnswerLine = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Default callout type").setDesc("Type used when inserting/wrapping toggles.").addDropdown((dropdown) => {
      for (const t of CALLOUT_TYPES) {
        dropdown.addOption(t, t);
      }
      dropdown.setValue(this.plugin.settings.calloutType);
      dropdown.onChange(async (value) => {
        this.plugin.settings.calloutType = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Default collapsed").setDesc("On: toggles start collapsed (answer hidden). Off: expanded.").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.defaultCollapsed);
      toggle.onChange(async (value) => {
        this.plugin.settings.defaultCollapsed = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Auto-continue on Enter").setDesc("Inside a toggle, Enter keeps writing the answer; Enter on an empty toggle line starts the NEXT toggle.").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.autoContinue);
      toggle.onChange(async (value) => {
        this.plugin.settings.autoContinue = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Toggle format").setDesc("Native callout (recommended, folds in Obsidian) or HTML <details>.").addDropdown((dropdown) => {
      dropdown.addOption("callout", "Native callout (> [!question]-)");
      dropdown.addOption("details", "HTML <details>");
      dropdown.setValue(this.plugin.settings.format);
      dropdown.onChange(async (value) => {
        this.plugin.settings.format = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Bold the question/summary").setDesc("Auto-wrap the title in **bold** (skips already-bold text).").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.boldSummary);
      toggle.onChange(async (value) => {
        this.plugin.settings.boldSummary = value;
        await this.plugin.saveSettings();
      });
    });
    renderNotionWritingSettings(containerEl, this.plugin);
    new import_obsidian19.Setting(containerEl).setName("Recall timer (Pomodoro)").setHeading();
    new import_obsidian19.Setting(containerEl).setName("Preset").setDesc("Pick a rhythm, or choose Custom and set your own minutes below.").addDropdown((dropdown) => {
      for (const p of POMODORO_PRESETS)
        dropdown.addOption(p.id, p.label);
      dropdown.setValue(this.plugin.settings.preset);
      dropdown.onChange(async (value) => {
        const resolved = resolvePreset(this.plugin.settings, value);
        Object.assign(this.plugin.settings, resolved);
        await this.plugin.saveSettings();
        this.plugin.refreshTimerDurations();
        this.display();
      });
    });
    const minuteSetting = (name, desc, get, set, min, max) => {
      new import_obsidian19.Setting(containerEl).setName(name).setDesc(desc).addSlider((slider) => {
        slider.setLimits(min, max, 1).setDynamicTooltip();
        slider.setValue(get());
        slider.onChange(async (value) => {
          set(clampMinutes(value, get()));
          this.plugin.settings.preset = "custom";
          await this.plugin.saveSettings();
          this.plugin.refreshTimerDurations();
        });
      });
    };
    minuteSetting(
      "Focus minutes",
      "Length of one recall/focus session.",
      () => this.plugin.settings.focusMinutes,
      (v) => this.plugin.settings.focusMinutes = v,
      5,
      90
    );
    minuteSetting(
      "Short break minutes",
      "Break after each focus session.",
      () => this.plugin.settings.shortBreakMinutes,
      (v) => this.plugin.settings.shortBreakMinutes = v,
      1,
      30
    );
    minuteSetting(
      "Long break minutes",
      "Break after a full cycle of focus sessions.",
      () => this.plugin.settings.longBreakMinutes,
      (v) => this.plugin.settings.longBreakMinutes = v,
      5,
      60
    );
    new import_obsidian19.Setting(containerEl).setName("Sessions before long break").setDesc("How many focus sessions make one cycle (1-8).").addSlider((slider) => {
      slider.setLimits(1, 8, 1).setDynamicTooltip();
      slider.setValue(this.plugin.settings.sessionsBeforeLongBreak);
      slider.onChange(async (value) => {
        this.plugin.settings.sessionsBeforeLongBreak = value;
        await this.plugin.saveSettings();
        this.plugin.renderTimer();
      });
    });
    const boolSetting = (name, desc, get, set) => {
      new import_obsidian19.Setting(containerEl).setName(name).setDesc(desc).addToggle((toggle) => {
        toggle.setValue(get());
        toggle.onChange(async (value) => {
          set(value);
          await this.plugin.saveSettings();
        });
      });
    };
    boolSetting(
      "Auto-start next phase",
      "When a phase ends, the next one starts by itself.",
      () => this.plugin.settings.autoStartNext,
      (v) => this.plugin.settings.autoStartNext = v
    );
    boolSetting(
      "Notice on phase end",
      "Show a notice with your \u{1F534}/\u{1F7E1}/\u{1F7E2} toggle counts when a phase ends.",
      () => this.plugin.settings.notifyOnPhaseEnd,
      (v) => this.plugin.settings.notifyOnPhaseEnd = v
    );
    boolSetting(
      "Vibrate / buzz on phase end",
      "Short vibration on mobile when a phase ends.",
      () => this.plugin.settings.soundOnPhaseEnd,
      (v) => this.plugin.settings.soundOnPhaseEnd = v
    );
    boolSetting(
      "Show timer on startup",
      "Float the timer as soon as Obsidian opens.",
      () => this.plugin.settings.showOnStartup,
      (v) => this.plugin.settings.showOnStartup = v
    );
    boolSetting(
      "Compact timer by default",
      "Show only the clock (small pill) \u2014 handy on mobile.",
      () => this.plugin.settings.compactByDefault,
      (v) => this.plugin.settings.compactByDefault = v
    );
    new import_obsidian19.Setting(containerEl).setName("Timer focus guard (v1.0.6)").setHeading();
    boolSetting(
      "Auto-pause when you leave",
      "Pause the running timer when Obsidian goes to the background or you switch away.",
      () => this.plugin.settings.autoPauseOnLeave,
      (v) => this.plugin.settings.autoPauseOnLeave = v
    );
    boolSetting(
      "Pin session to its note",
      "Only the note where the session started counts as focus time.",
      () => this.plugin.settings.pinToSessionNote,
      (v) => this.plugin.settings.pinToSessionNote = v
    );
    boolSetting(
      "Auto-resume when you return",
      "Continue automatically once you are back on the session note.",
      () => this.plugin.settings.autoResumeOnReturn,
      (v) => this.plugin.settings.autoResumeOnReturn = v
    );
    boolSetting(
      "Collapse toggles on break",
      "When a focus phase ends, hide every answer again for the next recall round.",
      () => this.plugin.settings.autoCollapseOnBreak,
      (v) => this.plugin.settings.autoCollapseOnBreak = v
    );
    new import_obsidian19.Setting(containerEl).setName("Idle pause (minutes)").setDesc("Pause the focus phase after this much inactivity. 0 turns it off.").addText((text) => {
      text.setPlaceholder("2").setValue(String(this.plugin.settings.idlePauseMinutes)).onChange(async (value) => {
        const n = Number.parseInt(value, 10);
        this.plugin.settings.idlePauseMinutes = Number.isFinite(n) ? Math.max(0, Math.min(120, n)) : 0;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Minimal mode & spaced repetition").setHeading();
    new import_obsidian19.Setting(containerEl).setName("Minimal command names").setDesc(
      'Keep 4 primary commands (Toggle, Colour, Recall, Review) clean and prefix everything else with "Advanced:" so the toolbar stays uncluttered. Restart Obsidian to refresh names.'
    ).addToggle(
      (tg) => tg.setValue(this.plugin.settings.minimalNames).onChange(async (v) => {
        this.plugin.settings.minimalNames = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Ask for a grade after each focus phase").setDesc("Shows Again / Hard / Good / Easy on the timer; SM-2 then calculates your next recall date automatically.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.autoReview).onChange(async (v) => {
        this.plugin.settings.autoReview = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Recall schedule").setDesc(
      `${scheduleStoreSummary(Object.keys((_a = this.plugin.settings.srs) != null ? _a : {}).length)} Schedules follow a note when you rename or move it (v1.0.8).`
    ).addButton((btn) => {
      btn.setButtonText("Clean up").onClick(async () => {
        const removed = await this.plugin.pruneSchedule();
        new import_obsidian19.Notice(
          removed > 0 ? `Removed ${removed} schedule${removed === 1 ? "" : "s"} for missing notes.` : "Nothing to clean up."
        );
        this.display();
      });
    }).addButton((btn) => {
      btn.setWarning().setButtonText("Clear all").onClick(async () => {
        this.plugin.settings.srs = {};
        await this.plugin.saveSettings();
        new import_obsidian19.Notice("Recall schedule cleared.");
        this.display();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Auto-scroll revision").setHeading();
    new import_obsidian19.Setting(containerEl).setName("Autoscroll running").setDesc(
      `ON = active note par autoscroll start, OFF = stop. Hotkey: ${hotkeyLabel(
        "smart-autoscroll"
      )} \xB7 reverse: ${hotkeyLabel("autoscroll-reverse")} \xB7 sheet: ${hotkeyLabel("autoscroll-sheet")}.`
    ).addToggle(
      (tg) => tg.setValue(this.plugin.autoScrollActive()).onChange(async (v) => {
        await this.plugin.setAutoScrollEnabled(v);
        tg.setValue(this.plugin.autoScrollActive());
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Hotkeys").setDesc(
      HOTKEYS.map((h) => `${h.id} \u2192 ${h.label}`).join("  \xB7  ") + "  \u2014 Settings \u2192 Hotkeys me badal sakte ho."
    );
    new import_obsidian19.Setting(containerEl).setName("Scroll speed").setDesc("Pixels per second while gliding to the next toggle.").addSlider(
      (sl) => sl.setLimits(SPEED_MIN, SPEED_MAX, SPEED_STEP).setValue(clampSpeed(this.plugin.settings.scrollSpeed)).setDynamicTooltip().onChange(async (v) => {
        this.plugin.settings.scrollSpeed = clampSpeed(v);
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Hold time on each toggle").setDesc("Seconds the opened toggle stays visible before moving on.").addSlider(
      (sl) => sl.setLimits(0, 30, 1).setValue(clampHold(this.plugin.settings.scrollHold)).setDynamicTooltip().onChange(async (v) => {
        this.plugin.settings.scrollHold = clampHold(v);
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Reverse direction").setDesc("Scroll bottom \u2192 top for fast backwards revision.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollReverse).onChange(async (v) => {
        this.plugin.settings.scrollReverse = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Colour filter").setDesc(
      `Stop only at these toggles \u2014 currently ${filterLabel(this.plugin.settings.scrollFilter)}.`
    ).addButton((btn) => {
      btn.setButtonText("Choose colours").onClick(() => {
        new ScrollFilterModal(this.app, this.plugin).open();
        this.display();
      });
    });
    new import_obsidian19.Setting(containerEl).setName("Open the toggle automatically").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollAutoOpen).onChange(async (v) => {
        this.plugin.settings.scrollAutoOpen = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Switch to Reading View while scrolling").setDesc("Uses Obsidian's stable reading surface, then restores Source View when the run ends.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollForceReading).onChange(async (v) => {
        this.plugin.settings.scrollForceReading = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Restore previous view after scrolling").setDesc("Return to Source View automatically when autoscroll stops.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollRestoreMode).onChange(async (v) => {
        this.plugin.settings.scrollRestoreMode = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Close it again when leaving").setDesc("Keeps active recall honest: only one answer is visible at a time.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollAutoClose).onChange(async (v) => {
        this.plugin.settings.scrollAutoClose = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Loop the note").setDesc("Start over from the other end instead of stopping.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollLoop).onChange(async (v) => {
        this.plugin.settings.scrollLoop = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Pause at").setDesc(
      `Which toggles the autoscroll stops at \u2014 currently ${modeLabel(this.plugin.modeConfig())}.`
    ).addButton(
      (btn) => btn.setButtonText("Choose mode").onClick(() => {
        new ScrollModeModal(this.app, this.plugin).open();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Pause for").setDesc(`Hold time on each stop \u2014 currently ${formatDwell(clampHold(this.plugin.settings.scrollHold))}.`).addButton(
      (btn) => btn.setButtonText("Choose time").onClick(() => {
        new ScrollDwellModal(this.app, this.plugin).open();
      })
    );
    renderThinkSettings(containerEl, this.plugin);
    new import_obsidian19.Setting(containerEl).setName("Speed presets").setDesc(`Multiplier of the reading speed \u2014 currently ${multiplierFromSpeed(this.plugin.settings.scrollSpeed)}x.`).addButton(
      (btn) => btn.setButtonText("Choose speed").onClick(() => {
        new ScrollSpeedModal(this.app, this.plugin).open();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Tall toggles screen-by-screen").setDesc("Long answers are read one screen at a time before the next toggle.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollChunkTall).onChange(async (v) => {
        this.plugin.settings.scrollChunkTall = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Advance by").setDesc("Choose whether Reading View pauses on toggles, full screens, or both.").addDropdown(
      (dd) => dd.addOptions({ toggles: "Toggles", screens: "Screens", both: "Toggles + screens" }).setValue(normalizeAdvanceBy(this.plugin.settings.scrollAdvanceBy)).onChange(async (v) => {
        this.plugin.settings.scrollAdvanceBy = normalizeAdvanceBy(v);
        this.plugin.reanchorAfterResize();
        await this.plugin.saveSettings();
      })
    );
    const mathSetting = new import_obsidian19.Setting(containerEl).setName("Screen calculation (live)").setDesc(this.plugin.screenPlanSummary());
    const refreshMath = () => mathSetting.setDesc(this.plugin.screenPlanSummary());
    new import_obsidian19.Setting(containerEl).setName("Screen overlap").setDesc("Keep this percentage of the previous screen visible while advancing.").addSlider(
      (sl) => sl.setLimits(0, 0.5, 0.05).setValue(clampScreenOverlap(this.plugin.settings.scrollScreenOverlap)).setDynamicTooltip().onChange(async (v) => {
        this.plugin.settings.scrollScreenOverlap = clampScreenOverlap(v);
        this.plugin.reanchorAfterResize();
        await this.plugin.saveSettings();
        refreshMath();
      })
    );
    renderScreenPause(containerEl, this.plugin);
    new import_obsidian19.Setting(containerEl).setName("Usable viewport").setDesc("Percentage of the live screen height used for one screenful on mobile and desktop.").addSlider(
      (sl) => sl.setLimits(0.5, 1, 0.05).setValue(clampViewportPct(this.plugin.settings.scrollViewportPct)).setDynamicTooltip().onChange(async (v) => {
        this.plugin.settings.scrollViewportPct = clampViewportPct(v);
        await this.plugin.saveSettings();
        this.plugin.reanchorAfterResize();
        refreshMath();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Stop position on screen").setDesc(
      "Where an auto-scroll stop parks. Middle keeps the toggle (and its answer) in the centre in portrait and landscape alike."
    ).addDropdown(
      (dd) => {
        var _a2;
        return dd.addOptions({ top: "Top edge", third: "Upper third", middle: "Middle (recommended)", lower: "Lower third" }).setValue((_a2 = this.plugin.settings.scrollStopAnchor) != null ? _a2 : "middle").onChange(async (v) => {
          this.plugin.settings.scrollStopAnchor = v;
          this.plugin.reanchorAfterResize();
          await this.plugin.saveSettings();
        });
      }
    );
    new import_obsidian19.Setting(containerEl).setName("Loop the route").setDesc("Route / shuffle runs restart from the beginning instead of stopping.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollLoopRoute).onChange(async (v) => {
        this.plugin.settings.scrollLoopRoute = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Auto-grade during shuffle").setDesc("Toggles you linger on come back sooner; quick ones move further away.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollAutoGrade).onChange(async (v) => {
        this.plugin.settings.scrollAutoGrade = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("New toggles mixed into shuffle").setDesc("0 = only revise old toggles, 1 = new ones first.").addSlider(
      (sl) => sl.setLimits(0, 1, 0.05).setValue(this.plugin.settings.scrollNewMix).setDynamicTooltip().onChange(async (v) => {
        this.plugin.settings.scrollNewMix = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Weak toggles / priority").setDesc("Why the shuffle picks what it picks \u2014 recall, difficulty and lapses per toggle.").addButton(
      (btn) => btn.setButtonText("Show stats").onClick(() => {
        new ScrollStatsModal(this.app, this.plugin).open();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Debug overlay").setDesc(
      "Shows the live loop state while autoscroll runs: position, direction, waypointReached / crossedTarget, dwell key and grade."
    ).addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollDebug).onChange(async (v) => {
        this.plugin.settings.scrollDebug = v;
        await this.plugin.saveSettings();
        this.plugin.syncScrollDebugOverlay();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Revision memory").setDesc("Forget what this note's shuffle learned about you.").addButton(
      (btn) => btn.setButtonText("Reset for this note").onClick(async () => {
        await this.plugin.resetScrollMemory();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Floating autoscroll button").setDesc(
      "Note khulte hi bottom-right me \u25B6 button \u2014 tap = start / pause, chhota \u2191/\u2193 chip = reverse, long-press = autoscroll sheet. Session chalne par bhi screen par rehta hai."
    ).addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollFab).onChange(async (v) => {
        this.plugin.settings.scrollFab = v;
        await this.plugin.saveSettings();
        this.plugin.syncScrollFab();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Classic control bar").setDesc(
      "OFF (default) = minimal UI: sirf floating \u25B6 aur \u2191/\u2193 button. ON = purani poori control bar (\u2212, +, filter, mode, \u23F1, \u2912, \u2715) bhi dikhegi."
    ).addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollBarClassic).onChange(async (v) => {
        this.plugin.settings.scrollBarClassic = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Quiet mode").setDesc(
      "ON (default) = autoscroll ke status popup (speed/direction/filter/plain-scroll) nahi dikhenge; sirf zaroori error notices aayenge."
    ).addToggle(
      (tg) => tg.setValue(this.plugin.settings.scrollQuiet).onChange(async (v) => {
        this.plugin.settings.scrollQuiet = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Mobile toolbar guide").setDesc("Sirf Toggle list aur Tools rakho; optional quick actions ke liye one-tap checklist.").addButton(
      (btn) => btn.setButtonText("Open guide").onClick(() => {
        new MobileToolbarGuideModal(this.app, this.plugin).open();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Quiz mode").setHeading();
    const qRow = new import_obsidian19.Setting(containerEl).setName("Time per question").setDesc(
      "How long before the answer is revealed (1s\u201312h). Write \u23F130, \u23F115m or \u23F12h in a toggle title to override it for that question."
    );
    addSecondsPicker(qRow, {
      sliderMin: QUIZ_SECONDS_MIN,
      sliderMax: 120,
      max: QUIZ_SECONDS_MAX,
      get: () => clampQuizSeconds(this.plugin.settings.quizSeconds),
      clamp: clampQuizSeconds,
      save: async (v) => {
        this.plugin.settings.quizSeconds = v;
        await this.plugin.saveSettings();
      }
    });
    const rRow = new import_obsidian19.Setting(containerEl).setName("Answer time").setDesc("How long the revealed answer stays open before the toggle closes (1s\u20131h).");
    addSecondsPicker(rRow, {
      sliderMin: 1,
      sliderMax: 60,
      max: REVEAL_SECONDS_MAX,
      get: () => clampRevealSeconds(this.plugin.settings.quizRevealSeconds),
      clamp: clampRevealSeconds,
      save: async (v) => {
        this.plugin.settings.quizRevealSeconds = v;
        await this.plugin.saveSettings();
      }
    });
    new import_obsidian19.Setting(containerEl).setName("Go to the next question automatically").addToggle(
      (tg) => tg.setValue(this.plugin.settings.quizAutoNext).onChange(async (v) => {
        this.plugin.settings.quizAutoNext = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Close the toggle after the answer").setDesc("Only one answer is visible at a time.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.quizCloseAfterReveal).onChange(async (v) => {
        this.plugin.settings.quizCloseAfterReveal = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Use the colour filter").setDesc("Quiz only the chosen colours instead of every toggle.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.quizUseColorFilter).onChange(async (v) => {
        this.plugin.settings.quizUseColorFilter = v;
        await this.plugin.saveSettings();
        this.display();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Quiz colours").setDesc(`Currently ${filterLabel(this.plugin.quizFilterColors())}.`).addButton(
      (b) => b.setButtonText("Choose").onClick(() => new QuizFilterModal(this.app, this.plugin).open())
    );
    new import_obsidian19.Setting(containerEl).setName("Minimal quiz UI").setDesc("Only the small timer ring on the question \u2014 no floating control strip.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.quizMinimalUi).onChange(async (v) => {
        this.plugin.settings.quizMinimalUi = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Loop the quiz").setDesc("Start again from the first question instead of finishing.").addToggle(
      (tg) => tg.setValue(this.plugin.settings.quizLoop).onChange(async (v) => {
        this.plugin.settings.quizLoop = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Log performance to perf-log.md").setDesc(
      'When on, "Performance report" also appends quiz-timer and scroll metrics to perf-log.md in your vault.'
    ).addToggle(
      (tg) => tg.setValue(this.plugin.settings.perfLog).onChange(async (v) => {
        this.plugin.settings.perfLog = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Notify when the time is up").addToggle(
      (tg) => tg.setValue(this.plugin.settings.quizBeepOnTimeUp).onChange(async (v) => {
        this.plugin.settings.quizBeepOnTimeUp = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian19.Setting(containerEl).setName("Reset timer position").setDesc("Bring the floating timer back to the top-left if it drifted off-screen.").addButton((btn) => {
      btn.setButtonText("Reset position").onClick(async () => {
        this.plugin.settings.timerX = 24;
        this.plugin.settings.timerY = 120;
        await this.plugin.saveSettings();
        this.plugin.hideTimer();
        this.plugin.showTimer();
      });
    });
    renderVoiceSettings(containerEl, this.plugin);
    renderResearchSettings(containerEl, this.plugin);
    renderOutlineSettings(containerEl, this.plugin);
  }
};

// src/sheet-modal.ts
var import_obsidian20 = require("obsidian");
var ScrollSheetModal = class extends import_obsidian20.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onClose() {
    this.contentEl.empty();
    this.plugin.scrollSheetOpen = false;
    this.plugin.syncScrollFab();
  }
  onOpen() {
    this.modalEl.addClass("ntt-sheet");
    this.setTitle("Autoscroll \u2014 quick controls");
    const s = this.plugin.settings;
    new import_obsidian20.Setting(this.contentEl).setName("Autoscroll").setDesc("ON = is note par autoscroll chalu, OFF = band. Screen ko dabaye rakho to jab tak hold hai scroll ruka rahega.").addToggle(
      (tg) => tg.setValue(this.plugin.autoScrollActive() && this.plugin.scrollRunning).onChange(async (v) => {
        await this.plugin.setAutoScrollEnabled(v);
        tg.setValue(this.plugin.autoScrollActive() && this.plugin.scrollRunning);
      })
    );
    renderThinkSettings(this.contentEl, this.plugin);
    new import_obsidian20.Setting(this.contentEl).setName("Quiz (timed question run)").setDesc("ON = timed quiz shuru \u2014 har toggle par timer, auto reveal, auto next.").addToggle(
      (tg) => tg.setValue(!!this.plugin.quizState).onChange((v) => {
        if (v)
          this.plugin.startQuizRun();
        else
          this.plugin.stopQuiz(true);
        tg.setValue(!!this.plugin.quizState);
      })
    );
    const qRow = new import_obsidian20.Setting(this.contentEl).setName("Quiz \u2014 time per question").setDesc(
      "Kitne second baad answer khud reveal ho (1s\u201312h). Title me \u23F130 / \u23F115m / \u23F12h likho to us question par wahi chalega."
    );
    addSecondsPicker(qRow, {
      sliderMin: QUIZ_SECONDS_MIN,
      sliderMax: 120,
      max: QUIZ_SECONDS_MAX,
      get: () => clampQuizSeconds(s.quizSeconds),
      clamp: clampQuizSeconds,
      save: async (v) => {
        s.quizSeconds = v;
        await this.plugin.saveSettings();
      }
    });
    const rRow = new import_obsidian20.Setting(this.contentEl).setName("Quiz \u2014 answer time").setDesc("Reveal hone ke baad answer kitni der khula rahe (1s\u20131h).");
    addSecondsPicker(rRow, {
      sliderMin: 1,
      sliderMax: 60,
      max: REVEAL_SECONDS_MAX,
      get: () => clampRevealSeconds(s.quizRevealSeconds),
      clamp: clampRevealSeconds,
      save: async (v) => {
        s.quizRevealSeconds = v;
        await this.plugin.saveSettings();
      }
    });
    new import_obsidian20.Setting(this.contentEl).setName("Quiz \u2014 auto next").setDesc("ON = answer ke baad agla question khud, OFF = wahin ruk jao.").addToggle(
      (tg) => tg.setValue(s.quizAutoNext).onChange(async (v) => {
        s.quizAutoNext = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Quiz \u2014 kaunse toggle").setDesc(`Abhi ${filterLabel(this.plugin.quizFilterColors())} \u2014 default, \u{1F534}, \u{1F7E1}, \u{1F7E2} \u2026`).addButton(
      (b) => b.setButtonText("Filter").onClick(() => {
        this.close();
        new QuizFilterModal(this.app, this.plugin).open();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Quiz \u2014 minimal UI").setDesc("Sirf question par chhota timer ring, koi floating box nahi.").addToggle(
      (tg) => tg.setValue(s.quizMinimalUi).onChange(async (v) => {
        s.quizMinimalUi = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Quiz \u2014 loop").setDesc("Aakhri question ke baad phir se question 1 se shuru.").addToggle(
      (tg) => tg.setValue(s.quizLoop).onChange(async (v) => {
        s.quizLoop = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Answers \u2014 open / close all").setDesc("Is note ke sabhi answer toggles ek tap me kholo ya band karo.").addButton(
      (b) => b.setButtonText("Open all").onClick(() => {
        this.plugin.setAllAnswersOpen(true);
      })
    ).addButton(
      (b) => b.setButtonText("Close all").onClick(() => {
        this.plugin.setAllAnswersOpen(false);
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Open with auto-quiz (answers stay open)").setDesc("ON = quiz shuru hote hi har answer khula rahega aur band nahi hoga.").addToggle(
      (tg) => tg.setValue(s.quizKeepAnswersOpen).onChange(async (v) => {
        s.quizKeepAnswersOpen = v;
        await this.plugin.saveSettings();
        this.plugin.refreshQuizAnswerVisibility();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Direction").setDesc("Forward = neeche ki taraf, Reverse = upar ki taraf scroll.").addToggle(
      (tg) => tg.setTooltip("Reverse (upar)").setValue(!!s.scrollReverse).onChange(async (v) => {
        await this.plugin.setScrollReverse(v);
        tg.setValue(!!this.plugin.settings.scrollReverse);
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Speed").setDesc(`Currently ${multiplierFromSpeed(s.scrollSpeed)}x.`).addButton(
      (btn) => btn.setButtonText("Choose").onClick(() => new ScrollSpeedModal(this.app, this.plugin).open())
    );
    new import_obsidian20.Setting(this.contentEl).setName("Smoothness").setDesc("Standard = whole pixels. Smooth / Ultra = sub-pixel glide + soft start after each stop (slow phone par khud Standard).").addDropdown(
      (dd) => {
        var _a;
        return dd.addOptions({ standard: "Standard", smooth: "Smooth", ultra: "Ultra" }).setValue((_a = s.scrollSmoothness) != null ? _a : "smooth").onChange(async (v) => {
          this.plugin.settings.scrollSmoothness = v;
          await this.plugin.saveSettings();
        });
      }
    );
    new import_obsidian20.Setting(this.contentEl).setName("Answer read time").setDesc("Answer khulne ke baad lamba answer utni der khula rahe: words \xF7 speed (max 30s). 0 = off.").addDropdown(
      (dd) => {
        var _a;
        return dd.addOptions({ "0": "Off", "2": "Slow (2 words/s)", "3": "Normal (3 words/s)", "5": "Fast (5 words/s)" }).setValue(String((_a = s.scrollReadWps) != null ? _a : 3)).onChange(async (v) => {
          this.plugin.settings.scrollReadWps = Number(v);
          await this.plugin.saveSettings();
        });
      }
    );
    new import_obsidian20.Setting(this.contentEl).setName("Pause for").setDesc(`Hold time \u2014 currently ${formatDwell(clampHold(s.scrollHold))}.`).addButton(
      (btn) => btn.setButtonText("Choose").onClick(() => new ScrollDwellModal(this.app, this.plugin).open())
    );
    new import_obsidian20.Setting(this.contentEl).setName("Pause at").setDesc(`Currently ${modeLabel(this.plugin.modeConfig())}.`).addButton(
      (btn) => btn.setButtonText("Choose").onClick(() => new ScrollModeModal(this.app, this.plugin).open())
    );
    new import_obsidian20.Setting(this.contentEl).setName("Colour filter").setDesc(`Currently ${filterLabel(s.scrollFilter)}.`).addButton(
      (btn) => btn.setButtonText("Choose").onClick(() => new ScrollFilterModal(this.app, this.plugin).open())
    );
    new import_obsidian20.Setting(this.contentEl).setName("Loop the note").setDesc("Note khatam hone par upar se dobara shuru.").addToggle(
      (tg) => tg.setValue(s.scrollLoop).onChange(async (v) => {
        this.plugin.settings.scrollLoop = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Open toggles automatically").setDesc("Scroll pahunchte hi band toggle khud khul jaye.").addToggle(
      (tg) => tg.setValue(s.scrollAutoOpen).onChange(async (v) => {
        this.plugin.settings.scrollAutoOpen = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Close them when leaving").setDesc("Aage badhne par khula toggle wapas band ho jaye.").addToggle(
      (tg) => tg.setValue(s.scrollAutoClose).onChange(async (v) => {
        this.plugin.settings.scrollAutoClose = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Tall toggles screen-by-screen").setDesc("Long answers are read one screen at a time before the next toggle.").addToggle(
      (tg) => tg.setValue(s.scrollChunkTall).onChange(async (v) => {
        this.plugin.settings.scrollChunkTall = v;
        await this.plugin.saveSettings();
        this.plugin.refreshScrollPlan();
        pause.setEnabled(v || normalizeAdvanceBy(this.plugin.settings.scrollAdvanceBy) !== "toggles");
      })
    );
    const pause = renderScreenPause(this.contentEl, this.plugin);
    new import_obsidian20.Setting(this.contentEl).setName("Advance by").setDesc("Toggles, full screens, or both in Reading View.").addDropdown(
      (dd) => dd.addOptions({ toggles: "Toggles", screens: "Screens", both: "Toggles + screens" }).setValue(normalizeAdvanceBy(s.scrollAdvanceBy)).onChange(async (v) => {
        this.plugin.settings.scrollAdvanceBy = normalizeAdvanceBy(v);
        pause.setEnabled(this.plugin.settings.scrollChunkTall || normalizeAdvanceBy(v) !== "toggles");
        await this.plugin.saveSettings();
        this.plugin.refreshScrollPlan();
      })
    );
    const mathSetting = new import_obsidian20.Setting(this.contentEl).setName("Screen calculation (live)").setDesc(this.plugin.screenPlanSummary());
    const refreshMath = () => mathSetting.setDesc(this.plugin.screenPlanSummary());
    new import_obsidian20.Setting(this.contentEl).setName("Screen overlap").setDesc("Keep part of the previous screen visible between stops.").addSlider(
      (sl) => sl.setLimits(0, 0.5, 0.05).setValue(clampScreenOverlap(s.scrollScreenOverlap)).setDynamicTooltip().onChange(async (v) => {
        this.plugin.settings.scrollScreenOverlap = clampScreenOverlap(v);
        await this.plugin.saveSettings();
        this.plugin.refreshScrollPlan();
        refreshMath();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Usable viewport").setDesc("Percentage of live screen height used for one screenful.").addSlider((sl) => sl.setLimits(0.5, 1, 0.05).setValue(clampViewportPct(s.scrollViewportPct)).setDynamicTooltip().onChange(async (v) => {
      this.plugin.settings.scrollViewportPct = clampViewportPct(v);
      await this.plugin.saveSettings();
      this.plugin.refreshScrollPlan();
      refreshMath();
    }));
    new import_obsidian20.Setting(this.contentEl).setName("Debug overlay").addToggle(
      (tg) => tg.setValue(s.scrollDebug).onChange(async (v) => {
        this.plugin.settings.scrollDebug = v;
        await this.plugin.saveSettings();
        this.plugin.syncScrollDebugOverlay();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("Quiet mode (no popups)").setDesc("ON = speed / direction / plain-scroll wale notice nahi dikhenge.").addToggle(
      (tg) => tg.setValue(s.scrollQuiet).onChange(async (v) => {
        this.plugin.settings.scrollQuiet = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian20.Setting(this.contentEl).setName("More").addButton(
      (btn) => btn.setButtonText("Go to first").onClick(() => {
        this.close();
        this.plugin.scrollToStart();
      })
    ).addButton(
      (btn) => btn.setButtonText("Stats").onClick(() => new ScrollStatsModal(this.app, this.plugin).open())
    ).addButton(
      (btn) => btn.setButtonText("Toolbar guide").onClick(() => new MobileToolbarGuideModal(this.app, this.plugin).open())
    );
  }
};

// src/research/commands.ts
var import_obsidian25 = require("obsidian");

// src/research/modals.ts
var import_obsidian21 = require("obsidian");
var KIND_OPTIONS = [
  {
    id: "answer",
    label: "Ask the web (cited answer)",
    hint: "A short answer with numbered sources, inserted as a toggle.",
    placeholder: "e.g. Why does the sky look red at sunset?",
    button: "Ask"
  },
  {
    id: "factcheck",
    label: "Fact-check a claim",
    hint: "Verdict, confidence, correction and the sources that decide it.",
    placeholder: "e.g. The Great Wall of China is visible from space.",
    button: "Check"
  },
  {
    id: "search",
    label: "Web search (excerpts \u2192 toggles)",
    hint: "One toggle per source with the relevant excerpt inside.",
    placeholder: "e.g. CRISPR base editing 2026 review",
    button: "Search"
  },
  {
    id: "quick",
    label: "Quick search (links list)",
    hint: "Fast ranked links with one-line snippets.",
    placeholder: "e.g. NEET 2026 syllabus changes",
    button: "Search"
  },
  {
    id: "recall",
    label: "Recall toggles (from text or topic)",
    hint: "Question toggles ready for quiz and spaced repetition.",
    placeholder: "Paste text, or type a topic like \u201CKrebs cycle\u201D",
    button: "Generate"
  }
];
var ResearchPromptModal = class extends import_obsidian21.Modal {
  constructor(app, defaults, onSubmit) {
    super(app);
    this.defaults = defaults;
    this.onSubmit = onSubmit;
    this.textarea = null;
    this.optionsEl = null;
    this.hintEl = null;
    this.submitBtn = null;
    this.kind = defaults.kind;
    this.text = defaults.text;
    this.effort = defaults.effort;
    this.mode = defaults.mode;
    this.recallCount = defaults.recallCount;
    this.recallStyle = defaults.recallStyle;
  }
  onOpen() {
    const { contentEl } = this;
    this.modalEl.addClass("ntt-research-modal");
    this.setTitle("Web research");
    new import_obsidian21.Setting(contentEl).setName("What do you want?").addDropdown((dd) => {
      for (const k of KIND_OPTIONS)
        dd.addOption(k.id, k.label);
      dd.setValue(this.kind).onChange((v) => {
        this.kind = v;
        this.renderKind();
      });
    });
    this.hintEl = contentEl.createDiv({ cls: "ntt-research-hint setting-item-description" });
    this.textarea = contentEl.createEl("textarea", { cls: "ntt-modal-input ntt-research-textarea" });
    this.textarea.rows = 4;
    this.textarea.value = this.text;
    this.textarea.addEventListener("input", () => {
      var _a, _b;
      this.text = (_b = (_a = this.textarea) == null ? void 0 : _a.value) != null ? _b : "";
      this.syncButton();
    });
    this.textarea.addEventListener("keydown", (ev) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
        ev.preventDefault();
        this.submit();
      }
    });
    this.optionsEl = contentEl.createDiv({ cls: "ntt-research-options" });
    const actions = contentEl.createDiv({ cls: "ntt-modal-actions" });
    const cancel = actions.createEl("button", { text: "Cancel" });
    cancel.onclick = () => this.close();
    this.submitBtn = actions.createEl("button", { cls: "mod-cta" });
    this.submitBtn.onclick = () => this.submit();
    this.renderKind();
    window.setTimeout(() => {
      var _a;
      return (_a = this.textarea) == null ? void 0 : _a.focus();
    }, 30);
  }
  renderKind() {
    var _a;
    const meta = (_a = KIND_OPTIONS.find((k) => k.id === this.kind)) != null ? _a : KIND_OPTIONS[0];
    if (this.hintEl)
      this.hintEl.setText(meta.hint);
    if (this.textarea)
      this.textarea.placeholder = meta.placeholder;
    if (this.submitBtn)
      this.submitBtn.setText(meta.button);
    const el2 = this.optionsEl;
    if (!el2)
      return;
    el2.empty();
    if (this.kind === "answer" || this.kind === "factcheck") {
      new import_obsidian21.Setting(el2).setName("Effort").setDesc("Low answers in seconds; high digs deeper and takes up to a minute.").addDropdown((dd) => {
        for (const [id, label2] of Object.entries(EFFORT_LABELS))
          dd.addOption(id, label2);
        dd.setValue(this.effort).onChange((v) => this.effort = v);
      });
    }
    if (this.kind === "search") {
      new import_obsidian21.Setting(el2).setName("Search mode").addDropdown((dd) => {
        for (const [id, label2] of Object.entries(SEARCH_MODE_LABELS))
          dd.addOption(id, label2);
        dd.setValue(this.mode).onChange((v) => this.mode = v);
      });
    }
    if (this.kind === "recall") {
      if (this.defaults.usingNote) {
        el2.createDiv({
          cls: "setting-item-description ntt-research-hint",
          text: "Nothing is selected, so the whole note is the source. Edit the box above to use a topic instead."
        });
      }
      new import_obsidian21.Setting(el2).setName("How many").addSlider((sl) => {
        sl.setLimits(3, 20, 1).setDynamicTooltip().setValue(this.recallCount).onChange((v) => this.recallCount = v);
      });
      new import_obsidian21.Setting(el2).setName("Style").addDropdown((dd) => {
        for (const [id, label2] of Object.entries(RECALL_STYLE_LABELS))
          dd.addOption(id, label2);
        dd.setValue(this.recallStyle).onChange((v) => this.recallStyle = v);
      });
    }
    this.syncButton();
  }
  syncButton() {
    if (!this.submitBtn)
      return;
    const ok = this.text.trim().length > 0 || this.kind === "recall" && !!this.defaults.usingNote;
    this.submitBtn.disabled = !ok;
  }
  submit() {
    var _a;
    if ((_a = this.submitBtn) == null ? void 0 : _a.disabled)
      return;
    this.onSubmit({
      kind: this.kind,
      text: this.text.trim(),
      effort: this.effort,
      mode: this.mode,
      recallCount: this.recallCount,
      recallStyle: this.recallStyle
    });
    this.close();
  }
  onClose() {
    this.contentEl.empty();
  }
};
var DeepResearchModal = class extends import_obsidian21.Modal {
  constructor(app, defaults, onSubmit) {
    super(app);
    this.onSubmit = onSubmit;
    this.processorDropdown = null;
    this.submitBtn = null;
    this.objective = defaults.objective;
    this.preset = defaults.preset;
    this.processor = PRESET_DEFAULT_PROCESSOR[defaults.preset];
  }
  onOpen() {
    const { contentEl } = this;
    this.modalEl.addClass("ntt-research-modal");
    this.setTitle("Deep research (runs in the background)");
    contentEl.createDiv({
      cls: "setting-item-description ntt-research-hint",
      text: "Describe what you want researched. You can close Obsidian \u2014 the result waits for you and a notice offers to insert it."
    });
    const ta = contentEl.createEl("textarea", { cls: "ntt-modal-input ntt-research-textarea" });
    ta.rows = 4;
    ta.value = this.objective;
    ta.placeholder = "e.g. Compare mRNA and viral-vector vaccine platforms for a first-year biology student";
    ta.addEventListener("input", () => {
      this.objective = ta.value;
      this.sync();
    });
    new import_obsidian21.Setting(contentEl).setName("Shape of the result").setDesc("Report, key facts, comparison, timeline or literature summary.").addDropdown((dd) => {
      for (const [id, label2] of Object.entries(PRESET_LABELS))
        dd.addOption(id, label2);
      dd.setValue(this.preset).onChange((v) => {
        var _a;
        this.preset = v;
        this.processor = PRESET_DEFAULT_PROCESSOR[this.preset];
        (_a = this.processorDropdown) == null ? void 0 : _a.setValue(this.processor);
      });
    });
    new import_obsidian21.Setting(contentEl).setName("Depth").setDesc("Deeper takes longer and costs more. The default suits the chosen shape.").addDropdown((dd) => {
      for (const [id, label2] of Object.entries(PROCESSOR_LABELS))
        dd.addOption(id, label2);
      dd.setValue(this.processor).onChange((v) => this.processor = v);
      this.processorDropdown = dd;
    });
    const actions = contentEl.createDiv({ cls: "ntt-modal-actions" });
    const cancel = actions.createEl("button", { text: "Cancel" });
    cancel.onclick = () => this.close();
    this.submitBtn = actions.createEl("button", { text: "Start research", cls: "mod-cta" });
    this.submitBtn.onclick = () => {
      if (this.objective.trim().length < 3)
        return;
      this.onSubmit({ objective: this.objective.trim(), preset: this.preset, processor: this.processor });
      this.close();
    };
    this.sync();
    window.setTimeout(() => ta.focus(), 30);
  }
  sync() {
    if (this.submitBtn)
      this.submitBtn.disabled = this.objective.trim().length < 3;
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/research/panel.ts
var import_obsidian24 = require("obsidian");

// src/research/dom.ts
function el(parent, tag, opts = {}) {
  const node = document.createElement(tag);
  if (opts.cls) {
    const classes = Array.isArray(opts.cls) ? opts.cls : opts.cls.split(/\s+/);
    for (const c of classes)
      if (c)
        node.classList.add(c);
  }
  if (opts.text != null)
    node.textContent = opts.text;
  if (opts.title)
    node.title = opts.title;
  if (opts.attrs)
    for (const [k, v] of Object.entries(opts.attrs))
      node.setAttribute(k, v);
  parent == null ? void 0 : parent.appendChild(node);
  return node;
}
function clear(node) {
  while (node.firstChild)
    node.removeChild(node.firstChild);
}
function button2(parent, text, onClick, opts = {}) {
  var _a;
  const b = el(parent, "button", { cls: opts.cls, text, title: opts.title });
  b.type = "button";
  b.setAttribute("aria-label", (_a = opts.label) != null ? _a : text);
  if (opts.cta)
    b.classList.add("mod-cta");
  if (opts.disabled)
    b.disabled = true;
  b.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    onClick();
  });
  return b;
}
function ago(iso, now = Date.now()) {
  const t = typeof iso === "number" ? iso : Date.parse(iso);
  if (!Number.isFinite(t))
    return "";
  const s = Math.max(0, Math.round((now - t) / 1e3));
  if (s < 60)
    return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60)
    return `${m} min`;
  const h = Math.round(m / 60);
  if (h < 48)
    return `${h} h`;
  return `${Math.round(h / 24)} d`;
}
function latencyLabel(ms3) {
  if (!Number.isFinite(ms3) || ms3 <= 0)
    return "";
  return ms3 < 1e3 ? `${Math.round(ms3)} ms` : `${(ms3 / 1e3).toFixed(ms3 < 1e4 ? 1 : 0)} s`;
}

// src/research/runs.ts
var MAX_TRACKED_RUNS = 20;
var MAX_STORED_MARKDOWN = 6e4;
var POLL_BASE_MS = 6e3;
var POLL_MAX_MS = 3e4;
function isActive(run) {
  return run.status === "queued" || run.status === "running";
}
function activeRuns(runs) {
  return runs.filter(isActive);
}
function nextPollDelayMs(attempt, base = POLL_BASE_MS, max = POLL_MAX_MS) {
  const n = Math.max(0, Math.floor(attempt));
  return Math.min(max, Math.round(base * Math.pow(1.5, n)));
}
function trackedFromRun(run) {
  return {
    runId: run.runId,
    objective: run.objective,
    preset: run.preset,
    processor: run.processor,
    notePath: run.notePath,
    status: run.status,
    createdAt: run.createdAt,
    markdown: run.result ? clipMarkdown(run.result.markdown) : null,
    error: run.error,
    consumed: false
  };
}
function clipMarkdown(md, max = MAX_STORED_MARKDOWN) {
  return md.length > max ? `${md.slice(0, max)}

_(truncated \u2014 reopen from the research panel for the full report)_` : md;
}
function upsertRun(runs, next, max = MAX_TRACKED_RUNS) {
  const idx = runs.findIndex((r) => r.runId === next.runId);
  const out = idx >= 0 ? runs.map((r, i) => i === idx ? { ...r, ...next } : r) : [...runs, next];
  return pruneRuns(out, max);
}
function applyPoll(runs, polled) {
  var _a;
  const existing = runs.find((r) => r.runId === polled.runId);
  const fresh = trackedFromRun(polled);
  return upsertRun(runs, { ...fresh, consumed: (_a = existing == null ? void 0 : existing.consumed) != null ? _a : false });
}
function markConsumed(runs, runId) {
  return runs.map((r) => r.runId === runId ? { ...r, consumed: true } : r);
}
function removeRun(runs, runId) {
  return runs.filter((r) => r.runId !== runId);
}
function pruneRuns(runs, max = MAX_TRACKED_RUNS) {
  if (runs.length <= max)
    return runs;
  const sorted = [...runs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const finished = sorted.filter((r) => !isActive(r));
  const active = sorted.filter(isActive);
  const keepFinished = finished.slice(Math.max(0, finished.length - Math.max(0, max - active.length)));
  const kept = [...active, ...keepFinished].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return kept.slice(Math.max(0, kept.length - max));
}
function sanitizeRuns(raw) {
  if (!Array.isArray(raw))
    return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== "object")
      continue;
    const r = item;
    if (typeof r.runId !== "string" || !r.runId)
      continue;
    out.push({
      runId: r.runId,
      objective: typeof r.objective === "string" ? r.objective : "",
      preset: isPreset(r.preset) ? r.preset : "report",
      processor: isProcessor(r.processor) ? r.processor : "core",
      notePath: typeof r.notePath === "string" ? r.notePath : null,
      status: isStatus(r.status) ? r.status : "running",
      createdAt: typeof r.createdAt === "string" ? r.createdAt : (/* @__PURE__ */ new Date(0)).toISOString(),
      markdown: typeof r.markdown === "string" ? clipMarkdown(r.markdown) : null,
      error: typeof r.error === "string" ? r.error : null,
      consumed: !!r.consumed
    });
  }
  return pruneRuns(out);
}
function isPreset(v) {
  return v === "report" || v === "key_facts" || v === "compare" || v === "timeline" || v === "literature";
}
function isProcessor(v) {
  return v === "lite" || v === "base" || v === "core" || v === "pro";
}
function isStatus(v) {
  return v === "queued" || v === "running" || v === "completed" || v === "failed" || v === "cancelled";
}
function runLabel(run, max = 64) {
  const text = run.objective.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}\u2026` : text || run.preset;
}

// src/research/service.ts
var import_obsidian23 = require("obsidian");

// src/research/format.ts
function toggleBlock(title, bodyLines2, style, calloutType2 = style.calloutType) {
  const cleanTitle2 = oneLine(title) || "Untitled";
  if (style.format === "details") {
    const openAttr = style.collapsed ? "" : " open";
    const inner = style.boldSummary ? `<b>${cleanTitle2}</b>` : cleanTitle2;
    const body2 = bodyLines2.join("\n").trim();
    return `<details${openAttr}>
<summary>${inner}</summary>

${body2}

</details>
`;
  }
  const fold = style.collapsed ? "-" : "+";
  const t = style.boldSummary && !cleanTitle2.startsWith("**") ? `**${cleanTitle2}**` : cleanTitle2;
  const body = bodyLines2.map((l) => l.trim().length ? `> ${l}` : ">").join("\n");
  return `> [!${calloutType2}]${fold} ${t}
${body}
`;
}
function oneLine(text) {
  return text.replace(/\s+/g, " ").trim();
}
function bodyLines(markdown) {
  return markdown.replace(/\r\n/g, "\n").trim().split("\n");
}
function sourceLine(s, index) {
  var _a;
  const title = oneLine((_a = s.title) != null ? _a : "") || hostnameOf(s.url);
  const n = index != null ? `${index}. ` : "- ";
  return `${n}[${escapeBrackets(title)}](${s.url})`;
}
function sourcesSection(sources, heading = "Sources") {
  const unique = dedupeByUrl(sources);
  if (!unique.length)
    return [];
  return ["", `**${heading}**`, ...unique.map((s, i) => sourceLine(s, i + 1))];
}
function dedupeByUrl(items) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const it of items) {
    if (!it.url || seen.has(it.url))
      continue;
    seen.add(it.url);
    out.push(it);
  }
  return out;
}
function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (e) {
    return url;
  }
}
function escapeBrackets(text) {
  return text.replace(/\[/g, "\\[").replace(/\]/g, "\\]");
}
function applyCitations(answer, citations) {
  var _a;
  const order = [];
  const indexFor = (c) => {
    let i = order.findIndex((s) => s.url === c.url);
    if (i < 0) {
      order.push({ url: c.url, title: c.title });
      i = order.length - 1;
    }
    return i + 1;
  };
  const positioned = citations.filter((c) => c.endIndex != null && c.endIndex >= 0 && c.endIndex <= answer.length).map((c) => ({ c, at: c.endIndex }));
  const byStart = [...positioned].sort((a, b) => a.at - b.at);
  const numbers = /* @__PURE__ */ new Map();
  for (const p of byStart)
    numbers.set(p.c, indexFor(p.c));
  for (const c of citations)
    if (!numbers.has(c))
      indexFor(c);
  let text = answer;
  const byEndDesc = [...positioned].sort((a, b) => b.at - a.at);
  const seenAt = /* @__PURE__ */ new Map();
  for (const p of byEndDesc) {
    const n = numbers.get(p.c);
    const set = (_a = seenAt.get(p.at)) != null ? _a : /* @__PURE__ */ new Set();
    if (set.has(n))
      continue;
    set.add(n);
    seenAt.set(p.at, set);
    text = `${text.slice(0, p.at)}[${n}]${text.slice(p.at)}`;
  }
  return { text, sources: order };
}
function formatAnswer(res, opts) {
  const { text, sources } = applyCitations(res.answer, res.citations);
  const allSources = dedupeByUrl([...sources, ...res.sources]);
  const body = [...bodyLines(text), ...opts.includeSources ? sourcesSection(allSources) : []];
  if (opts.insertStyle === "markdown")
    return `${body.join("\n")}
`;
  return toggleBlock(res.question, body, opts.style);
}
function formatFactCheck(res, opts) {
  const verdict = VERDICT_LABELS[res.verdict];
  const lines = [`**Verdict:** ${verdict} (${res.confidence} confidence)`, "", ...bodyLines(res.summary)];
  if (res.correction)
    lines.push("", `**Correction:** ${oneLine(res.correction)}`);
  if (opts.includeSources && res.sources.length) {
    lines.push("", "**Sources**");
    res.sources.forEach((s, i) => {
      lines.push(sourceLine(s, i + 1));
      if (s.quote)
        lines.push(`   > ${oneLine(s.quote)}`);
    });
  }
  if (opts.insertStyle === "markdown")
    return `**Claim:** ${oneLine(res.claim)}

${lines.join("\n")}
`;
  return toggleBlock(`Fact-check: ${res.claim}`, lines, opts.style, VERDICT_CALLOUT[res.verdict]);
}
function formatSearch(res, opts) {
  if (!res.results.length)
    return `_No results for "${oneLine(res.query)}"._
`;
  if (opts.insertStyle === "markdown") {
    const lines = res.results.map((r) => {
      const excerpt = r.excerpts[0] ? ` \u2014 ${oneLine(r.excerpts[0]).slice(0, 240)}` : "";
      return `- [${escapeBrackets(r.title)}](${r.url})${r.publishDate ? ` (${r.publishDate.slice(0, 10)})` : ""}${excerpt}`;
    });
    return `${lines.join("\n")}
`;
  }
  return res.results.map((r) => {
    const lines = [];
    for (const e of r.excerpts.slice(0, 3))
      lines.push(...bodyLines(e), "");
    lines.push(`Source: [${escapeBrackets(r.title)}](${r.url})${r.publishDate ? ` \xB7 ${r.publishDate.slice(0, 10)}` : ""}`);
    return toggleBlock(r.title, lines, opts.style);
  }).join("\n");
}
function formatPerplexity(res, opts) {
  if (!res.results.length)
    return `_No results for "${oneLine(res.query)}"._
`;
  const lines = res.results.map(
    (r) => `- [${escapeBrackets(r.title)}](${r.url})${r.date ? ` (${r.date.slice(0, 10)})` : ""}${r.snippet ? ` \u2014 ${oneLine(r.snippet).slice(0, 240)}` : ""}`
  );
  if (opts.insertStyle === "markdown")
    return `${lines.join("\n")}
`;
  return toggleBlock(`Quick search: ${res.query}`, lines, opts.style);
}
function formatExtract(res, opts) {
  const blocks = res.results.map((r) => {
    const content = r.fullContent ? bodyLines(r.fullContent) : r.excerpts.flatMap((e) => [...bodyLines(e), ""]);
    const lines = [...content, `Source: [${escapeBrackets(r.title)}](${r.url})${r.publishDate ? ` \xB7 ${r.publishDate.slice(0, 10)}` : ""}`];
    if (opts.insertStyle === "markdown")
      return `### ${r.title}

${lines.join("\n")}
`;
    return toggleBlock(r.title, lines, opts.style);
  });
  const failed = res.errors.map((e) => `- Could not read ${e.url} (${e.errorType}${e.httpStatus ? ` ${e.httpStatus}` : ""})`);
  return [...blocks, ...failed.length ? [failed.join("\n") + "\n"] : []].join("\n");
}
function formatRecallCard(card, style, kind, number) {
  var _a, _b;
  const num = number != null ? `${number}. ` : "";
  if (kind === "mcq" && ((_a = card.options) == null ? void 0 : _a.length)) {
    const letters = "ABCDEFGH";
    const lines2 = card.options.map((o, i) => {
      var _a2;
      return `- [ ] ${(_a2 = letters[i]) != null ? _a2 : i + 1}. ${oneLine(o)}`;
    });
    const correct = card.correctIndex != null && card.options[card.correctIndex] != null ? `${(_b = letters[card.correctIndex]) != null ? _b : card.correctIndex + 1}. ${oneLine(card.options[card.correctIndex])}` : oneLine(card.answer);
    lines2.push("", `**Answer:** ${correct}`);
    if (card.hint)
      lines2.push(`_Hint: ${oneLine(card.hint)}_`);
    return toggleBlock(`${num}${card.question}`, lines2, style);
  }
  const lines = bodyLines(card.answer);
  if (card.hint)
    lines.push("", `_Hint: ${oneLine(card.hint)}_`);
  return toggleBlock(`${num}${card.question}`, lines, style);
}
function formatRecall(res, opts) {
  var _a;
  const start = (_a = opts.startNumber) != null ? _a : 1;
  const cards = res.cards.map((c, i) => formatRecallCard(c, opts.style, res.style, opts.numbered ? start + i : void 0));
  const sources = opts.includeSources && res.sources.length ? [sourcesSection(res.sources).join("\n") + "\n"] : [];
  return [...cards, ...sources].join("\n");
}
function formatRun(run, opts) {
  var _a;
  const md = ((_a = run.markdown) != null ? _a : "").trim() || "_The report is empty._";
  if (opts.insertStyle === "markdown")
    return `${md}
`;
  const lines = bodyLines(md).map((l) => /^#{1,5}\s/.test(l) ? `#${l}` : l);
  return toggleBlock(run.objective, lines, opts.style);
}
function summarize(text, max = 80) {
  const t = oneLine(text);
  return t.length > max ? `${t.slice(0, max - 1)}\u2026` : t;
}

// src/research/transport.ts
var import_obsidian22 = require("obsidian");
function obsidianTransport2() {
  return async (req) => {
    var _a;
    if (typeof import_obsidian22.requestUrl === "function") {
      const res2 = await (0, import_obsidian22.requestUrl)({
        url: req.url,
        method: req.method,
        headers: req.headers,
        body: req.body,
        contentType: req.body ? "application/json" : void 0,
        throw: false
      });
      return { status: res2.status, text: (_a = res2.text) != null ? _a : "" };
    }
    const res = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body });
    return { status: res.status, text: await res.text() };
  };
}

// src/research/service.ts
var KIND_LABELS = {
  answer: "Ask the web",
  factcheck: "Fact-check",
  search: "Web search",
  quick: "Quick search",
  extract: "Read link",
  recall: "Recall toggles",
  deep: "Deep research"
};
var MAX_RESULTS = 30;
var ResearchService = class {
  constructor(host) {
    this.host = host;
    this.results = [];
    /** Kinds currently in flight (for spinners in the panel). */
    this.busy = /* @__PURE__ */ new Set();
    this.cache = new ResearchCache();
    this.listeners = /* @__PURE__ */ new Set();
    this.pollTimer = null;
    this.pollAttempts = /* @__PURE__ */ new Map();
    this.nextPollAt = /* @__PURE__ */ new Map();
    this.polling = false;
    this.seq = 0;
    host.settings.researchRuns = sanitizeRuns(host.settings.researchRuns);
  }
  /* ---------- wiring ---------- */
  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emit() {
    for (const fn of this.listeners)
      fn();
  }
  get configured() {
    return bridgeConfigured(this.host.settings);
  }
  client() {
    const s = this.host.settings;
    return new ResearchClient({
      bridgeUrl: s.researchBridgeUrl,
      pluginKey: s.researchPluginKey,
      transport: obsidianTransport2(),
      cache: s.researchCache ? this.cache : null,
      clientVersion: this.host.clientVersion
    });
  }
  clearCache() {
    this.cache.clear();
  }
  formatOptions() {
    const s = this.host.settings;
    const style = {
      calloutType: this.host.activeCallout(),
      collapsed: s.defaultCollapsed,
      boldSummary: s.boldSummary,
      format: s.format
    };
    return { style, insertStyle: s.researchInsertStyle, includeSources: s.researchIncludeSources };
  }
  plainOptions() {
    return { ...this.formatOptions(), insertStyle: "markdown" };
  }
  push(partial) {
    var _a, _b;
    const result = {
      ...partial,
      id: `r${++this.seq}`,
      createdAt: Date.now(),
      sourcePath: (_b = (_a = this.host.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _b : null
    };
    this.results.unshift(result);
    if (this.results.length > MAX_RESULTS)
      this.results.length = MAX_RESULTS;
    this.emit();
    return result;
  }
  /** Drop one result from the panel history. */
  forget(id) {
    const idx = this.results.findIndex((r) => r.id === id);
    if (idx < 0)
      return;
    this.results.splice(idx, 1);
    this.emit();
  }
  clearResults() {
    if (!this.results.length)
      return;
    this.results.length = 0;
    this.emit();
  }
  async guard(kind, work) {
    if (!this.configured)
      throw new ResearchError("not_configured", "Research bridge is not configured");
    this.busy.add(kind);
    this.emit();
    try {
      return await work();
    } finally {
      this.busy.delete(kind);
      this.emit();
    }
  }
  /* ---------- operations ---------- */
  async ask(question, opts = {}) {
    return this.guard("answer", async () => {
      var _a;
      const s = this.host.settings;
      const res = await this.client().answer({
        question,
        effort: (_a = opts.effort) != null ? _a : s.researchEffort,
        previousResponseId: opts.previousResponseId,
        instructions: s.researchLanguage ? `Answer in ${s.researchLanguage}. Be concise and cite sources.` : void 0
      });
      return this.push({
        kind: "answer",
        title: summarize(res.question),
        markdown: formatAnswer(res, this.formatOptions()),
        preview: formatAnswer(res, this.plainOptions()),
        cached: false,
        latencyMs: res.latencyMs,
        responseId: res.responseId
      });
    });
  }
  async factCheck(claim, context) {
    return this.guard("factcheck", async () => {
      const res = await this.client().factCheck({
        claim,
        context: (context == null ? void 0 : context.trim()) ? context.trim().slice(0, 4e3) : void 0,
        effort: this.host.settings.researchEffort
      });
      return this.push({
        kind: "factcheck",
        title: summarize(res.claim, 60),
        markdown: formatFactCheck(res, this.formatOptions()),
        preview: formatFactCheck(res, this.plainOptions()),
        cached: false,
        latencyMs: res.latencyMs,
        responseId: res.responseId
      });
    });
  }
  async search(query, opts = {}) {
    return this.guard("search", async () => {
      var _a, _b;
      const res = await this.client().search({
        query,
        mode: (_a = opts.mode) != null ? _a : this.host.settings.researchSearchMode,
        maxResults: (_b = opts.maxResults) != null ? _b : 6
      });
      return this.push({
        kind: "search",
        title: summarize(res.query),
        markdown: formatSearch(res, this.formatOptions()),
        preview: formatSearch(res, this.plainOptions()),
        cached: res.cached,
        latencyMs: res.latencyMs
      });
    });
  }
  async quickSearch(query, opts = {}) {
    return this.guard("quick", async () => {
      const res = await this.client().perplexity({ query, maxResults: 8, recency: opts.recency });
      return this.push({
        kind: "quick",
        title: summarize(res.query),
        markdown: formatPerplexity(res, this.formatOptions()),
        preview: formatPerplexity(res, this.plainOptions()),
        cached: res.cached,
        latencyMs: res.latencyMs
      });
    });
  }
  async extract(text, opts = {}) {
    const urls = extractUrls(text);
    if (!urls.length)
      throw new ResearchError("invalid_request", "No http(s) link found in the selection or on this line.");
    return this.guard("extract", async () => {
      var _a, _b;
      const res = await this.client().extract({
        urls,
        objective: opts.objective,
        fullContent: !!opts.fullContent,
        maxChars: opts.fullContent ? 12e3 : 4e3
      });
      return this.push({
        kind: "extract",
        title: urls.length === 1 ? summarize((_b = (_a = res.results[0]) == null ? void 0 : _a.title) != null ? _b : urls[0]) : `${urls.length} links`,
        markdown: formatExtract(res, this.formatOptions()),
        preview: formatExtract(res, this.plainOptions()),
        cached: false,
        latencyMs: res.latencyMs
      });
    });
  }
  async recall(input, opts = {}) {
    return this.guard("recall", async () => {
      var _a, _b;
      const s = this.host.settings;
      const res = await this.client().recall({
        text: input.text ? clipForRecall(input.text) : void 0,
        url: input.url,
        topic: input.topic,
        count: (_a = opts.count) != null ? _a : s.researchRecallCount,
        style: (_b = opts.style) != null ? _b : s.researchRecallStyle,
        language: s.researchLanguage || void 0
      });
      const fmt = { ...this.formatOptions(), insertStyle: "toggle", numbered: s.numberedByDefault, startNumber: opts.startNumber };
      const md = formatRecall(res, fmt);
      return this.push({
        kind: "recall",
        title: `${res.cards.length} ${res.style.toUpperCase()} cards \xB7 ${summarize(res.title, 50)}`,
        markdown: md,
        preview: md,
        cached: false,
        latencyMs: res.latencyMs
      });
    });
  }
  /* ---------- deep research (background) ---------- */
  get runs() {
    return this.host.settings.researchRuns;
  }
  async startDeepResearch(objective, opts = {}) {
    return this.guard("deep", async () => {
      var _a, _b, _c, _d, _e;
      const preset = (_a = opts.preset) != null ? _a : this.host.settings.researchDefaultPreset;
      const run = await this.client().createTask({
        objective,
        preset,
        processor: (_b = opts.processor) != null ? _b : PRESET_DEFAULT_PROCESSOR[preset],
        notePath: (_e = (_d = opts.notePath) != null ? _d : (_c = this.host.app.workspace.getActiveFile()) == null ? void 0 : _c.path) != null ? _e : void 0
      });
      const tracked = trackedFromRun(run);
      this.host.settings.researchRuns = upsertRun(this.runs, tracked);
      await this.host.saveSettings();
      this.nextPollAt.set(run.runId, Date.now() + nextPollDelayMs(0));
      this.ensurePolling();
      this.emit();
      return tracked;
    });
  }
  /** Poll one run now (panel refresh button / insert of a run without stored markdown). */
  async refreshRun(runId) {
    const polled = await this.client().pollTask(runId);
    return this.absorb(polled);
  }
  async absorb(polled) {
    var _a, _b;
    const before = this.runs.find((r) => r.runId === polled.runId);
    this.host.settings.researchRuns = applyPoll(this.runs, polled);
    await this.host.saveSettings();
    const after = (_a = this.runs.find((r) => r.runId === polled.runId)) != null ? _a : null;
    const wasActive = !!before && (before.status === "queued" || before.status === "running");
    if (after && wasActive && after.status === "completed") {
      this.announceFinished(after);
    } else if (after && wasActive && after.status === "failed") {
      new import_obsidian23.Notice(`Deep research failed: ${(_b = after.error) != null ? _b : "unknown error"}`, 8e3);
    }
    this.emit();
    return after;
  }
  announceFinished(run) {
    const notice = new import_obsidian23.Notice(`Deep research ready: ${runLabel(run, 48)}`, 0);
    const actions = notice.noticeEl.createDiv({ cls: "ntt-research-notice-actions" });
    const insert = actions.createEl("button", { text: "Insert", cls: "mod-cta" });
    insert.onclick = (ev) => {
      ev.stopPropagation();
      void this.insertRun(run.runId);
      notice.hide();
    };
    const later = actions.createEl("button", { text: "Later" });
    later.onclick = (ev) => {
      ev.stopPropagation();
      notice.hide();
    };
  }
  async dismissRun(runId) {
    this.host.settings.researchRuns = removeRun(this.runs, runId);
    this.nextPollAt.delete(runId);
    this.pollAttempts.delete(runId);
    await this.host.saveSettings();
    this.emit();
  }
  ensurePolling() {
    if (this.pollTimer != null)
      return;
    if (!activeRuns(this.runs).length)
      return;
    const now = Date.now();
    for (const r of activeRuns(this.runs))
      if (!this.nextPollAt.has(r.runId))
        this.nextPollAt.set(r.runId, now + 1500);
    this.pollTimer = window.setInterval(() => void this.pollTick(), 2e3);
    this.host.registerInterval(this.pollTimer);
  }
  stopPolling() {
    if (this.pollTimer != null)
      window.clearInterval(this.pollTimer);
    this.pollTimer = null;
  }
  async pollTick() {
    var _a;
    if (this.polling)
      return;
    const active = activeRuns(this.runs);
    if (!active.length) {
      this.stopPolling();
      return;
    }
    if (!this.configured)
      return;
    const now = Date.now();
    const due = active.filter((r) => {
      var _a2;
      return ((_a2 = this.nextPollAt.get(r.runId)) != null ? _a2 : 0) <= now;
    });
    if (!due.length)
      return;
    this.polling = true;
    try {
      for (const r of due) {
        const attempt = (_a = this.pollAttempts.get(r.runId)) != null ? _a : 0;
        try {
          const polled = await this.client().pollTask(r.runId);
          const after = await this.absorb(polled);
          if (after && (after.status === "queued" || after.status === "running")) {
            this.pollAttempts.set(r.runId, attempt + 1);
            this.nextPollAt.set(r.runId, Date.now() + nextPollDelayMs(attempt + 1));
          } else {
            this.pollAttempts.delete(r.runId);
            this.nextPollAt.delete(r.runId);
          }
        } catch (err) {
          if (err instanceof ResearchError && err.code === "not_found") {
            this.host.settings.researchRuns = upsertRun(this.runs, { ...r, status: "failed", error: "Run not found on the bridge" });
            await this.host.saveSettings();
            this.emit();
            continue;
          }
          const wait = err instanceof ResearchError && err.retryAfterSec ? err.retryAfterSec * 1e3 : nextPollDelayMs(attempt + 2);
          this.pollAttempts.set(r.runId, attempt + 1);
          this.nextPollAt.set(r.runId, Date.now() + wait);
        }
      }
    } finally {
      this.polling = false;
    }
  }
  dispose() {
    this.stopPolling();
    this.listeners.clear();
  }
  /* ---------- inserting ---------- */
  /**
   * The editor a result should land in. The focused note wins; when the panel
   * itself has focus, the note the result came from (or the most recently used
   * note) is used instead, so "Insert" from the side panel just works.
   */
  targetEditor(preferPath = null) {
    var _a, _b, _c, _d, _e, _f;
    const ws = this.host.app.workspace;
    const active = ws.getActiveViewOfType(import_obsidian23.MarkdownView);
    if ((active == null ? void 0 : active.editor) && (!preferPath || ((_a = active.file) == null ? void 0 : _a.path) === preferPath))
      return active.editor;
    const markdownLeaves = ws.getLeavesOfType("markdown");
    const views = markdownLeaves.map((l) => l.view).filter((v) => v instanceof import_obsidian23.MarkdownView);
    const byPath = preferPath ? views.find((v) => {
      var _a2;
      return ((_a2 = v.file) == null ? void 0 : _a2.path) === preferPath;
    }) : void 0;
    if (byPath == null ? void 0 : byPath.editor)
      return byPath.editor;
    const recent = (_c = (_b = ws.getMostRecentLeaf) == null ? void 0 : _b.call(ws)) == null ? void 0 : _c.view;
    if (recent instanceof import_obsidian23.MarkdownView && recent.editor)
      return recent.editor;
    return (_f = (_e = active == null ? void 0 : active.editor) != null ? _e : (_d = views[0]) == null ? void 0 : _d.editor) != null ? _f : null;
  }
  /** Insert markdown into the best editor, or append to `fallbackPath`. */
  async insertMarkdown(markdown, fallbackPath = null) {
    var _a, _b;
    const editor = this.targetEditor(fallbackPath);
    if (editor) {
      insertIntoEditor(editor, markdown, this.host.settings.researchInsertTarget);
      return true;
    }
    const path = (_b = fallbackPath != null ? fallbackPath : (_a = this.host.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _b : null;
    if (path) {
      const file = this.host.app.vault.getAbstractFileByPath(path);
      if (file instanceof import_obsidian23.TFile) {
        await this.host.app.vault.process(file, (data) => `${data.replace(/\s+$/, "")}

${markdown.trimEnd()}
`);
        new import_obsidian23.Notice(`Added to ${file.basename}`);
        return true;
      }
    }
    new import_obsidian23.Notice("Open a note first, then press Insert again.");
    return false;
  }
  async insertResult(result) {
    return this.insertMarkdown(result.markdown, result.sourcePath);
  }
  async insertRun(runId) {
    var _a, _b;
    let run = (_a = this.runs.find((r) => r.runId === runId)) != null ? _a : null;
    if (!run)
      return false;
    if (run.status !== "completed" || !run.markdown) {
      try {
        run = await this.refreshRun(runId);
      } catch (err) {
        new import_obsidian23.Notice(describeError(err), 8e3);
        return false;
      }
      if (!run || run.status !== "completed" || !run.markdown) {
        new import_obsidian23.Notice(
          (run == null ? void 0 : run.status) === "failed" ? `That run failed: ${(_b = run.error) != null ? _b : "unknown error"}` : "Still running \u2014 try again in a minute."
        );
        return false;
      }
    }
    const ok = await this.insertMarkdown(formatRun(run, this.formatOptions()), run.notePath);
    if (ok) {
      this.host.settings.researchRuns = markConsumed(this.runs, runId);
      await this.host.saveSettings();
      this.emit();
    }
    return ok;
  }
  /** Copy a result to the clipboard (panel "Copy" button). */
  async copy(markdown) {
    try {
      await navigator.clipboard.writeText(markdown);
      new import_obsidian23.Notice("Copied as markdown");
    } catch (e) {
      new import_obsidian23.Notice("Clipboard is not available here");
    }
  }
  /** Text the reader most likely means: selection, else the current line. */
  contextText(editor) {
    if (!editor)
      return { text: "", fromSelection: false };
    const sel = editor.getSelection();
    if (sel.trim())
      return { text: sel.trim(), fromSelection: true };
    const line = editor.getLine(editor.getCursor().line);
    return { text: cleanLine(line), fromSelection: false };
  }
  /** Whole note body (for "recall toggles from this note"). */
  noteText(editor) {
    return editor ? editor.getValue() : "";
  }
  nextNumber(editor) {
    if (!editor || !this.host.settings.numberedByDefault)
      return void 0;
    return this.host.nextNumberAt(editor, editor.getCursor().line);
  }
};
function cleanLine(line) {
  return line.replace(/^>\s*\[![^\]]+\][+-]?\s*/, "").replace(/^>\s?/, "").replace(/^\s*(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?/, "").replace(/^#+\s+/, "").replace(/<\/?(?:summary|b|details)[^>]*>/g, "").replace(/\*\*/g, "").trim();
}
function recallInput(typed, noteText) {
  const t = typed.trim();
  if (t) {
    if (/^https?:\/\/\S+$/.test(t))
      return { url: t };
    if (t.length > 400 || /\n/.test(t))
      return { text: t };
    return { topic: t };
  }
  const note = noteText.trim();
  return note ? { text: note } : null;
}
function insertIntoEditor(editor, markdown, target) {
  const text = markdown.endsWith("\n") ? markdown : `${markdown}
`;
  if (target === "end") {
    const last = editor.lastLine();
    const tail = editor.getLine(last);
    const prefix = tail.trim().length ? "\n\n" : "\n";
    editor.replaceRange(`${prefix}${text}`, { line: last, ch: tail.length });
    editor.setCursor({ line: editor.lastLine(), ch: 0 });
    return;
  }
  const cursor = editor.getCursor();
  const current = editor.getLine(cursor.line);
  const hasText = current.trim().length > 0;
  const block = hasText ? `
${text}` : text;
  editor.replaceRange(block, { line: cursor.line, ch: current.length });
  const added = block.split("\n").length - 1;
  editor.setCursor({ line: cursor.line + added, ch: 0 });
}

// src/research/panel.ts
var RESEARCH_VIEW_TYPE = "notion-toggle-research";
var RESEARCH_VIEW_ICON = "globe";
var COMPOSER_KINDS = [
  { id: "answer", label: "Ask the web", placeholder: "A question \u2014 you get a short cited answer", button: "Ask" },
  { id: "factcheck", label: "Fact-check", placeholder: "A claim to verify", button: "Check" },
  { id: "search", label: "Web search", placeholder: "Keywords \u2014 one toggle per source", button: "Search" },
  { id: "quick", label: "Quick search", placeholder: "Keywords \u2014 a fast list of links", button: "Search" },
  { id: "extract", label: "Read link", placeholder: "Paste one or more links", button: "Read" },
  { id: "recall", label: "Recall toggles", placeholder: "A topic, a link, or pasted text (empty = whole note)", button: "Generate" }
];
var ResearchView = class extends import_obsidian24.ItemView {
  constructor(leaf, host) {
    super(leaf);
    this.host = host;
    this.unsubscribe = null;
    this.kind = "answer";
    this.text = "";
    this.expanded = /* @__PURE__ */ new Set();
    this.textarea = null;
    this.statusEl = null;
    this.goBtn = null;
    this.setupEl = null;
    this.busyEl = null;
    this.runsEl = null;
    this.resultsEl = null;
    this.submitting = false;
    this.notify = (err) => {
      new import_obsidian24.Notice(describeError(err), 8e3);
    };
  }
  getViewType() {
    return RESEARCH_VIEW_TYPE;
  }
  getDisplayText() {
    return "Research";
  }
  getIcon() {
    return RESEARCH_VIEW_ICON;
  }
  async onOpen() {
    const root = this.contentEl;
    clear(root);
    root.classList.add("ntt-research-panel");
    this.buildHeader(root);
    this.buildComposer(root);
    this.setupEl = el(root, "div", { cls: "ntt-rp-setup" });
    this.busyEl = el(root, "div", { cls: "ntt-rp-busy", attrs: { role: "status", "aria-live": "polite" } });
    this.runsEl = el(root, "section", { cls: "ntt-rp-section ntt-rp-runs" });
    this.resultsEl = el(root, "section", { cls: "ntt-rp-section ntt-rp-results" });
    this.unsubscribe = this.host.research.onChange(() => this.refresh());
    this.refresh();
    this.host.research.ensurePolling();
  }
  async onClose() {
    var _a;
    (_a = this.unsubscribe) == null ? void 0 : _a.call(this);
    this.unsubscribe = null;
    clear(this.contentEl);
  }
  /* ---------- static chrome ---------- */
  buildHeader(root) {
    const header2 = el(root, "div", { cls: "ntt-rp-header" });
    const title = el(header2, "div", { cls: "ntt-rp-title" });
    const icon = el(title, "span", { cls: "ntt-rp-title-icon", attrs: { "aria-hidden": "true" } });
    this.safeIcon(icon, RESEARCH_VIEW_ICON);
    el(title, "span", { text: "Research" });
    this.statusEl = el(header2, "span", { cls: "ntt-rp-status" });
    this.iconButton(header2, "refresh-cw", "Refresh runs", () => void this.refreshRuns());
    this.iconButton(header2, "settings", "Research settings", () => this.host.openSettings());
  }
  buildComposer(root) {
    const box = el(root, "div", { cls: "ntt-rp-composer" });
    const select = el(box, "select", { cls: "dropdown ntt-rp-kind", attrs: { "aria-label": "What to do" } });
    for (const k of COMPOSER_KINDS) {
      const opt = el(select, "option", { text: k.label });
      opt.value = k.id;
    }
    select.value = this.kind;
    select.addEventListener("change", () => {
      this.kind = select.value;
      this.syncComposer();
    });
    this.textarea = el(box, "textarea", { cls: "ntt-rp-input", attrs: { rows: "3", "aria-label": "Research input" } });
    this.textarea.addEventListener("input", () => {
      var _a, _b;
      this.text = (_b = (_a = this.textarea) == null ? void 0 : _a.value) != null ? _b : "";
      this.syncComposer();
    });
    this.textarea.addEventListener("keydown", (ev) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
        ev.preventDefault();
        void this.submit();
      }
    });
    const actions = el(box, "div", { cls: "ntt-rp-actions" });
    button2(actions, "Use selection", () => this.useSelection(), { cls: "ntt-rp-grow", title: "Copy the selected text (or current line) from the note" });
    button2(actions, "Deep\u2026", () => this.openDeep(), { label: "Start deep research", title: "Long-form research that runs in the background" });
    this.goBtn = button2(actions, "Ask", () => void this.submit(), { cta: true, label: "Run research" });
    this.syncComposer();
  }
  syncComposer() {
    var _a;
    const meta = (_a = COMPOSER_KINDS.find((k) => k.id === this.kind)) != null ? _a : COMPOSER_KINDS[0];
    if (this.textarea)
      this.textarea.placeholder = meta.placeholder;
    if (this.goBtn) {
      this.goBtn.textContent = meta.button;
      const noteOk = this.kind === "recall" && !!this.noteEditor();
      this.goBtn.disabled = this.submitting || !(this.text.trim().length > 0 || noteOk);
    }
  }
  /* ---------- dynamic sections ---------- */
  refresh() {
    this.renderStatus();
    this.renderSetup();
    this.renderBusy();
    this.renderRuns();
    this.renderResults();
    this.syncComposer();
  }
  renderStatus() {
    const s = this.statusEl;
    if (!s)
      return;
    const ok = this.host.research.configured;
    s.textContent = ok ? "Connected" : "Not set up";
    s.classList.toggle("is-ok", ok);
    s.classList.toggle("is-off", !ok);
  }
  renderSetup() {
    const box = this.setupEl;
    if (!box)
      return;
    clear(box);
    if (this.host.research.configured) {
      box.style.display = "none";
      return;
    }
    box.style.display = "";
    el(box, "div", { cls: "ntt-rp-setup-title", text: "Connect your research bridge" });
    el(box, "div", {
      cls: "ntt-rp-setup-text",
      text: "Paste the bridge URL and a plugin key in settings. Then ask the web, fact-check, search and turn any text into recall toggles \u2014 right from this panel."
    });
    const row = el(box, "div", { cls: "ntt-rp-actions" });
    button2(row, "Open settings", () => this.host.openSettings(), { cta: true });
  }
  renderBusy() {
    const box = this.busyEl;
    if (!box)
      return;
    clear(box);
    const busy = [...this.host.research.busy];
    if (!busy.length) {
      box.style.display = "none";
      return;
    }
    box.style.display = "";
    el(box, "span", { cls: "ntt-rp-dot is-running", attrs: { "aria-hidden": "true" } });
    el(box, "span", { text: `Researching\u2026 ${busy.map((k) => KIND_LABELS[k]).join(", ")}` });
  }
  renderRuns() {
    const box = this.runsEl;
    if (!box)
      return;
    clear(box);
    const runs = [...this.host.research.runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (!runs.length) {
      box.style.display = "none";
      return;
    }
    box.style.display = "";
    const head = el(box, "div", { cls: "ntt-rp-section-title" });
    el(head, "span", { text: "Deep research" });
    const active = runs.filter(isActive).length;
    if (active)
      el(head, "span", { cls: "ntt-rp-chip", text: `${active} running` });
    for (const run of runs)
      this.renderRun(box, run);
  }
  renderRun(parent, run) {
    const row = el(parent, "div", { cls: `ntt-rp-run is-${run.status}` });
    row.dataset["runId"] = run.runId;
    const head = el(row, "div", { cls: "ntt-rp-run-head" });
    el(head, "span", { cls: `ntt-rp-dot is-${run.status}`, attrs: { "aria-hidden": "true" } });
    el(head, "span", { cls: "ntt-rp-run-label", text: runLabel(run, 90) });
    const meta = el(row, "div", { cls: "ntt-rp-meta" });
    const parts = [PRESET_LABELS[run.preset], PROCESSOR_LABELS[run.processor].split(" \u2014 ")[0], statusLabel(run), `${ago(run.createdAt)} ago`];
    meta.textContent = parts.filter(Boolean).join(" \xB7 ");
    if (run.status === "failed" && run.error)
      el(row, "div", { cls: "ntt-rp-error", text: run.error });
    if (run.status === "completed" && run.consumed)
      el(row, "div", { cls: "ntt-rp-meta", text: "Inserted" });
    const actions = el(row, "div", { cls: "ntt-rp-actions" });
    if (run.status === "completed") {
      button2(actions, run.consumed ? "Insert again" : "Insert", () => void this.host.research.insertRun(run.runId).catch(this.notify), {
        cta: !run.consumed
      });
      button2(actions, "Copy", () => void this.copyRun(run));
    } else if (isActive(run)) {
      button2(actions, "Check now", () => void this.host.research.refreshRun(run.runId).catch(this.notify));
    }
    button2(actions, "Dismiss", () => void this.host.research.dismissRun(run.runId), { label: "Dismiss this run" });
  }
  renderResults() {
    const box = this.resultsEl;
    if (!box)
      return;
    clear(box);
    const results = this.host.research.results;
    const head = el(box, "div", { cls: "ntt-rp-section-title" });
    el(head, "span", { text: "Results" });
    if (results.length) {
      el(head, "span", { cls: "ntt-rp-chip", text: String(results.length) });
      const spacer = el(head, "span", { cls: "ntt-rp-grow" });
      spacer.setAttribute("aria-hidden", "true");
      button2(head, "Clear", () => this.host.research.clearResults(), { cls: "ntt-rp-link", label: "Clear all results" });
    }
    if (!results.length) {
      el(box, "div", {
        cls: "ntt-rp-empty",
        text: this.host.research.configured ? "Nothing yet. Type above, or select text in a note and use \u201CUse selection\u201D." : "Results will appear here once the bridge is connected."
      });
      return;
    }
    for (const r of results)
      this.renderResult(box, r);
  }
  renderResult(parent, r) {
    var _a;
    const card = el(parent, "article", { cls: `ntt-rp-card is-${r.kind}` });
    card.dataset["resultId"] = r.id;
    const head = el(card, "div", { cls: "ntt-rp-card-head" });
    el(head, "span", { cls: "ntt-rp-chip", text: KIND_LABELS[r.kind] });
    const meta = [latencyLabel(r.latencyMs), r.cached ? "cached" : "", `${ago(r.createdAt)} ago`].filter(Boolean).join(" \xB7 ");
    el(head, "span", { cls: "ntt-rp-meta", text: meta });
    el(card, "div", { cls: "ntt-rp-card-title", text: r.title });
    const open = this.expanded.has(r.id);
    const actions = el(card, "div", { cls: "ntt-rp-actions" });
    button2(actions, "Insert", () => void this.host.research.insertResult(r).catch(this.notify), { cta: true, label: `Insert \u201C${r.title}\u201D into the note` });
    button2(actions, "Copy", () => void this.host.research.copy(r.markdown), { label: "Copy as markdown" });
    if (r.kind === "answer" && r.responseId)
      button2(actions, "Follow-up", () => this.followUp(r), { title: "Ask another question in the same thread" });
    button2(actions, open ? "Hide" : "Show", () => this.toggleExpanded(r.id), { label: open ? "Hide preview" : "Show preview" });
    button2(actions, "\xD7", () => this.host.research.forget(r.id), { cls: "ntt-rp-close", label: "Remove this result" });
    if (open) {
      const body = el(card, "div", { cls: "ntt-rp-card-body markdown-rendered" });
      void this.renderMarkdown(body, r.preview, (_a = r.sourcePath) != null ? _a : "");
    }
  }
  toggleExpanded(id) {
    if (this.expanded.has(id))
      this.expanded.delete(id);
    else
      this.expanded.add(id);
    this.renderResults();
  }
  async renderMarkdown(target, markdown, sourcePath) {
    try {
      await import_obsidian24.MarkdownRenderer.render(this.app, markdown, target, sourcePath, this);
    } catch (e) {
      target.textContent = markdown;
    }
    if (!target.childNodes.length)
      target.textContent = markdown;
  }
  /* ---------- actions ---------- */
  /** The note editor a panel action should read from (never the panel itself). */
  noteEditor() {
    return this.host.research.targetEditor(null);
  }
  useSelection() {
    var _a;
    const editor = this.noteEditor();
    const ctx = this.host.research.contextText(editor);
    if (!ctx.text) {
      new import_obsidian24.Notice("Select some text in a note first.");
      return;
    }
    this.text = ctx.text;
    if (this.textarea)
      this.textarea.value = ctx.text;
    this.syncComposer();
    (_a = this.textarea) == null ? void 0 : _a.focus();
  }
  async submit() {
    var _a, _b;
    if (this.submitting)
      return;
    const svc = this.host.research;
    const text = this.text.trim();
    const editor = this.noteEditor();
    if (!svc.configured) {
      new import_obsidian24.Notice(describeError(new Error("Research bridge is not configured")));
      this.host.openSettings();
      return;
    }
    this.submitting = true;
    this.syncComposer();
    try {
      switch (this.kind) {
        case "answer":
          if (!text)
            return;
          await svc.ask(text);
          break;
        case "factcheck":
          if (!text)
            return;
          await svc.factCheck(text);
          break;
        case "search":
          if (!text)
            return;
          await svc.search(text);
          break;
        case "quick":
          if (!text)
            return;
          await svc.quickSearch(text);
          break;
        case "extract": {
          const source = text || (editor ? editor.getLine(editor.getCursor().line) : "");
          if (!extractUrls(source).length) {
            new import_obsidian24.Notice("Paste a link first.");
            return;
          }
          await svc.extract(source);
          break;
        }
        case "recall": {
          const input = recallInput(text, svc.noteText(editor));
          if (!input) {
            new import_obsidian24.Notice("Type a topic or open a note first.");
            return;
          }
          await svc.recall(input, { startNumber: svc.nextNumber(editor) });
          break;
        }
      }
      this.text = "";
      if (this.textarea)
        this.textarea.value = "";
      this.expanded.add((_b = (_a = svc.results[0]) == null ? void 0 : _a.id) != null ? _b : "");
    } catch (err) {
      this.notify(err);
    } finally {
      this.submitting = false;
      this.refresh();
    }
  }
  followUp(prev) {
    new ResearchPromptModal(
      this.app,
      {
        kind: "answer",
        text: "",
        effort: this.host.settings.researchEffort,
        mode: this.host.settings.researchSearchMode,
        recallCount: this.host.settings.researchRecallCount,
        recallStyle: this.host.settings.researchRecallStyle
      },
      (r) => {
        if (r.kind !== "answer")
          return;
        this.host.research.ask(r.text, { effort: r.effort, previousResponseId: prev.responseId }).then((res) => this.expanded.add(res.id)).catch(this.notify);
      }
    ).open();
  }
  openDeep() {
    const editor = this.noteEditor();
    const ctx = this.host.research.contextText(editor);
    new DeepResearchModal(
      this.app,
      { objective: this.text.trim() || (ctx.fromSelection ? ctx.text : ""), preset: this.host.settings.researchDefaultPreset },
      (r) => {
        this.host.research.startDeepResearch(r.objective, { preset: r.preset, processor: r.processor }).then(() => new import_obsidian24.Notice("Deep research started \u2014 this panel shows its progress.", 5e3)).catch(this.notify);
      }
    ).open();
  }
  async refreshRuns() {
    const active = this.host.research.runs.filter(isActive);
    if (!active.length) {
      new import_obsidian24.Notice("No deep research is running.");
      return;
    }
    for (const run of active) {
      try {
        await this.host.research.refreshRun(run.runId);
      } catch (err) {
        this.notify(err);
        break;
      }
    }
  }
  async copyRun(run) {
    if (!run.markdown) {
      new import_obsidian24.Notice("The report is not stored on this device \u2014 press Insert to fetch it.");
      return;
    }
    await this.host.research.copy(run.markdown);
  }
  /* ---------- small helpers ---------- */
  iconButton(parent, icon, label2, onClick) {
    var _a;
    const b = button2(parent, "", onClick, { cls: "clickable-icon ntt-rp-iconbtn", label: label2, title: label2 });
    this.safeIcon(b, icon);
    if (!b.childNodes.length)
      b.textContent = (_a = label2[0]) != null ? _a : "\u2022";
    return b;
  }
  safeIcon(target, icon) {
    try {
      if (typeof import_obsidian24.setIcon === "function")
        (0, import_obsidian24.setIcon)(target, icon);
    } catch (e) {
    }
  }
};
function statusLabel(run) {
  switch (run.status) {
    case "queued":
      return "Queued";
    case "running":
      return "Running";
    case "completed":
      return "Ready";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
  }
}

// src/research/commands.ts
function registerResearchCommands(plugin) {
  const svc = plugin.research;
  const notify = (err) => new import_obsidian25.Notice(describeError(err), 8e3);
  const runAndInsert = async (editor, work) => {
    const notice = new import_obsidian25.Notice("Researching\u2026", 0);
    try {
      const result = await work();
      notice.hide();
      if (editor) {
        insertIntoEditor(editor, result.markdown, plugin.settings.researchInsertTarget);
      } else {
        await svc.insertMarkdown(result.markdown);
      }
    } catch (err) {
      notice.hide();
      notify(err);
    }
  };
  const openPrompt = (kind, editor) => {
    const ctx = svc.contextText(editor);
    const usingNote = kind === "recall" && !ctx.fromSelection;
    new ResearchPromptModal(
      plugin.app,
      {
        kind,
        text: ctx.fromSelection ? ctx.text : kind === "recall" ? "" : ctx.text,
        effort: plugin.settings.researchEffort,
        mode: plugin.settings.researchSearchMode,
        recallCount: plugin.settings.researchRecallCount,
        recallStyle: plugin.settings.researchRecallStyle,
        usingNote
      },
      (r) => void handlePrompt(r, editor, usingNote)
    ).open();
  };
  const handlePrompt = async (r, editor, usingNote) => {
    switch (r.kind) {
      case "answer":
        return runAndInsert(editor, () => svc.ask(r.text, { effort: r.effort }));
      case "factcheck":
        return runAndInsert(editor, () => svc.factCheck(r.text, editor ? nearbyContext(editor) : void 0));
      case "search":
        return runAndInsert(editor, () => svc.search(r.text, { mode: r.mode }));
      case "quick":
        return runAndInsert(editor, () => svc.quickSearch(r.text));
      case "recall": {
        const input = recallInput(r.text, usingNote ? svc.noteText(editor) : "");
        if (!input) {
          new import_obsidian25.Notice("Type a topic or select some text first.");
          return;
        }
        return runAndInsert(
          editor,
          () => svc.recall(input, { count: r.recallCount, style: r.recallStyle, startNumber: svc.nextNumber(editor) })
        );
      }
    }
  };
  plugin.addCommand({
    id: "research-open-panel",
    icon: "globe",
    name: "Research: open panel",
    callback: () => void openPanel(plugin)
  });
  plugin.addCommand({
    id: "research-ask",
    icon: "message-circle-question",
    name: "Research: ask the web (cited answer)",
    editorCallback: (editor) => openPrompt("answer", editor)
  });
  plugin.addCommand({
    id: "research-factcheck",
    icon: "badge-check",
    name: "Research: fact-check selection",
    editorCallback: (editor) => openPrompt("factcheck", editor)
  });
  plugin.addCommand({
    id: "research-search",
    icon: "search",
    name: "Research: web search \u2192 source toggles",
    editorCallback: (editor) => openPrompt("search", editor)
  });
  plugin.addCommand({
    id: "research-quick-search",
    icon: "zap",
    name: "Research: quick search (links)",
    editorCallback: (editor) => openPrompt("quick", editor)
  });
  plugin.addCommand({
    id: "research-extract",
    icon: "link",
    name: "Research: read link(s) into toggles",
    editorCallback: (editor) => {
      const ctx = svc.contextText(editor);
      const source = ctx.fromSelection ? ctx.text : editor.getLine(editor.getCursor().line);
      void runAndInsert(editor, () => svc.extract(source));
    }
  });
  plugin.addCommand({
    id: "research-recall",
    icon: "brain",
    name: "Research: recall toggles from selection / note",
    editorCallback: (editor) => openPrompt("recall", editor)
  });
  plugin.addCommand({
    id: "research-deep",
    icon: "telescope",
    name: "Research: deep research (background)",
    callback: () => {
      const view = plugin.app.workspace.getActiveViewOfType(import_obsidian25.MarkdownView);
      const ctx = svc.contextText(view == null ? void 0 : view.editor);
      new DeepResearchModal(
        plugin.app,
        { objective: ctx.fromSelection ? ctx.text : "", preset: plugin.settings.researchDefaultPreset },
        (r) => {
          svc.startDeepResearch(r.objective, { preset: r.preset, processor: r.processor }).then((run) => new import_obsidian25.Notice(`Deep research started (${run.preset}). A notice will offer to insert it when ready.`, 6e3)).catch(notify);
        }
      ).open();
    }
  });
  plugin.addCommand({
    id: "research-insert-latest",
    icon: "file-down",
    name: "Research: insert latest finished deep research",
    callback: () => {
      var _a;
      const ready = (_a = [...svc.runs].reverse().find((r) => r.status === "completed" && !r.consumed)) != null ? _a : [...svc.runs].reverse().find((r) => r.status === "completed");
      if (!ready) {
        new import_obsidian25.Notice(svc.runs.some((r) => r.status === "running" || r.status === "queued") ? "Still running \u2014 check the research panel." : "No finished deep research yet.");
        return;
      }
      svc.insertRun(ready.runId).catch(notify);
    }
  });
  plugin.registerEvent(
    plugin.app.workspace.on("editor-menu", (menu, editor) => {
      if (!editor.getSelection().trim())
        return;
      menu.addItem(
        (item) => item.setTitle("Research: ask the web").setIcon("globe").onClick(() => openPrompt("answer", editor))
      );
      menu.addItem(
        (item) => item.setTitle("Research: fact-check").setIcon("badge-check").onClick(() => openPrompt("factcheck", editor))
      );
      menu.addItem(
        (item) => item.setTitle("Research: recall toggles").setIcon("brain").onClick(() => openPrompt("recall", editor))
      );
    })
  );
}
function nearbyContext(editor, radius = 6) {
  const line = editor.getCursor().line;
  const from = Math.max(0, line - radius);
  const to = Math.min(editor.lastLine(), line + radius);
  const lines = [];
  for (let l = from; l <= to; l++)
    lines.push(editor.getLine(l));
  return lines.join("\n").slice(0, 4e3);
}
async function openPanel(plugin) {
  var _a;
  const { workspace } = plugin.app;
  const existing = workspace.getLeavesOfType(RESEARCH_VIEW_TYPE)[0];
  if (existing) {
    workspace.revealLeaf(existing);
    return;
  }
  const leaf = (_a = workspace.getRightLeaf(false)) != null ? _a : workspace.getLeaf(true);
  await leaf.setViewState({ type: RESEARCH_VIEW_TYPE, active: true });
  workspace.revealLeaf(leaf);
}

// src/research/wire.ts
function withResearchDefaults(settings) {
  const out = settings;
  for (const key of Object.keys(DEFAULT_RESEARCH_SETTINGS)) {
    if (out[key] === void 0 || out[key] === null) {
      const def = DEFAULT_RESEARCH_SETTINGS[key];
      out[key] = Array.isArray(def) ? [...def] : def;
    }
  }
  return settings;
}
function installResearch(plugin) {
  withResearchDefaults(plugin.settings);
  const service = new ResearchService({
    app: plugin.app,
    settings: plugin.settings,
    saveSettings: () => plugin.saveSettings(),
    registerInterval: (id) => plugin.registerInterval(id),
    activeCallout: () => plugin.activeCallout(),
    nextNumberAt: (editor, line) => plugin.nextNumberAt(editor, line),
    clientVersion: plugin.clientVersion
  });
  plugin.research = service;
  plugin.registerView(RESEARCH_VIEW_TYPE, (leaf) => new ResearchView(leaf, plugin));
  plugin.addRibbonIcon(RESEARCH_VIEW_ICON, "Research", () => void openResearchPanel(plugin));
  registerResearchCommands(plugin);
  plugin.app.workspace.onLayoutReady(() => service.ensurePolling());
  return service;
}
function uninstallResearch(plugin) {
  var _a;
  (_a = plugin.research) == null ? void 0 : _a.dispose();
  plugin.app.workspace.detachLeavesOfType(RESEARCH_VIEW_TYPE);
}
function openResearchPanel(plugin) {
  return openPanel(plugin);
}

// main.ts
function nowMs() {
  const perf = globalThis.performance;
  return typeof (perf == null ? void 0 : perf.now) === "function" ? perf.now() : Date.now();
}
var DEFAULT_SETTINGS = {
  typedAutoLink: true,
  ...DEFAULT_POMODORO,
  ...DEFAULT_AUTOSCROLL,
  ...DEFAULT_QUIZ,
  ...DEFAULT_RESEARCH_SETTINGS,
  ...DEFAULT_OUTLINE_SETTINGS,
  calloutType: "question",
  defaultCollapsed: true,
  boldSummary: true,
  autoContinue: true,
  format: "callout",
  numberedByDefault: false,
  color: "default",
  mcqOptionCount: 4,
  matchRowCount: 4,
  addAnswerLine: true,
  minimalNames: true,
  srs: {},
  autoReview: true,
  scrollFab: true,
  toolbarGuideDone: [],
  scrollBarClassic: false,
  scrollQuiet: true,
  scrollForceReading: true,
  scrollRestoreMode: true,
  quizFilter: [],
  quizMinimalUi: true,
  perfLog: false,
  ...DEFAULT_NOTION_WRITING
};
var NotionTogglePlugin = class extends import_obsidian26.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
    /* v1.0.5 timer state */
    this.timerState = createState(DEFAULT_SETTINGS);
    this.timerWidget = null;
    this.statusEl = null;
    this.lastTick = Date.now();
    /* v1.0.6 attention tracking */
    this.lastActivityAt = Date.now();
    this.sessionNotePath = null;
    /* v1.0.7 review state */
    this.reviewOpen = false;
    this.reviewSuggestion = "good";
    /* v1.0.9 auto-scroll state */
    this.scrollBar = null;
    this.scrollRunning = false;
    this.scrollPlan = [];
    /** v1.1.7 — true while a one-shot "view still rendering" retry is pending. */
    this.scrollRetryPending = false;
    this.scrollAt = -1;
    this.scrollHoldUntil = 0;
    this.scrollLastFrame = 0;
    this.scrollRaf = null;
    this.scrollContainer = null;
    /* v1.7.2 — sticky "Open all / Close all": the command survives lazy rendering. */
    this.answerWant = createAnswerWantState();
    /** True while we are flipping toggles ourselves (so our clicks never clear the command). */
    this.answerApplying = false;
    /* v1.1.1 pause-at / memory state */
    this.scrollOpenedAt = 0;
    this.scrollSeen = /* @__PURE__ */ new Set();
    this.scrollNotePath = null;
    this.scrollTotalItems = 0;
    /** v1.5.0 — every toggle in the note, filter ignored (for note-wide numbers). */
    this.scrollNoteTotal = 0;
    /** v1.5.1 — source/live-preview mode before the reader takes over. */
    this.scrollModeSnapshot = null;
    this.scrollModeLeaf = null;
    /* v1.1.2 reader-exact loop state (mirrors useAutoScroll refs) */
    /** Authoritative float scroll position — scrollTop snaps to whole pixels. */
    this.scrollPos = 0;
    /** +1 = down, -1 = up. Route mode owns this per leg. */
    this.scrollDir = 1;
    this.scrollRouteIdx = 0;
    this.scrollRouteStop = 0;
    this.scrollDwellUntil = 0;
    /** v1.5.9 — think-time gate: answer stays hidden until it releases. */
    this.thinkGate = new ThinkGate();
    this.thinkTimeline = new ThinkTimeline();
    this.scrollOpenOrdinal = 0;
    /** v1.5.9 — think ms granted to the current stop (added on top of the hold). */
    this.scrollThinkMs = 0;
    this.scrollFrameAvg = 0;
    this.scrollReleasedAt = 0;
    // v1.9.30 smooth glide
    this.scrollDwellKey = null;
    this.scrollDwellDir = 1;
    /** v1.4.2 — pixels travelled this run; an edge only ends a run that moved. */
    this.scrollMovedPx = 0;
    this.scrollBoxes = [];
    this.scrollBoxesAt = 0;
    /** v1.2.1 — last time we tried to re-find a scrollable container. */
    this.scrollRelocateAt = 0;
    /** v1.4.10 — since when has the run made no visible progress? (0 = fine) */
    this.scrollStuckSince = 0;
    /** v1.2.1 — the quick-controls sheet is open (FAB stays pinned). */
    this.scrollSheetOpen = false;
    this.scrollElByOrdinal = /* @__PURE__ */ new Map();
    /** v1.6.0 — identity -> element: survives a lazy re-render renumbering ordinals. */
    this.scrollElByIdentity = /* @__PURE__ */ new Map();
    /** Identity of the toggle currently parked on (its chunks stay eligible). */
    this.scrollActiveIdentity = null;
    /** v1.5.4 — the lazy-render override held for the length of a run. */
    this.scrollFullRender = null;
    /** v1.5.4 — how many toggles the *note source* has (DOM-independent truth). */
    this.scrollSourceTotal = 0;
    /** v1.5.4 — retries spent waiting for Obsidian to finish rendering. */
    this.scrollRenderRetries = 0;
    this.scrollTargets = [];
    this.scrollTargetsKey = "";
    this.scrollOpenEl = null;
    this.scrollVisit = null;
    /** v1.1.3 debug overlay + the last loop events it reports. */
    this.scrollDebugOverlay = null;
    this.scrollLastEvent = "";
    this.scrollLastGrade = "";
    this.scrollSmoothEl = null;
    this.scrollPrevTransform = null;
    this.scrollPrevBehavior = null;
    /** v1.1.5 floating launch button (tap = start, hold = sheet). */
    this.scrollFabBtn = null;
    /** v1.1.8 hold-anywhere-to-pause. */
    this.holdPause = null;
    this.scrollHoldPaused = false;
    this.drawerGuard = new DrawerGuard({ close: () => [this.app.workspace.leftSplit, this.app.workspace.rightSplit].filter((d) => d && !d.collapsed).map((d) => d.collapse()).length > 0 });
    this.scrollHoldAt = 0;
    /* v1.1.0 quiz mode state */
    /** v1.3.3 — lightweight perf telemetry (quiz paint cadence, re-measure latency). */
    this.perf = new Telemetry();
    this.scrollVisited = /* @__PURE__ */ new Set();
    // Per-stop skip guard.
    this.scrollVisitedToggles = /* @__PURE__ */ new Set();
    /** v1.4.9 — stops recovered after a layout shift, for the debug overlay. */
    this.scrollSkipCount = 0;
    this.scrollLastSkips = [];
    this.quizBar = null;
    /** v1.4.2 — one inline countdown badge per question of the run. */
    this.quizBoard = null;
    this.quizState = null;
    this.quizStops = [];
    this.quizTitles = [];
    this.quizContainer = null;
    this.quizLastFrame = 0;
    this.quizInterval = null;
    /** v1.1.9: one-shot re-scan guard when the view is still rendering. */
    this.quizRetryPending = false;
    /** v1.5.7 — how many times the quiz waited for the note to finish rendering. */
    this.quizRenderRetries = 0;
    /** v1.3.0 — pre-quiz state of every toggle, restored on stop. */
    this.quizSnapshot = [];
  }
  get clientVersion() {
    return `obsidian-notion-toggle/${this.manifest.version}`;
  }
  openSettings() {
    const setting = this.app.setting;
    setting == null ? void 0 : setting.open();
    setting == null ? void 0 : setting.openTabById(this.manifest.id);
  }
  /**
   * v1.0.7: every command goes through here, so the toolbar list stays short.
   * Four primary commands keep clean names; the rest get an "Advanced: " prefix.
   */
  addCommand(cmd) {
    return super.addCommand({
      ...cmd,
      name: commandName(cmd.id, cmd.name, this.settings.minimalNames)
    });
  }
  async onload() {
    await this.loadSettings();
    this.addCommand({
      id: "smart-toggle",
      icon: "plus-circle",
      name: "Toggle (smart add)",
      editorCallback: (editor) => this.runSmartToggle(editor)
    });
    this.addCommand({
      id: "toggle-list",
      icon: "list-tree",
      name: "Toggle list",
      editorCallback: (editor) => {
        if (editor.getSelection().trim())
          this.wrapSelectionAsToggle(editor);
        else
          this.insertNewToggleBelow(editor);
      }
    });
    this.addCommand({
      id: "tools-menu",
      icon: "layout-grid",
      name: "Tools",
      callback: () => new ToolsMenuModal(this.app, this.manifest.id).open()
    });
    this.addCommand({
      id: "smart-colour",
      icon: "traffic-cone",
      name: "Colour (red \u2192 yellow \u2192 green)",
      editorCallback: (editor) => this.cycleColorAtCursor(editor)
    });
    this.addCommand({
      id: "smart-recall",
      icon: "timer",
      name: "Recall (start / pause session)",
      editorCallback: (editor) => this.runSmartRecall(editor)
    });
    this.addCommand({
      id: "smart-review",
      icon: "check-circle",
      name: "Review (spaced repetition)",
      editorCallback: (editor) => this.openReview(editor)
    });
    this.addCommand({
      id: "insert-toggle",
      icon: "right-triangle",
      name: "Insert toggle (empty)",
      // Keep this legacy command ID for existing mobile toolbars/hotkeys, but
      // use the same block-aware writer as "Toggle list". The old raw insertion
      // could splice `[!question]-` into a callout body, producing the exact
      // plain-text nested marker seen in the phone recording.
      editorCallback: (editor) => this.insertNewToggleBelow(editor)
    });
    this.addCommand({
      id: "wrap-selection-toggle",
      icon: "text-quote",
      name: "Wrap selection as toggle",
      editorCallback: (editor) => this.wrapSelectionAsToggle(editor)
    });
    this.addCommand({
      id: "convert-details-to-callouts",
      icon: "list-tree",
      name: "Convert <details> blocks to callouts",
      editorCallback: (editor) => {
        const doc = editor.getValue();
        const converted = convertDetailsToCallouts(doc, this.activeCallout(), this.settings.defaultCollapsed, this.settings.boldSummary);
        if (converted === doc) {
          new import_obsidian26.Notice("No <details> blocks found in this file.");
          return;
        }
        editor.setValue(converted);
        new import_obsidian26.Notice("Converted all <details> blocks to callout toggles.");
      }
    });
    this.addCommand({
      id: "convert-callouts-to-details",
      icon: "code",
      name: "Convert callouts to <details> blocks",
      editorCallback: (editor) => {
        const doc = editor.getValue();
        const converted = convertCalloutsToDetails(doc);
        if (converted === doc) {
          new import_obsidian26.Notice("No foldable callout toggles found in this file.");
          return;
        }
        editor.setValue(converted);
        new import_obsidian26.Notice("Converted callout toggles to <details> blocks.");
      }
    });
    this.addCommand({
      id: "quick-qa-toggle",
      icon: "message-square-plus",
      name: "Quick Q&A toggle (prompt)",
      editorCallback: (editor) => {
        new QuickQAModal(this.app, this, (result) => {
          const type = this.activeCallout();
          const fold = this.settings.defaultCollapsed ? "-" : "+";
          const q = result.question.trim();
          const a = result.answer.trim();
          if (q.length === 0) {
            new import_obsidian26.Notice("Question is empty \u2014 nothing inserted.");
            return;
          }
          const title = this.maybeBold(q);
          const body = a.length > 0 ? "\n" + a.split("\n").map((l) => `> ${l}`.replace(/>\s+$/, ">")).join("\n") : "";
          editor.replaceRange(`> [!${type}]${fold} ${title}${body}
`, editor.getCursor());
        }).open();
      }
    });
    this.addCommand({
      id: "new-toggle-below",
      icon: "right-triangle",
      name: "New toggle below",
      editorCallback: (editor) => this.insertNewToggleBelow(editor)
    });
    this.addCommand({
      id: "toggle-auto-continue",
      icon: "corner-down-left",
      name: "Toggle auto-continue on Enter",
      callback: async () => {
        this.settings.autoContinue = !this.settings.autoContinue;
        await this.saveSettings();
        new import_obsidian26.Notice(`Auto-continue on Enter: ${this.settings.autoContinue ? "ON" : "OFF"}`);
      }
    });
    this.addCommand({
      id: "insert-numbered-toggle",
      icon: "list-ordered",
      name: "Insert numbered toggle",
      editorCallback: (editor) => this.insertNewToggleBelow(editor, true)
    });
    this.addCommand({
      id: "renumber-toggles",
      icon: "list-ordered",
      name: "Renumber toggles in note",
      editorCallback: (editor) => {
        const doc = editor.getValue();
        const fixed = renumberToggles(doc);
        if (fixed === doc) {
          new import_obsidian26.Notice("Numbering already correct (or no numbered toggles).");
          return;
        }
        const cursor = editor.getCursor();
        editor.setValue(fixed);
        editor.setCursor(cursor);
        new import_obsidian26.Notice("Toggles renumbered.");
      }
    });
    this.addCommand({
      id: "set-toggle-color",
      icon: "palette",
      name: "Set toggle colour",
      editorCallback: (editor) => {
        new ColorPickerModal(this.app, (colorId) => {
          const callout = calloutForColor(colorId, this.settings.calloutType);
          if (!this.recolorToggleAtCursor(editor, callout)) {
            new import_obsidian26.Notice("Cursor is not inside a toggle.");
          }
        }).open();
      }
    });
    this.addCommand({
      id: "cycle-toggle-color",
      icon: "traffic-cone",
      name: "Cycle toggle colour (red \u2192 yellow \u2192 green)",
      editorCallback: (editor) => this.cycleColorAtCursor(editor)
    });
    this.addCommand({
      id: "toggle-auto-numbering",
      icon: "list-ordered",
      name: "Toggle auto-numbering",
      callback: async () => {
        this.settings.numberedByDefault = !this.settings.numberedByDefault;
        await this.saveSettings();
        new import_obsidian26.Notice(`Auto-numbering: ${this.settings.numberedByDefault ? "ON" : "OFF"}`);
      }
    });
    this.addCommand({
      id: "insert-mcq-toggle",
      icon: "list-checks",
      name: "Insert MCQ toggle (checkbox options)",
      editorCallback: (editor) => this.insertQuestionBlock(editor, "mcq")
    });
    this.addCommand({
      id: "add-mcq-option",
      icon: "plus-circle",
      name: "Add MCQ option",
      editorCallback: (editor) => {
        const cursor = editor.getCursor();
        const line = editor.getLine(cursor.line);
        if (!/^>/.test(line)) {
          new import_obsidian26.Notice("Cursor is not inside a toggle.");
          return;
        }
        editor.replaceRange(`
> - [ ] `, { line: cursor.line, ch: line.length });
        editor.setCursor({ line: cursor.line + 1, ch: 8 });
      }
    });
    this.addCommand({
      id: "toggle-option-checkbox",
      icon: "check-square",
      name: "Toggle option checkbox",
      editorCallback: (editor) => {
        const cursor = editor.getCursor();
        const line = editor.getLine(cursor.line);
        const next = toggleOptionCheckbox(line);
        if (next === line) {
          new import_obsidian26.Notice("Cursor is not on a checkbox option.");
          return;
        }
        editor.setLine(cursor.line, next);
        editor.setCursor(cursor);
      }
    });
    this.addCommand({
      id: "insert-match-toggle",
      icon: "table",
      name: "Insert Match the following toggle",
      editorCallback: (editor) => this.insertQuestionBlock(editor, "match")
    });
    this.addCommand({
      id: "insert-match-answer-row",
      icon: "key",
      name: "Insert answer key line",
      editorCallback: (editor) => {
        const found = this.findHeaderLine(editor);
        if (!found) {
          new import_obsidian26.Notice("Cursor is not inside a toggle.");
          return;
        }
        let last = found.line;
        for (let l = found.line + 1; l < editor.lineCount(); l++) {
          if (!/^>/.test(editor.getLine(l)))
            break;
          if (ANSWER_LINE.test(editor.getLine(l))) {
            new import_obsidian26.Notice("This toggle already has an answer line.");
            return;
          }
          last = l;
        }
        editor.replaceRange(`
> 
> **Answer:** `, {
          line: last,
          ch: editor.getLine(last).length
        });
        editor.setCursor({ line: last + 2, ch: 14 });
      }
    });
    this.timerState = createState(this.settings);
    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass("notion-toggle-status");
    this.statusEl.setText(sessionSummary(this.timerState));
    this.addRibbonIcon("timer", "Recall timer", () => this.toggleTimer());
    this.addCommand({
      id: "toggle-recall-timer",
      icon: "timer",
      name: "Timer: show / hide",
      callback: () => this.toggleTimer()
    });
    this.addCommand({
      id: "recall-timer-start-pause",
      icon: "play",
      name: "Timer: start / pause",
      callback: () => {
        this.showTimer();
        const running = !this.timerState.running;
        this.timerState = { ...this.timerState, running, autoPaused: false };
        if (running && !this.sessionNotePath)
          this.sessionNotePath = this.activeNotePath();
        this.lastTick = Date.now();
        this.lastActivityAt = Date.now();
        this.renderTimer();
      }
    });
    this.addCommand({
      id: "recall-timer-reset",
      icon: "rotate-ccw",
      name: "Timer: reset phase",
      callback: () => {
        this.timerState = resetPhase(this.timerState, this.settings);
        this.renderTimer();
      }
    });
    this.addCommand({
      id: "recall-timer-skip",
      icon: "skip-forward",
      name: "Timer: skip phase",
      callback: () => {
        this.timerState = nextPhase(this.timerState, this.settings);
        this.lastTick = Date.now();
        this.renderTimer();
        this.updateStatus();
      }
    });
    this.addCommand({
      id: "recall-session-this-note",
      icon: "brain",
      name: "Timer: start recall session on this note",
      editorCallback: (editor) => this.startRecallSession(editor)
    });
    this.addCommand({
      id: "recall-timer-stop",
      icon: "square",
      name: "Timer: stop session",
      callback: () => this.stopTimerSession()
    });
    this.addCommand({
      id: "smart-autoscroll",
      icon: "chevrons-down",
      name: `Autoscroll (start / pause revision) \u2014 ${hotkeyLabel("smart-autoscroll")}`,
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "S" }],
      callback: () => this.toggleAutoScroll()
    });
    this.addCommand({
      id: "autoscroll-reverse",
      icon: "chevrons-up",
      name: `Autoscroll: reverse direction \u2014 ${hotkeyLabel("autoscroll-reverse")}`,
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "R" }],
      callback: () => this.setScrollReverse(!this.settings.scrollReverse)
    });
    this.addCommand({
      id: "autoscroll-filter",
      icon: "filter",
      name: "Autoscroll: choose colour filter",
      callback: () => new ScrollFilterModal(this.app, this).open()
    });
    this.addCommand({
      id: "autoscroll-faster",
      icon: "gauge",
      name: "Autoscroll: faster",
      callback: () => {
        if (!this.requireScrollRunning())
          return;
        this.nudgeScrollSpeed(SPEED_STEP);
      }
    });
    this.addCommand({
      id: "autoscroll-slower",
      icon: "gauge",
      name: "Autoscroll: slower",
      callback: () => {
        if (!this.requireScrollRunning())
          return;
        this.nudgeScrollSpeed(-SPEED_STEP);
      }
    });
    this.addCommand({
      id: "autoscroll-stop",
      icon: "square",
      name: "Autoscroll: stop",
      callback: () => {
        if (!this.requireScrollRunning())
          return;
        this.stopAutoScroll(true);
      }
    });
    this.addCommand({
      id: "autoscroll-sheet",
      icon: "sliders-horizontal",
      name: `Autoscroll: sheet (all controls) \u2014 ${hotkeyLabel("autoscroll-sheet")}`,
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "A" }],
      callback: () => new ScrollSheetModal(this.app, this).open()
    });
    this.addCommand({
      id: "autoscroll-toolbar-guide",
      icon: "smartphone",
      name: "Autoscroll: mobile toolbar guide",
      callback: () => new MobileToolbarGuideModal(this.app, this).open()
    });
    this.addCommand({
      id: "autoscroll-mode",
      icon: "list-filter",
      name: "Autoscroll: pause at (odd / even / custom / route / shuffle)",
      callback: () => new ScrollModeModal(this.app, this).open()
    });
    this.addCommand({
      id: "autoscroll-dwell",
      icon: "timer",
      name: "Autoscroll: pause for (hold time)",
      callback: () => new ScrollDwellModal(this.app, this).open()
    });
    this.addCommand({
      id: "autoscroll-speed-presets",
      icon: "gauge",
      name: "Autoscroll: speed presets (0.02x \u2026 20x)",
      callback: () => new ScrollSpeedModal(this.app, this).open()
    });
    this.addCommand({
      id: "autoscroll-top",
      icon: "arrow-up-to-line",
      name: "Autoscroll: go to first toggle",
      callback: () => this.scrollToStart()
    });
    this.addCommand({
      id: "autoscroll-shuffle",
      icon: "shuffle",
      name: "Autoscroll: smart shuffle (weakest toggles first)",
      callback: () => void this.rebuildShuffleRoute()
    });
    this.addCommand({
      id: "autoscroll-reset-memory",
      icon: "eraser",
      name: "Autoscroll: reset revision memory for this note",
      callback: () => void this.resetScrollMemory()
    });
    this.addCommand({
      id: "autoscroll-screen-mode",
      icon: "panels-top-left",
      name: "Autoscroll: read screen-by-screen",
      callback: async () => {
        this.settings.scrollAdvanceBy = "screens";
        await this.saveSettings();
        this.refreshScrollPlan();
        if (!this.scrollRunning)
          this.startAutoScroll();
      }
    });
    this.addCommand({
      id: "scroll-stats",
      icon: "bar-chart-3",
      name: "Autoscroll: revision stats (weak toggles)",
      callback: () => new ScrollStatsModal(this.app, this).open()
    });
    this.addCommand({
      id: "smart-quiz",
      icon: "list-checks",
      name: "Quiz (timed question run)",
      callback: () => this.toggleQuiz()
    });
    this.addCommand({
      id: "quiz-pause",
      icon: "pause",
      name: "Quiz: pause / resume",
      callback: () => this.toggleQuizPause()
    });
    this.addCommand({
      id: "toggle-all-toggles",
      icon: "chevrons-up-down",
      name: "Open / close all toggles (Notion Ctrl+Alt+T)",
      hotkeys: [{ modifiers: ["Mod", "Alt"], key: "t" }],
      editorCallback: (editor) => this.runToggleAll(editor)
    });
    this.addCommand({
      id: "answers-open-all",
      icon: "unfold-vertical",
      name: "Answers: open all toggles",
      callback: () => this.setAllAnswersOpen(true)
    });
    this.addCommand({
      id: "answers-close-all",
      icon: "fold-vertical",
      name: "Answers: close all toggles",
      callback: () => this.setAllAnswersOpen(false)
    });
    this.addCommand({
      id: "quiz-reveal-now",
      icon: "eye",
      name: "Quiz: reveal the answer now",
      callback: () => this.quizRevealNow()
    });
    this.addCommand({
      id: "quiz-next",
      icon: "skip-forward",
      name: "Quiz: next question",
      callback: () => this.quizNext()
    });
    this.addCommand({
      id: "quiz-stop",
      icon: "square",
      name: "Quiz: stop",
      callback: () => this.stopQuiz(true)
    });
    this.addCommand({
      id: "quiz-filter",
      icon: "filter",
      name: "Quiz: choose colour filter",
      callback: () => new QuizFilterModal(this.app, this).open()
    });
    this.addCommand({
      id: "quiz-seconds",
      icon: "timer-reset",
      name: "Quiz: set time per question",
      callback: () => new QuizSecondsModal(this.app, this).open()
    });
    this.addCommand({
      id: "perf-report",
      icon: "activity",
      name: "Performance report (quiz timer + re-measure)",
      // v1.4.0 — copies to clipboard and optionally appends to perf-log.md.
      callback: () => void exportPerfReport(this)
    });
    this.addCommand({
      id: "quiz-perf-report",
      icon: "gauge",
      name: "Quiz: performance report (timers, freezes, render)",
      callback: () => openPerfReport(this)
    });
    this.addCommand({
      id: "show-due-notes",
      icon: "calendar-clock",
      name: "Show notes due for recall",
      callback: () => this.showDueNotes()
    });
    this.lastTick = Date.now();
    this.registerInterval(
      window.setInterval(() => this.onTimerTick(), 250)
    );
    const bumpActivity = () => {
      this.lastActivityAt = Date.now();
    };
    for (const evt of ["keydown", "pointerdown", "touchstart", "wheel"]) {
      this.registerDomEvent(document, evt, bumpActivity, { passive: true });
    }
    for (const evt of ["resize", "orientationchange"]) {
      this.registerDomEvent(window, evt, () => this.reanchorAfterResize());
    }
    this.registerDomEvent(document, "visibilitychange", () => this.evaluateAttention());
    this.registerDomEvent(window, "blur", () => this.evaluateAttention());
    this.registerDomEvent(window, "focus", () => this.evaluateAttention());
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        bumpActivity();
        this.evaluateAttention();
        if (!this.scrollRunning && !this.quizState)
          this.endFullRender();
        this.clearAnswerWant();
      })
    );
    this.registerMarkdownPostProcessor((el2) => void this.applyWantedAnswers(el2));
    this.register(
      watchAnswerRenders(document.body, {
        active: () => !!this.answerWant.want,
        busy: () => this.answerApplying,
        apply: () => void this.applyWantedAnswers(this.findViewContainer()),
        schedule: (fn) => window.requestAnimationFrame(fn)
      })
    );
    this.registerDomEvent(
      document,
      "click",
      (ev) => {
        if (this.answerApplying || !this.answerWant.want)
          return;
        if (isManualToggleClick(ev.target))
          this.clearAnswerWant();
      },
      true
    );
    this.registerEvent(this.app.workspace.on("file-open", () => this.clearAnswerWant()));
    this.registerEvent(
      this.app.vault.on("rename", async (file, oldPath) => {
        var _a, _b, _c;
        const { store, moved } = renameCardKey((_a = this.settings.srs) != null ? _a : {}, oldPath, file.path);
        const mem = renameCardKey((_b = this.settings.scrollMemory) != null ? _b : {}, oldPath, file.path);
        const per = renameCardKey((_c = this.settings.scrollPerNote) != null ? _c : {}, oldPath, file.path);
        if (!moved && !mem.moved && !per.moved)
          return;
        this.settings.srs = store;
        this.settings.scrollMemory = mem.store;
        this.settings.scrollPerNote = per.store;
        await this.saveSettings();
        this.renderTimer();
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", async (file) => {
        var _a, _b, _c;
        const { store, removed } = removeCardKey((_a = this.settings.srs) != null ? _a : {}, file.path);
        const mem = removeCardKey((_b = this.settings.scrollMemory) != null ? _b : {}, file.path);
        const per = removeCardKey((_c = this.settings.scrollPerNote) != null ? _c : {}, file.path);
        if (!removed && !mem.removed && !per.removed)
          return;
        this.settings.srs = store;
        this.settings.scrollMemory = mem.store;
        this.settings.scrollPerNote = per.store;
        await this.saveSettings();
        this.renderTimer();
      })
    );
    void this.pruneSchedule(true);
    if (this.settings.showOnStartup)
      this.showTimer();
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => this.syncScrollFab())
    );
    this.registerEvent(this.app.workspace.on("file-open", () => this.syncScrollFab()));
    this.registerEvent(this.app.workspace.on("layout-change", () => this.syncScrollFab()));
    this.app.workspace.onLayoutReady(() => this.syncScrollFab());
    const overlayObserver = new MutationObserver(() => this.syncScrollFab());
    overlayObserver.observe(document.body, { childList: true });
    this.register(() => overlayObserver.disconnect());
    this.registerObsidianProtocolHandler("notion-toggle", async (params) => {
      const link = parseDeepLink(params);
      if (!link) {
        new import_obsidian26.Notice("Unknown notion-toggle link (use action=quiz | autoscroll | stop).");
        return;
      }
      if (link.action === "stop") {
        this.stopQuiz(false);
        if (this.scrollRunning)
          this.stopAutoScroll(false);
        return;
      }
      if (link.file) {
        await this.app.workspace.openLinkText(link.file, "", false);
        await new Promise((r) => window.setTimeout(r, 350));
      }
      if (link.filter) {
        if (link.action === "quiz")
          await this.setQuizFilter(link.filter);
        else
          await this.setScrollFilter(link.filter);
      }
      if (link.seconds) {
        this.settings.quizSeconds = clampQuizSeconds(link.seconds);
        await this.saveSettings();
      }
      if (link.speed) {
        this.settings.scrollSpeed = link.speed;
        await this.saveSettings();
      }
      if (link.action === "quiz")
        this.startQuizRun();
      else
        this.startAutoScroll();
    });
    this.registerEditorExtension(
      import_state3.Prec.highest(
        import_view3.keymap.of([
          {
            key: "Enter",
            run: (view) => {
              if (!this.settings.autoContinue)
                return false;
              return this.handleEnter(view);
            }
          },
          {
            key: "Backspace",
            run: (view) => {
              if (!this.settings.autoContinue)
                return false;
              return this.handleBackspace(view);
            }
          }
        ])
      )
    );
    installNotionWriting(this);
    registerCalloutCommands(this);
    registerPaddingDiagnostic(this);
    installResearch(this);
    installVoice(this);
    this.registerEditorExtension(typedLinkExtension({
      enabled: () => this.settings.typedAutoLink,
      notes: () => this.app.vault.getMarkdownFiles(),
      currentPath: (view) => {
        let path = "";
        this.app.workspace.iterateAllLeaves((leaf) => {
          var _a, _b;
          if (leaf.view instanceof import_obsidian26.MarkdownView && leaf.view.containerEl.contains(view.dom))
            path = (_b = (_a = leaf.view.file) == null ? void 0 : _a.path) != null ? _b : "";
        });
        return path;
      },
      target: (note, source) => {
        const file = this.app.vault.getFileByPath(note.path);
        return file ? this.app.metadataCache.fileToLinktext(file, source, true) : note.path.replace(/\.md$/, "");
      }
    }));
    registerOutlineCommand(this);
    this.addSettingTab(new NotionToggleSettingTab(this.app, this));
  }
  /** Callout type actually used, honouring the colour setting. */
  activeCallout() {
    return calloutForColor(this.settings.color, this.settings.calloutType);
  }
  /** Build a fresh toggle header string (no trailing newline). */
  toggleHeader(title = "") {
    if (this.settings.format === "details") {
      const openAttr = this.settings.defaultCollapsed ? "" : " open";
      const inner = this.settings.boldSummary ? `<b>${title}</b>` : title;
      return `<details${openAttr}>
<summary>${inner}</summary>

`;
    }
    const fold = this.settings.defaultCollapsed ? "-" : "+";
    return `> [!${this.activeCallout()}]${fold} ${title}`;
  }
  /** Find the toggle header line at/above the cursor (callout or <summary>). */
  findHeaderLine(editor) {
    const cursor = editor.getCursor();
    for (let l = cursor.line; l >= 0 && l >= cursor.line - 40; l--) {
      const text = editor.getLine(l);
      if (/^>\s*\[![^\]]+\][+-]/.test(text))
        return { line: l, text };
      if (!/^>/.test(text) && l !== cursor.line)
        break;
    }
    return null;
  }
  /** Swap the callout type (colour) of the toggle at the cursor. */
  recolorToggleAtCursor(editor, callout) {
    const found = this.findHeaderLine(editor);
    if (!found)
      return false;
    const updated = recolorHeaderLine(found.text, callout);
    editor.setLine(found.line, updated);
    return true;
  }
  /** Does the caret line already hold text? (Only the `<details>` path starts a new line for it.) */
  caretLineHasText(editor) {
    if (this.settings.format === "callout")
      return false;
    return editor.getLine(editor.getCursor().line).trim().length > 0;
  }
  /**
   * Insert an empty toggle and place the caret in its summary.
   * v1.4.10 — the block is built by a pure planner (editor-blocks); v1.8.23 — it
   * is placed like Notion: after the whole toggle under the caret, same depth
   * (src/insert-block.ts), never between a title and its body.
   */
  insertNewToggleBelow(editor, forceNumbered = false) {
    const format = this.settings.format;
    const plan = newTogglePlan({
      header: this.toggleHeader(""),
      format,
      lineHasText: this.caretLineHasText(editor),
      collapsed: this.settings.defaultCollapsed,
      boldSummary: this.settings.boldSummary,
      numbered: forceNumbered || this.settings.numberedByDefault,
      nextNumber: this.nextNumberAt(editor, anchorLine(editor, format))
    });
    writePlannedBlock(editor, plan, format);
  }
  /** Next auto-number, based on the last numbered toggle above `line`. */
  nextNumberAt(editor, line) {
    const above = [];
    for (let l = 0; l <= line; l++)
      above.push(editor.getLine(l));
    return nextToggleNumber(above);
  }
  /** Insert an MCQ or "Match the following" skeleton after the block under the cursor. */
  insertQuestionBlock(editor, kind) {
    const format = this.settings.format;
    const numbered = this.settings.numberedByDefault;
    const plan = questionBlockPlan(
      kind,
      {
        calloutType: this.activeCallout(),
        collapsed: this.settings.defaultCollapsed,
        boldSummary: this.settings.boldSummary,
        format,
        numbered,
        number: numbered ? this.nextNumberAt(editor, anchorLine(editor, format)) : void 0,
        addAnswerLine: this.settings.addAnswerLine,
        count: kind === "mcq" ? this.settings.mcqOptionCount : this.settings.matchRowCount
      },
      this.caretLineHasText(editor)
    );
    writePlannedBlock(editor, plan, format);
  }
  /**
   * Enter inside a toggle:
   *  - callout body line with content  -> new "> " body line
   *  - empty "> " body line            -> start the NEXT toggle
   *  - line after </details>           -> start the next <details> skeleton
   * Returns true when handled (default Enter suppressed).
   */
  handleEnter(view) {
    const state = view.state;
    const sel = state.selection.main;
    if (!sel.empty)
      return false;
    const line = state.doc.lineAt(sel.head);
    if (cleanLayerOwnsEnter(this, state, line.number, sel.head))
      return false;
    const text = line.text;
    const atLineEnd = sel.head === line.to;
    if (!atLineEnd) {
      const prefix = midLineEnterInsert(text, this.settings.format);
      if (!prefix)
        return false;
      view.dispatch({
        changes: { from: sel.head, to: sel.head, insert: prefix },
        selection: { anchor: sel.head + prefix.length },
        scrollIntoView: true,
        userEvent: "input"
      });
      return true;
    }
    const linesAbove = [];
    for (let n = 1; n <= line.number; n++)
      linesAbove.push(state.doc.line(n).text);
    const hasNumbered = linesAbove.some((l) => NUMBERED_HEADER.test(l));
    const numbered = this.settings.numberedByDefault || hasNumbered;
    const plan = planEnter(text, {
      calloutType: this.activeCallout(),
      collapsed: this.settings.defaultCollapsed,
      boldSummary: this.settings.boldSummary,
      format: this.settings.format,
      numbered,
      nextNumber: numbered ? nextToggleNumber(linesAbove) : void 0,
      addAnswerLine: this.settings.addAnswerLine
    });
    if (!plan)
      return false;
    view.dispatch({
      changes: { from: plan.from === "lineStart" ? line.from : sel.head, to: line.to, insert: plan.insert },
      selection: { anchor: (plan.from === "lineStart" ? line.from : sel.head) + plan.cursorOffset },
      scrollIntoView: true,
      userEvent: "input"
    });
    return true;
  }
  /**
   * Backspace inside a toggle:
   *  - empty "> " answer line   -> drop the prefix, back to plain text
   *  - caret right before the question text -> unwrap the toggle marker
   *  - <details> equivalents
   * Returns true when handled.
   */
  handleBackspace(view) {
    const state = view.state;
    const sel = state.selection.main;
    if (!sel.empty)
      return false;
    const line = state.doc.lineAt(sel.head);
    const plan = planBackspace(line.text, sel.head - line.from, {
      calloutType: this.activeCallout(),
      collapsed: this.settings.defaultCollapsed,
      boldSummary: this.settings.boldSummary,
      format: this.settings.format
    });
    if (!plan)
      return false;
    view.dispatch({
      changes: { from: line.from, to: line.to, insert: plan.insert },
      selection: { anchor: line.from + plan.cursorOffset },
      scrollIntoView: true,
      userEvent: "delete.backward"
    });
    return true;
  }
  maybeBold(text) {
    if (!this.settings.boldSummary)
      return text;
    if (text.startsWith("**") && text.endsWith("**"))
      return text;
    return `**${text}**`;
  }
  /* ---------- v1.0.7: smart commands + SM-2 review ---------- */
  /** Wrap the selection (or current line) in a toggle. */
  wrapSelectionAsToggle(editor) {
    const selection = editor.getSelection();
    const type = this.activeCallout();
    const fold = this.settings.defaultCollapsed ? "-" : "+";
    if (selection.trim().length === 0) {
      const line = editor.getLine(editor.getCursor().line);
      if (line.trim().length === 0) {
        new import_obsidian26.Notice("Nothing to wrap \u2014 select the question and answer first.");
        return;
      }
      const title = this.maybeBold(line.trim());
      editor.replaceRange(
        `> [!${type}]${fold} ${title}
> 
`,
        { line: editor.getCursor().line, ch: 0 },
        { line: editor.getCursor().line, ch: line.length }
      );
      return;
    }
    const wrapped = wrapSelectionMarkdown(selection, type, fold, (t) => this.maybeBold(t));
    if (!wrapped) {
      new import_obsidian26.Notice("Selection is empty.");
      return;
    }
    editor.replaceSelection(wrapped);
  }
  /** Cycle the toggle at the cursor through red → yellow → green. */
  cycleColorAtCursor(editor) {
    const found = this.findHeaderLine(editor);
    if (!found) {
      new import_obsidian26.Notice("Cursor is not inside a toggle.");
      return;
    }
    const next = nextTrafficColor(calloutTypeOfLine(found.text));
    this.recolorToggleAtCursor(editor, next);
  }
  /** One button, five outcomes — decided by the cursor context. */
  runSmartToggle(editor) {
    const cursor = editor.getCursor();
    const line = editor.getLine(cursor.line);
    const action = smartAction({
      selection: editor.getSelection(),
      line,
      insideToggle: !!this.findHeaderLine(editor)
    });
    switch (action) {
      case "wrap-selection":
        this.wrapSelectionAsToggle(editor);
        break;
      case "mcq-option":
        editor.replaceRange("\n> - [ ] ", { line: cursor.line, ch: line.length });
        editor.setCursor({ line: cursor.line + 1, ch: 8 });
        break;
      case "match-row": {
        const row = blankTableRow(line);
        editor.replaceRange(`
${row}`, { line: cursor.line, ch: line.length });
        editor.setCursor({ line: cursor.line + 1, ch: 4 });
        break;
      }
      case "answer-key":
        editor.replaceRange("\n> **Answer key:** ", { line: cursor.line, ch: line.length });
        editor.setCursor({ line: cursor.line + 1, ch: 18 });
        break;
      default:
        this.insertNewToggleBelow(editor);
    }
    if (action !== "new-toggle")
      new import_obsidian26.Notice(smartActionLabel(action));
  }
  /** Start, pause or resume the recall session with a single command. */
  runSmartRecall(editor) {
    if (!this.timerWidget || !this.sessionNotePath) {
      this.startRecallSession(editor);
      return;
    }
    if (this.timerState.running) {
      this.timerState = { ...this.timerState, running: false, autoPaused: false };
      new import_obsidian26.Notice("\u231B Paused");
    } else {
      this.timerState = { ...this.timerState, running: true, autoPaused: false };
      this.lastTick = Date.now();
      this.lastActivityAt = Date.now();
      new import_obsidian26.Notice("\u231B Running");
    }
    this.renderTimer();
  }
  /** Collapse all answers, show the timer and start a focus phase on this note. */
  startRecallSession(editor) {
    const doc = editor.getValue();
    const collapsed = collapseAllToggles(doc);
    if (collapsed !== doc) {
      const cursor = editor.getCursor();
      editor.setValue(collapsed);
      editor.setCursor(cursor);
    }
    const stats = scanRecallStats(collapsed);
    this.showTimer();
    this.sessionNotePath = this.activeNotePath();
    this.timerState = {
      ...resetPhase(createState(this.settings), this.settings),
      running: true
    };
    this.lastTick = Date.now();
    this.lastActivityAt = Date.now();
    this.renderTimer();
    new import_obsidian26.Notice(
      `Recall session started \u2014 ${stats.total} toggles (\u{1F534} ${stats.red} \xB7 \u{1F7E1} ${stats.yellow} \xB7 \u{1F7E2} ${stats.green})`
    );
  }
  /** The SM-2 card for a note path. */
  cardFor(path) {
    var _a;
    if (!path)
      return void 0;
    return (_a = this.settings.srs) == null ? void 0 : _a[path];
  }
  /** Show the grading row (Again / Hard / Good / Easy) for the current note. */
  openReview(editor) {
    var _a;
    this.showTimer();
    const doc = (_a = editor == null ? void 0 : editor.getValue()) != null ? _a : "";
    const stats = doc ? scanRecallStats(doc) : { total: 0, red: 0, yellow: 0, green: 0, firstRedLine: -1 };
    this.reviewSuggestion = suggestGrade(stats);
    this.reviewOpen = true;
    this.renderTimer();
  }
  /** Apply a grade to the active note and store the next due date. */
  async applyGrade(grade) {
    var _a, _b, _c;
    const path = (_a = this.sessionNotePath) != null ? _a : this.activeNotePath();
    if (!path) {
      new import_obsidian26.Notice("Open a note first to schedule its recall.");
      return;
    }
    const card = gradeCard((_b = this.cardFor(path)) != null ? _b : newCard(), grade, Date.now());
    this.settings.srs = { ...(_c = this.settings.srs) != null ? _c : {}, [path]: card };
    await this.saveSettings();
    this.reviewOpen = false;
    this.renderTimer();
    this.updateStatus();
    new import_obsidian26.Notice(`${GRADE_LABEL[grade]} \u2192 ${nextDueLabel(card, Date.now())} \xB7 ease ${card.ease}`);
  }
  /** List the notes whose recall is due, newest schedule first. */
  showDueNotes() {
    var _a;
    const due = dueNotes((_a = this.settings.srs) != null ? _a : {}, Date.now());
    if (!due.length) {
      new import_obsidian26.Notice("Nothing due \u2014 everything is scheduled ahead.");
      return;
    }
    const rows = due.map((path) => ({ path, card: this.settings.srs[path] }));
    new DueNotesModal(this.app, rows, (path) => {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (file)
        void this.app.workspace.openLinkText(path, "", false);
    }).open();
  }
  /* ---------- v1.0.5: timer plumbing ---------- */
  toggleTimer() {
    if (this.timerWidget) {
      this.hideTimer();
      return;
    }
    this.showTimer();
  }
  showTimer() {
    if (this.timerWidget)
      return;
    this.timerWidget = new TimerWidget(
      {
        onToggleRun: () => {
          const running = !this.timerState.running;
          this.timerState = { ...this.timerState, running, autoPaused: false };
          if (running && !this.sessionNotePath)
            this.sessionNotePath = this.activeNotePath();
          this.lastTick = Date.now();
          this.lastActivityAt = Date.now();
          this.renderTimer();
        },
        onReset: () => {
          this.timerState = resetPhase(this.timerState, this.settings);
          this.renderTimer();
        },
        onSkip: () => {
          this.timerState = nextPhase(this.timerState, this.settings);
          this.lastTick = Date.now();
          this.renderTimer();
          this.updateStatus();
        },
        onHide: () => this.hideTimer(),
        onJumpRed: () => this.jumpToFirstRed(),
        onRecallAgain: () => this.collapseActiveNote(true),
        onGrade: (grade) => void this.applyGrade(grade),
        onMove: (x, y) => {
          this.settings.timerX = x;
          this.settings.timerY = y;
          void this.saveSettings();
        },
        onCompactChange: (compact) => {
          this.settings.compactByDefault = compact;
          void this.saveSettings();
        }
      },
      { x: this.settings.timerX, y: this.settings.timerY, compact: this.settings.compactByDefault }
    );
    this.renderTimer();
  }
  hideTimer() {
    var _a;
    (_a = this.timerWidget) == null ? void 0 : _a.destroy();
    this.timerWidget = null;
  }
  /** Stop the session completely: paused fresh focus phase + summary. */
  stopTimerSession() {
    const summary = stopSummary(this.timerState);
    this.timerState = stopSession(this.timerState, this.settings);
    this.sessionNotePath = null;
    this.renderTimer();
    this.updateStatus();
    new import_obsidian26.Notice(summary);
  }
  activeNotePath() {
    var _a, _b, _c, _d, _e;
    return (_e = (_d = (_b = (_a = this.app.workspace.activeEditor) == null ? void 0 : _a.file) == null ? void 0 : _b.path) != null ? _d : (_c = this.app.workspace.getActiveFile()) == null ? void 0 : _c.path) != null ? _e : null;
  }
  /** Auto-pause / auto-resume based on visibility and the session note. */
  evaluateAttention() {
    const reason2 = shouldAutoPause({
      state: this.timerState,
      enabled: this.settings.autoPauseOnLeave,
      visible: document.visibilityState !== "hidden" && document.hasFocus(),
      onSessionNote: !this.sessionNotePath || this.activeNotePath() === this.sessionNotePath,
      pinned: this.settings.pinToSessionNote
    });
    if (reason2) {
      this.timerState = pauseForInactivity(this.timerState);
      this.renderTimer();
      if (this.settings.notifyOnPhaseEnd)
        new import_obsidian26.Notice(autoPauseNotice(reason2));
      return;
    }
    const resume = shouldAutoResume({
      autoResume: this.settings.autoResumeOnReturn,
      autoPaused: this.timerState.autoPaused === true,
      visible: document.visibilityState !== "hidden",
      pinned: this.settings.pinToSessionNote,
      onSessionNote: !this.sessionNotePath || this.activeNotePath() === this.sessionNotePath
    });
    if (resume) {
      this.timerState = resumeAfterAutoPause(this.timerState);
      this.lastTick = Date.now();
      this.lastActivityAt = Date.now();
      this.renderTimer();
    }
  }
  /**
   * v1.8.15 — Notion's Ctrl/Cmd+Alt+T. Anything still folded means "open the
   * whole note"; otherwise everything closes. Works at any nesting depth.
   */
  runToggleAll(editor) {
    var _a, _b;
    const doc = editor.getValue();
    const plan = planToggleAll(doc);
    if (!plan.total) {
      new import_obsidian26.Notice("No toggles in this note");
      return;
    }
    if (plan.doc !== doc) {
      const cursor = editor.getCursor();
      const scroll = (_a = editor.getScrollInfo) == null ? void 0 : _a.call(editor);
      editor.setValue(plan.doc);
      editor.setCursor(cursor);
      if (scroll)
        (_b = editor.scrollTo) == null ? void 0 : _b.call(editor, scroll.left, scroll.top);
    }
    new import_obsidian26.Notice(`${plan.opened ? "Opened" : "Closed"} ${plan.changed} of ${plan.total} toggles`);
  }
  /** Collapse every toggle in the active note (used on breaks / "recall again"). */
  collapseActiveNote(notify = false) {
    var _a;
    const editor = (_a = this.app.workspace.activeEditor) == null ? void 0 : _a.editor;
    if (!editor)
      return;
    const doc = editor.getValue();
    const collapsed = collapseAllToggles(doc);
    if (collapsed !== doc) {
      const cursor = editor.getCursor();
      editor.setValue(collapsed);
      editor.setCursor(cursor);
    }
    if (notify) {
      const stats = scanRecallStats(collapsed);
      new import_obsidian26.Notice(`All ${stats.total} toggles collapsed \u2014 recall again \u{1F534} ${stats.red}`);
    }
  }
  onTimerTick() {
    var _a, _b, _c;
    const now = Date.now();
    const elapsed = now - this.lastTick;
    this.lastTick = now;
    if (!this.timerState.running)
      return;
    if (this.timerState.phase === "focus" && isIdle(this.lastActivityAt, now, this.settings.idlePauseMinutes)) {
      this.timerState = pauseForInactivity(this.timerState);
      this.renderTimer();
      if (this.settings.notifyOnPhaseEnd)
        new import_obsidian26.Notice(autoPauseNotice("idle"));
      return;
    }
    const result = tick(this.timerState, elapsed, this.settings);
    this.timerState = result.state;
    this.renderTimer();
    if (result.phaseEnded) {
      this.updateStatus();
      (_a = this.timerWidget) == null ? void 0 : _a.flashPhaseEnd();
      if (this.settings.notifyOnPhaseEnd) {
        const ended = result.endedPhase === "focus" ? "Focus" : "Break";
        new import_obsidian26.Notice(`${ended} done \u2192 ${phaseLabel(this.timerState.phase)} \xB7 ${(_b = this.recallHint()) != null ? _b : ""}`.trim());
      }
      if (this.settings.soundOnPhaseEnd)
        this.buzz();
      if (result.endedPhase === "focus" && this.settings.autoCollapseOnBreak) {
        this.collapseActiveNote();
      }
      if (result.endedPhase === "focus" && this.settings.autoReview) {
        const doc = (_c = this.activeDoc()) != null ? _c : "";
        this.reviewSuggestion = suggestGrade(scanRecallStats(doc));
        this.reviewOpen = true;
        this.renderTimer();
      }
    }
  }
  buzz() {
    var _a;
    try {
      (_a = navigator.vibrate) == null ? void 0 : _a.call(navigator, [80, 60, 80]);
    } catch (e) {
    }
  }
  /** Colour stats of the active note, used for the break hint. */
  recallHint() {
    const doc = this.activeDoc();
    if (!doc)
      return void 0;
    const stats = scanRecallStats(doc);
    if (stats.total === 0)
      return void 0;
    return `\u{1F534} ${stats.red} \xB7 \u{1F7E1} ${stats.yellow} \xB7 \u{1F7E2} ${stats.green} of ${stats.total}`;
  }
  activeDoc() {
    var _a;
    const editor = (_a = this.app.workspace.activeEditor) == null ? void 0 : _a.editor;
    return editor ? editor.getValue() : null;
  }
  jumpToFirstRed() {
    var _a;
    const editor = (_a = this.app.workspace.activeEditor) == null ? void 0 : _a.editor;
    if (!editor) {
      new import_obsidian26.Notice("Open a note first.");
      return;
    }
    const stats = scanRecallStats(editor.getValue());
    if (stats.firstRedLine < 0) {
      new import_obsidian26.Notice("No \u{1F534} red toggles in this note \u2014 nice work.");
      return;
    }
    editor.setCursor({ line: stats.firstRedLine, ch: 0 });
    editor.scrollIntoView(
      { from: { line: stats.firstRedLine, ch: 0 }, to: { line: stats.firstRedLine, ch: 0 } },
      true
    );
  }
  renderTimer() {
    if (!this.timerWidget)
      return;
    const breakPhase = this.timerState.phase !== "focus";
    const recall = this.recallHint();
    const hint = this.timerState.autoPaused ? "Paused \u2014 tap \u25B6 to resume" : breakPhase ? recall : void 0;
    this.timerWidget.render({
      state: this.timerState,
      cycleSize: Math.max(1, Math.min(8, this.settings.sessionsBeforeLongBreak)),
      hint,
      canJumpRed: breakPhase && !!recall,
      canRecallAgain: breakPhase && !!recall,
      reviewOpen: this.reviewOpen,
      suggestedGrade: this.reviewSuggestion,
      scheduleLabel: this.scheduleLabel()
    });
  }
  updateStatus() {
    var _a, _b;
    const due = dueSummary((_a = this.settings.srs) != null ? _a : {}, Date.now());
    (_b = this.statusEl) == null ? void 0 : _b.setText(`${sessionSummary(this.timerState)}${due ? ` \xB7 ${due}` : ""}`);
  }
  /** "Next recall: …" line for the current note, if it has been graded before. */
  scheduleLabel() {
    var _a;
    const card = this.cardFor((_a = this.sessionNotePath) != null ? _a : this.activeNotePath());
    return card ? `Next recall: ${nextDueLabel(card, Date.now())}` : void 0;
  }
  /** Re-apply durations after a settings change without losing progress. */
  refreshTimerDurations() {
    if (!this.timerState.running) {
      this.timerState = {
        ...this.timerState,
        remaining: phaseDuration(this.timerState.phase, this.settings)
      };
    }
    this.renderTimer();
  }
  onunload() {
    var _a, _b;
    uninstallResearch(this);
    uninstallNotionWriting();
    this.hideTimer();
    this.stopAutoScroll(false);
    this.stopQuiz(false);
    (_a = this.scrollFabBtn) == null ? void 0 : _a.destroy();
    this.scrollFabBtn = null;
    (_b = this.holdPause) == null ? void 0 : _b.detach();
    this.holdPause = null;
  }
  /**
   * v1.1.5 — show / hide the floating launch button.
   * Visible only when the setting is on, a note is open and the running
   * control bar is not on screen (tap = start/pause, long-press = sheet).
   */
  syncScrollFab() {
    var _a;
    const mdView = this.app.workspace.getActiveViewOfType(import_obsidian26.MarkdownView);
    const overlayOpen = this.scrollSheetOpen || !!document.body.querySelector(".modal-container, .modal-bg");
    const want = fabShouldShow(
      !!this.settings.scrollFab,
      !!this.app.workspace.getActiveFile(),
      !!this.scrollBar,
      !!mdView,
      overlayOpen
    );
    if (!want) {
      (_a = this.scrollFabBtn) == null ? void 0 : _a.destroy();
      this.scrollFabBtn = null;
      return;
    }
    if (!this.scrollFabBtn) {
      this.scrollFabBtn = new ScrollFab({
        onTap: () => this.toggleAutoScroll(),
        onLongPress: () => {
          this.scrollSheetOpen = true;
          this.syncScrollFab();
          new ScrollSheetModal(this.app, this).open();
        }
      });
    }
    this.scrollFabBtn.setReverse(!!this.settings.scrollReverse);
    this.scrollFabBtn.setRunning(this.scrollRunning);
    this.scrollFabBtn.setPinned(!this.scrollRunning || this.scrollSheetOpen);
  }
  /**
   * v1.1.6 — guard for actions that only make sense mid-session.
   * Shows the exact command to run instead of failing silently.
   */
  requireScrollRunning() {
    if (this.scrollPlan.length > 0)
      return true;
    new import_obsidian26.Notice(MSG_NOT_RUNNING, 6e3);
    return false;
  }
  /** v1.1.6 — settings ON/OFF switch: start or stop the session. */
  async setAutoScrollEnabled(on) {
    if (on) {
      if (this.scrollPlan.length === 0)
        this.startAutoScroll();
      else if (!this.scrollRunning)
        this.toggleAutoScroll();
    } else if (this.scrollPlan.length > 0) {
      this.stopAutoScroll(true);
    }
    this.syncScrollFab();
  }
  /** Is a session currently live (running or paused)? */
  autoScrollActive() {
    return this.scrollRunning;
  }
  /* ==================== v1.0.9: auto-scroll + auto-toggle ==================== */
  /**
   * The scroll container of the active markdown view (reading or live preview).
   * v1.1.7 — go through the MarkdownView API first; the old document-wide
   * querySelector could land on a hidden background-tab preview (or an
   * unrendered view on mobile) and report "no toggles" while the note on
   * screen clearly has them.
   */
  /**
   * v1.2.1 — status notice that respects "quiet mode". Errors keep using
   * `new Notice(...)` directly so they are never swallowed.
   */
  say(message, ms3 = 3e3) {
    if (this.settings.scrollQuiet)
      return;
    new import_obsidian26.Notice(message, ms3);
  }
  /** v1.4.10 — candidates + pick rule live in `src/scroll-container.ts`. */
  scrollCandidates() {
    var _a, _b, _c;
    const view = this.app.workspace.getActiveViewOfType(import_obsidian26.MarkdownView);
    const root = view ? (_b = (_a = view.previewMode) == null ? void 0 : _a.containerEl) != null ? _b : view.contentEl : null;
    return [
      ...viewScrollCandidates(root, (_c = view == null ? void 0 : view.contentEl) != null ? _c : null),
      ...documentScrollCandidates(document)
    ];
  }
  /** The element autoscroll writes `scrollTop` to, or `null` if none scrolls. */
  findScrollContainer() {
    return pickScrollContainer(this.scrollCandidates());
  }
  /** Good enough to *scan* for toggles (may not scroll). */
  findViewContainer() {
    return pickAnyContainer(this.scrollCandidates());
  }
  /**
   * v1.5.4 — the raw markdown of the active note.
   *
   * In Reading View `editor.getValue()` can lag, so `view.data` (what Obsidian
   * last loaded from disk) is preferred: the source is the only DOM-independent
   * truth about how many toggles the note really has.
   */
  noteSource() {
    var _a, _b, _c, _d;
    const view = this.app.workspace.getActiveViewOfType(import_obsidian26.MarkdownView);
    return (_d = (_c = view == null ? void 0 : view.data) != null ? _c : (_b = (_a = view == null ? void 0 : view.editor) == null ? void 0 : _a.getValue) == null ? void 0 : _b.call(_a)) != null ? _d : "";
  }
  /**
   * v1.1.7 — does the active note's *source* contain toggles? Used when the
   * DOM scan finds nothing: if the source has toggles the view is probably
   * still rendering (or showing a stale container), so we retry once.
   */
  sourceHasToggles() {
    return scanSourceToggles(this.noteSource()).total > 0;
  }
  /**
   * v1.5.4 — how many toggles the *source* has for the current filter.
   *
   * This is what makes "No toggles match this selection (🔴 …)" honest: before
   * v1.5.4 the check ran against a lazily rendered DOM, so a red toggle below
   * the fold looked like "no red toggles at all".
   */
  sourceMatchCount(filter = []) {
    return sourceMatchCount(this.noteSource(), filter);
  }
  /** Per-kind counts straight from the note text, for read-outs and stats. */
  sourceKindBreakdown() {
    return sourceKindCounts(this.noteSource());
  }
  /** Has Obsidian rendered every toggle the source has? */
  renderedFully() {
    return isFullyRendered(this.scrollNoteTotal, this.scrollSourceTotal);
  }
  /**
   * v1.5.4 — turn Obsidian's lazy preview rendering off for the run, so the
   * stop planner sees the *whole* note instead of the first screenful.
   */
  beginFullRender() {
    var _a;
    if ((_a = this.scrollFullRender) == null ? void 0 : _a.forced)
      return false;
    const view = this.app.workspace.getActiveViewOfType(import_obsidian26.MarkdownView);
    const handle = ensureFullRender(view);
    this.scrollFullRender = handle;
    return handle.forced;
  }
  /** Give lazy rendering back once the run is over. */
  endFullRender() {
    document.body.classList.remove("ntt-review-session");
    restoreFullRender(this.scrollFullRender);
    this.scrollFullRender = null;
  }
  /** Every rendered toggle in the active note, with its offset and colour. */
  collectStops(container, filter = []) {
    return this.perf.remeasure.measure(() => nowMs(), () => this.collectStopsNow(container, filter));
  }
  collectStopsNow(container, filter = []) {
    const scan = scanToggleEls(
      container,
      (el2) => filter.length === 0 ? true : matchesFilter(kindOf(toggleTypeOf(el2)), filter)
    );
    const base = container.getBoundingClientRect().top - container.scrollTop, source = this.noteSource(), hasSource = sourceQuestions(source).length > 0;
    return scan.flatMap((s, index) => {
      var _a, _b;
      const src = sourceQuestionFor(s.el, source);
      if (hasSource && !src)
        return [];
      const rect = s.el.getBoundingClientRect();
      return {
        index,
        ordinal: (_a = src == null ? void 0 : src.ordinal) != null ? _a : s.ordinal,
        question: (_b = src == null ? void 0 : src.question) != null ? _b : s.question,
        identity: s.identity,
        top: Math.max(0, Math.round(rect.top - base)),
        height: Math.round(rect.height),
        color: kindOf(toggleTypeOf(s.el)),
        el: s.el
      };
    });
  }
  /**
   * v1.5.0 — per-kind counts + percentages for the active note.
   *
   * v1.5.5 — counted from the note *source*, not the rendered DOM. Reading View
   * only renders the screenful around the reader, so the DOM scan reported
   * "12 toggles" on a 71-toggle note and greyed out filters that really do have
   * matches. The DOM is only a fallback for the no-active-file case.
   */
  calloutBreakdown() {
    const source = scanSourceToggles(this.noteSource());
    if (source.total > 0)
      return countKinds(source.kinds);
    const container = this.findViewContainer();
    if (!container)
      return countKinds([]);
    return countKinds(this.collectStops(container).map((s) => s.color));
  }
  /** v1.2.0 — is this toggle currently expanded? */
  isToggleOpen(el2) {
    return isToggleOpen(el2);
  }
  setToggleOpen(el2, open) {
    setToggleOpen2(el2, open);
  }
  /**
   * v1.4.3 — open (or close) every answer toggle in the active note in one go.
   * Works during a quiz too: the quiz's own classes are updated so the run
   * does not fight the reader.
   * v1.7.1 — Obsidian renders Reading View lazily, so only the first screenful
   * used to flip. Now the full render is forced first, the DOM is given time
   * to catch up with the source, nested toggles are included, and the notice
   * says "N of M" honestly whenever the note is still only partly rendered.
   * v1.7.3 — sticky only while nothing else owns the toggles: during an
   * autoscroll run or a quiz it is a one-shot flip (a remembered "open" would
   * be re-applied on the next DOM insert and pop the run's closed answer open).
   */
  async setAllAnswersOpen(open) {
    var _a;
    const container = this.findViewContainer();
    if (!container) {
      new import_obsidian26.Notice("Open a note first.");
      return;
    }
    const src = scanSourceToggles(this.noteSource());
    const want = open ? "open" : "closed";
    if (this.answerWantCanStick())
      rememberAnswerWant(this.answerWant, this.activeNotePath(), want);
    else
      forgetAnswerWant(this.answerWant);
    if (this.beginFullRender())
      await waitFor(() => noteToggleCount(container) >= src.total);
    const result = await runAnswerSweep({
      container,
      scroller: (_a = this.scrollContainer) != null ? _a : this.findScrollContainer(),
      foldableEls: foldableToggleEls,
      sourceFoldable: src.foldable,
      apply: (root) => this.applyAnswerWant(root, want),
      frame: () => new Promise(
        (done) => window.requestAnimationFrame(() => window.setTimeout(done, 16))
      ),
      now: () => performance.now()
    });
    if (!this.settings.scrollQuiet || answersNoticeIsImportant(result))
      new import_obsidian26.Notice(answersNotice(open, result));
  }
  /** v1.7.3 — may an Open all / Close all outlive the tap? Not while a run or quiz owns the toggles. */
  answerWantCanStick() {
    return !this.quizState;
  }
  // v1.9.29 — a run follows it (runAnswerRule)
  readMs(holdMs, parked) {
    return parked && this.scrollOpenEl ? answerReadMs(answerTextOf(this.scrollOpenEl), this.settings.scrollReadWps, holdMs, this.settings.scrollReadMaxSec) : 0;
  }
  runAnswers() {
    return runAnswerRule(this.quizState ? null : wantedAnswerState(this.answerWant, this.activeNotePath()), this.settings.scrollAutoOpen, this.settings.scrollAutoClose);
  }
  /**
   * v1.7.2 — give every foldable toggle inside `root` the state the reader
   * last asked for. Returns how many actually changed. A no-op when no Open
   * all / Close all command is in force for the active note, and (v1.7.3)
   * while an autoscroll run or a quiz is driving the toggles itself.
   */
  applyWantedAnswers(root) {
    if (!root || !this.answerWantCanStick())
      return 0;
    const want = wantedAnswerState(this.answerWant, this.activeNotePath());
    return want ? this.applyAnswerWant(root, want) : 0;
  }
  /** Flip every foldable toggle inside `root` to `want`; returns how many changed. */
  applyAnswerWant(root, want) {
    if (!root)
      return 0;
    this.answerApplying = true;
    try {
      const io = { isOpen: isToggleOpen, setOpen: setToggleOpen2, setQuizVisible };
      return applyWantedToAll(foldableToggleEls(root), want, answerApplyIo(want, !!this.quizState, io));
    } finally {
      this.answerApplying = false;
    }
  }
  /** Forget the command (note switch, a manual tap, a run or quiz taking over). */
  clearAnswerWant() {
    forgetAnswerWant(this.answerWant);
  }
  /** Re-apply the quiz answer rule after the "keep answers open" switch flips. */
  refreshQuizAnswerVisibility() {
    if (!this.quizState)
      return;
    this.applyQuizVisibility(this.quizState.at, this.quizState.phase === "reveal");
  }
  /**
   * v1.1.8 — freeze the loop while a finger is held anywhere on the note.
   * `scrollRunning` stays true, so this never touches the user's own pause.
   */
  holdPauseStart() {
    var _a;
    if (!this.scrollRunning || this.scrollHoldPaused)
      return;
    this.scrollHoldPaused = true;
    this.scrollHoldAt = performance.now();
    if (this.scrollRaf !== null) {
      window.cancelAnimationFrame(this.scrollRaf);
      this.scrollRaf = null;
    }
    (_a = this.scrollFabBtn) == null ? void 0 : _a.setPinned(true);
  }
  /** Resume at exactly the same speed / direction / dwell state. */
  holdPauseEnd() {
    var _a;
    if (!this.scrollHoldPaused)
      return;
    this.scrollHoldPaused = false;
    const held = Math.max(0, performance.now() - this.scrollHoldAt);
    this.thinkGate.shift(held);
    if (this.scrollDwellUntil)
      this.scrollDwellUntil += held;
    if (this.scrollHoldUntil)
      this.scrollHoldUntil += held;
    if (this.scrollOpenedAt)
      this.scrollOpenedAt += held;
    this.scrollHoldAt = 0;
    this.scrollLastFrame = 0;
    if (this.scrollContainer)
      this.scrollPos = this.scrollContainer.scrollTop;
    (_a = this.scrollFabBtn) == null ? void 0 : _a.setPinned(!this.scrollRunning);
    if (this.scrollRunning)
      this.scheduleScrollFrame();
  }
  /** Attach / detach the document-level hold listener with the session. */
  syncHoldPause() {
    const want = this.scrollPlan.length > 0;
    if (want && !this.holdPause) {
      this.holdPause = new HoldPause({
        isActive: () => this.scrollRunning,
        onHold: () => this.holdPauseStart(),
        onRelease: () => this.holdPauseEnd()
      });
      this.holdPause.attach();
    } else if (!want && this.holdPause) {
      this.holdPause.detach();
      this.holdPause = null;
      this.scrollHoldPaused = false;
    }
  }
  toggleAutoScroll() {
    if (this.scrollRunning) {
      this.holdPauseStart();
      this.scrollRunning = false;
      refreshVoiceFab();
      document.body.classList.toggle("ntt-review-scrolling", this.scrollRunning);
      this.renderScrollBar();
      this.syncScrollFab();
      new import_obsidian26.Notice(`Autoscroll paused \u2014 ${hotkeyLabel("smart-autoscroll")} se resume.`);
      return;
    }
    if (this.scrollPlan.length === 0)
      this.startAutoScroll();
    else {
      this.scrollRunning = true;
      this.holdPauseEnd();
      refreshVoiceFab();
      document.body.classList.toggle("ntt-review-scrolling", this.scrollRunning);
      this.scrollLastFrame = 0;
      this.scheduleScrollFrame();
      this.renderScrollBar();
      this.syncScrollFab();
    }
  }
  /** v1.1.1 — the current pause-at configuration. */
  modeConfig() {
    var _a, _b, _c, _d, _e;
    if ((_a = this.settings.scrollStartSequence) == null ? void 0 : _a.length)
      return { mode: "route", picks: [], route: questionRoute(this.noteSource(), this.settings.scrollStartSequence.filter((n) => matchesQuestionParity(n, this.settings.scrollMode))), loopRoute: this.settings.scrollLoopRoute };
    return {
      mode: this.settings.scrollMode === "odd" || this.settings.scrollMode === "even" ? "all" : this.settings.scrollMode,
      picks: (_b = this.settings.scrollPicks) != null ? _b : [],
      route: (_c = this.settings.scrollRoute) != null ? _c : [],
      loopRoute: !!this.settings.scrollLoopRoute,
      shuffleFrom: (_d = this.settings.scrollShuffleFrom) != null ? _d : 0,
      shuffleTo: (_e = this.settings.scrollShuffleTo) != null ? _e : 0
    };
  }
  /** FSRS cards for the active note. */
  scrollCards(path = ((_c) => (_c = ((_b) => (_b = this.scrollNotePath) != null ? _b : ((_a) => (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path)())()) != null ? _c : "")()) {
    if (!path)
      return [];
    return loadDeck(this.settings.scrollMemory, path);
  }
  async saveScrollCards(path, cards) {
    this.settings.scrollMemory = saveDeck(this.settings.scrollMemory, path, cards);
    await this.saveSettings();
  }
  /**
   * v1.5.4 — the exact screen derivation for the live container, shared with the
   * settings tab / quick sheet read-out so the numbers can never disagree.
   */
  screenPlanFor(container = ((_d) => (_d = this.scrollContainer) != null ? _d : this.findViewContainer())()) {
    var _a, _b;
    const el2 = container;
    return screenPlan(
      (_a = el2 == null ? void 0 : el2.scrollHeight) != null ? _a : 0,
      (_b = el2 == null ? void 0 : el2.clientHeight) != null ? _b : 0,
      this.settings.scrollViewportPct,
      this.settings.scrollScreenOverlap
    );
  }
  /** "745 px × 90% = 670 px · overlap 10% = 67 px · step 603 px · 12 screens" */
  screenPlanSummary() {
    var _a;
    const container = (_a = this.scrollContainer) != null ? _a : this.findViewContainer();
    if (!container)
      return "Open a note to see the live screen calculation.";
    return describeScreenPlan(this.screenPlanFor(container));
  }
  /**
   * v1.5.3 — screen stops use one percentage of the live viewport on every device.
   * v1.5.4 — filter pruning waits until the DOM has caught up with the source,
   * so a half-rendered note can no longer drop screens that do hold a match.
   */
  screenPlanTops(container, keptTops) {
    var _a;
    const filtered = ((_a = this.settings.scrollFilter) != null ? _a : []).length > 0;
    const maxScroll = container.scrollHeight - container.clientHeight;
    const plan = this.screenPlanFor(container);
    return screensFromStart(plannedScreenTops(plan, filtered, keptTops, this.renderedFully(), maxScroll), keptTops, this.settings, plan.screenPx).map((t) => Math.min(t, Math.max(0, maxScroll)));
  }
  /**
   * v1.1.1 — build the plan: colour filter first, then the pause-at mode
   * (every / odd / even / custom / route / shuffle) and tall-toggle chunking.
   */
  buildScrollPlan(container) {
    var _a, _b;
    const kept = this.collectStops(container, this.settings.scrollFilter);
    kept.splice(0, kept.length, ...sessionStops(kept, this.settings));
    this.scrollTotalItems = kept.length;
    this.scrollNoteTotal = noteToggleCount(container);
    this.scrollSourceTotal = scanSourceToggles(this.noteSource()).total;
    const cfg = this.modeConfig();
    const byOrdinal = new Map(kept.map((s) => [s.ordinal, s]));
    const items = kept.map((s) => ({ ordinal: s.ordinal, top: s.top, height: s.height }));
    const toggleStops = buildModeStops(items, cfg, container.clientHeight, this.settings.scrollChunkTall);
    const advanceBy = (_a = this.settings.scrollAdvanceBy) != null ? _a : "toggles";
    const keptTops = kept.map((s) => s.top);
    const screenEntry = (top, part) => ({ index: -1, top, color: "other", ordinal: 0, part });
    if (advanceBy === "screens" && !((_b = this.settings.scrollStartSequence) == null ? void 0 : _b.length) && !["odd", "even"].includes(this.settings.scrollMode))
      return this.screenPlanTops(container, keptTops).map(screenEntry);
    const ordered = orderModeStops(toggleStops, cfg, this.settings.scrollReverse);
    const togglePlan = ordered.flatMap((ms3) => {
      const src = byOrdinal.get(ms3.ordinal);
      if (!src)
        return [];
      return [{
        index: src.index,
        top: ms3.top,
        color: src.color,
        el: src.el,
        identity: src.identity,
        ordinal: ms3.ordinal,
        part: ms3.part
      }];
    });
    if (advanceBy !== "both")
      return togglePlan;
    const plan = this.screenPlanFor(container);
    const gaps = gapScreenStops(
      togglePlan.map((s) => ({ top: s.top, key: `${s.identity}:${s.part}` })),
      plan.stepPx,
      Math.max(0, container.scrollHeight - container.clientHeight),
      screenMergeTolerance(plan.screenPx)
    );
    return [...togglePlan, ...gaps.map((g, i) => screenEntry(g.top, i))].sort((a, b) => a.top - b.top);
  }
  /** Rebuild the shuffle route from this note's FSRS memory. */
  async rebuildShuffleRoute(notify = true) {
    var _a, _b, _c;
    const container = this.findViewContainer();
    const path = (_b = (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _b : "";
    if (!container || !path) {
      new import_obsidian26.Notice("Open a note first \u2014 shuffle needs a note view.");
      return;
    }
    this.measureScrollBoxes(container);
    const total = this.scrollTotalItems;
    if (total === 0) {
      new import_obsidian26.Notice("No toggles found in this note.");
      return;
    }
    const order = buildShuffleOrder(this.scrollCards(path), total, {
      from: this.settings.scrollShuffleFrom,
      to: this.settings.scrollShuffleTo,
      seed: Date.now() & 65535,
      retention: this.settings.scrollRetention,
      newMix: this.settings.scrollNewMix
    });
    const typed = (_c = this.settings.scrollRoute) != null ? _c : [];
    if (this.settings.scrollMode === "route" && typed.length) {
      this.settings.scrollUserRoute = [...typed];
    }
    this.settings.scrollMode = "shuffle";
    this.settings.scrollRoute = order;
    await this.saveSettings();
    if (notify) {
      new import_obsidian26.Notice(
        `\u{1F500} Shuffle ready \u2014 ${order.length} toggles.
${deckSummary(
          deckStats2(this.scrollCards(path), total, { retention: this.settings.scrollRetention })
        )}`
      );
    }
  }
  /** Deck summary for the current note, or null when nothing is measured yet. */
  scrollDeckStats() {
    var _a, _b, _c;
    const path = (_c = (_b = this.scrollNotePath) != null ? _b : (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _c : "";
    if (!path)
      return null;
    const total = this.scrollTotalItems || this.scrollBoxes.length;
    if (!total)
      return null;
    return deckStats2(this.scrollCards(path), total, {
      from: this.settings.scrollShuffleFrom,
      to: this.settings.scrollShuffleTo,
      retention: this.settings.scrollRetention
    });
  }
  /** How many toggles fall due on each of the next 7 days. */
  scrollForecast() {
    var _a, _b, _c;
    const path = (_c = (_b = this.scrollNotePath) != null ? _b : (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _c : "";
    const total = this.scrollTotalItems || this.scrollBoxes.length;
    if (!path || !total)
      return [];
    return forecastDue(this.scrollCards(path), total, 7, {
      from: this.settings.scrollShuffleFrom,
      to: this.settings.scrollShuffleTo,
      retention: this.settings.scrollRetention
    });
  }
  async resetScrollMemory() {
    var _a, _b;
    const path = (_b = (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _b : "";
    if (!path)
      return;
    this.settings.scrollMemory = resetDeck(this.settings.scrollMemory, path);
    await this.saveSettings();
    new import_obsidian26.Notice("Revision memory reset \u2014 every toggle is new again.");
  }
  /** Auto-grade the toggle we are leaving (shuffle mode only). */
  async gradeLeavingStop(ordinal, openedMs) {
    if (!this.settings.scrollAutoGrade || this.settings.scrollMode !== "shuffle")
      return;
    const path = this.scrollNotePath;
    if (!path || !ordinal)
      return;
    const planned = Math.max(1, clampHold(this.settings.scrollHold)) * 1e3;
    const grade = gradeFromDwell(openedMs / planned, this.scrollSeen.has(ordinal));
    this.scrollSeen.add(ordinal);
    const cards = recordReview(this.settings.scrollMemory, path, ordinal, grade);
    const names = ["", "Again", "Hard", "Good", "Easy"];
    this.scrollLastGrade = `toggle ${ordinal} \xB7 ${(openedMs / 1e3).toFixed(1)}s \u2192 ${names[grade]} (${grade})`;
    await this.saveScrollCards(path, cards);
  }
  /** v1.5.1 — Reading View gives one stable DOM surface for mobile + desktop. */
  ensureReadingMode() {
    const next = ensureReadingView(this.app, {
      forceReading: this.settings.scrollForceReading,
      restoreMode: this.settings.scrollRestoreMode,
      snapshot: this.scrollModeSnapshot,
      leaf: this.scrollModeLeaf
    });
    this.scrollModeSnapshot = next.snapshot;
    this.scrollModeLeaf = next.leaf;
    return next.switched;
  }
  /** Restore only the view autoscroll changed, never a different active note. */
  restoreReadingMode() {
    restoreReadingView(this.scrollModeLeaf, this.scrollModeSnapshot);
    this.scrollModeSnapshot = null;
    this.scrollModeLeaf = null;
  }
  /** Start again shortly unless a run began meanwhile; `counted` retries are rate-limited. */
  retryStart(delayMs, counted = false) {
    if (counted) {
      if (this.scrollRetryPending)
        return;
      this.scrollRetryPending = true;
      this.scrollRenderRetries += 1;
    }
    window.setTimeout(() => {
      if (counted)
        this.scrollRetryPending = false;
      if (!this.scrollRunning && this.scrollPlan.length === 0)
        this.startAutoScroll();
    }, delayMs);
  }
  startAutoScroll() {
    var _a, _b, _c;
    if (this.ensureReadingMode())
      return this.retryStart(180);
    if (this.beginFullRender())
      return this.retryStart(220);
    document.body.classList.add("ntt-review-session");
    const container = this.findScrollContainer();
    if (!container) {
      if (shouldWaitForScrollable(!!this.findViewContainer(), this.sourceHasToggles(), this.scrollRenderRetries)) {
        return this.retryStart(350, true);
      }
      new import_obsidian26.Notice(this.findViewContainer() ? MSG_NO_SCROLLER : "Open a note first.", 8e3);
      this.endFullRender();
      return;
    }
    this.scrollStuckSince = 0;
    this.scrollContainer = container;
    this.scrollNotePath = (_b = (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _b : null;
    this.scrollSeen = /* @__PURE__ */ new Set();
    this.applyPerNoteScrollPrefs();
    const firstQ = (_c = this.settings.scrollStartSequence) == null ? void 0 : _c.find((n) => matchesQuestionParity(n, this.settings.scrollMode));
    if (firstQ && this.scrollRenderRetries < 80 && seekExactQuestion(container, this.collectStops(container), firstQ))
      return this.retryStart(200, true);
    document.body.classList.add("ntt-review-measuring");
    const plan = this.buildScrollPlan(container);
    document.body.classList.remove("ntt-review-measuring");
    if (plan.length === 0) {
      const inSource = this.sourceMatchCount(this.settings.scrollFilter);
      const stillRendering = inSource > 0 && !this.renderedFully();
      const seen = this.collectStops(container);
      const anyToggle = seen.length > 0;
      if (seekStartQuestion(container, seen, this.settings, this.scrollRenderRetries))
        return this.retryStart(300, true);
      if ((stillRendering || !anyToggle) && this.sourceHasToggles() && this.scrollRenderRetries < 4) {
        return this.retryStart(350, true);
      }
      this.scrollRenderRetries = 0;
      if (anyToggle || this.sourceHasToggles()) {
        new import_obsidian26.Notice(
          `No toggles match this selection (${filterLabel(this.settings.scrollFilter)} \xB7 ${modeLabel(
            this.modeConfig()
          )}) \u2014 note me is filter ke ${inSource} toggle hain \u2014 filter ya pause-at mode badlo.`,
          6e3
        );
        this.syncScrollFab();
        this.endFullRender();
        return;
      }
      this.say(MSG_PLAIN_SCROLL, 4e3);
    }
    this.scrollRenderRetries = 0;
    this.scrollPlan = plan;
    if (plan[0] && this.settings.scrollMode === "all" && !this.settings.scrollReverse)
      container.scrollTop = anchorScrollTop(container, plan[0].top, 0, this.settings.scrollStopAnchor);
    const routed = this.modeConfig().mode === "route" || this.modeConfig().mode === "shuffle";
    this.scrollAt = routed ? 0 : firstStopFrom(plan, container.scrollTop, this.settings.scrollReverse);
    this.scrollHoldUntil = 0;
    this.scrollOpenedAt = 0;
    this.scrollRunning = true;
    refreshVoiceFab();
    document.body.classList.toggle("ntt-review-scrolling", this.scrollRunning);
    this.scrollLastFrame = 0;
    this.scrollPos = seedStartOffset(
      container.scrollTop,
      container.scrollHeight - container.clientHeight,
      this.settings.scrollReverse
    );
    if (Math.floor(this.scrollPos) !== container.scrollTop) {
      container.scrollTop = Math.floor(this.scrollPos);
    }
    this.scrollMovedPx = 0;
    this.scrollDir = this.settings.scrollReverse ? -1 : 1;
    this.scrollDwellDir = this.scrollDir;
    this.scrollDwellUntil = 0;
    this.resetDwell();
    this.scrollRouteIdx = 0;
    this.scrollRouteStop = 0;
    this.scrollBoxes = [];
    this.scrollBoxesAt = 0;
    this.scrollTargetsKey = "";
    this.scrollVisit = null;
    this.scrollOpenEl = null;
    this.scrollPrevBehavior = container.style.scrollBehavior;
    container.style.scrollBehavior = "auto";
    if (!this.scrollBar && this.settings.scrollBarClassic) {
      this.scrollBar = new ScrollBar({
        onToggleRun: () => this.toggleAutoScroll(),
        onSlower: () => this.nudgeScrollSpeed(-SPEED_STEP),
        onFaster: () => this.nudgeScrollSpeed(SPEED_STEP),
        onReverse: () => this.setScrollReverse(!this.settings.scrollReverse),
        onFilter: () => new ScrollFilterModal(this.app, this).open(),
        onMode: () => new ScrollModeModal(this.app, this).open(),
        onDwell: () => new ScrollDwellModal(this.app, this).open(),
        onSpeedPresets: () => new ScrollSpeedModal(this.app, this).open(),
        onTop: () => this.scrollToStart(),
        onStop: () => this.stopAutoScroll(true),
        onClose: () => this.stopAutoScroll(true)
      });
    }
    this.scrollLastEvent = "";
    this.scrollLastGrade = "";
    document.body.classList.add(THINK_RUN_CLASS);
    document.body.classList.toggle(FOCUS_RUN_CLASS, this.settings.scrollFocusChrome);
    if (this.settings.scrollFocusChrome && import_obsidian26.Platform.isMobile)
      this.drawerGuard.start();
    document.body.classList.toggle(REDUCED_MOTION_CLASS, this.settings.scrollReducedMotion);
    this.thinkTimeline.reset();
    this.closeFilteredStrays(container, null);
    this.syncScrollDebugOverlay();
    this.say(sessionLabel(this.settings, plan.length));
    this.renderScrollBar();
    this.syncScrollFab();
    this.syncHoldPause();
    this.scheduleScrollFrame();
  }
  /** Reader parity: speed / direction / hold are remembered per note. */
  applyPerNoteScrollPrefs() {
    var _a;
    const path = this.scrollNotePath;
    if (!path)
      return;
    const saved = (_a = this.settings.scrollPerNote) == null ? void 0 : _a[path];
    if (!saved)
      return;
    this.settings.scrollSpeed = clampSpeed(saved.speed);
    this.settings.scrollReverse = !!saved.reverse;
    this.settings.scrollHold = clampHold(saved.hold);
  }
  async rememberPerNoteScrollPrefs() {
    var _a, _b, _c, _d;
    const path = (_c = (_b = this.scrollNotePath) != null ? _b : (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path) != null ? _c : null;
    if (!path)
      return;
    this.settings.scrollPerNote = {
      ...(_d = this.settings.scrollPerNote) != null ? _d : {},
      [path]: {
        speed: clampSpeed(this.settings.scrollSpeed),
        reverse: this.settings.scrollReverse,
        hold: clampHold(this.settings.scrollHold)
      }
    };
    await this.saveSettings();
  }
  /** "Go to first page" — jump to the start (or end in reverse) and continue. */
  scrollToStart() {
    var _a;
    const container = (_a = this.scrollContainer) != null ? _a : this.findScrollContainer();
    if (!container)
      return;
    container.scrollTop = this.settings.scrollReverse ? container.scrollHeight : 0;
    this.scrollPos = container.scrollTop;
    this.resetDwell();
    this.scrollDwellUntil = 0;
    this.scrollRouteIdx = 0;
    this.scrollRouteStop = 0;
    this.scrollAt = 0;
    this.scrollHoldUntil = 0;
    this.renderScrollBar();
  }
  stopAutoScroll(notify) {
    var _a, _b;
    this.scrollRunning = false;
    refreshVoiceFab();
    document.body.classList.toggle("ntt-review-scrolling", this.scrollRunning);
    this.closeScrollVisit();
    this.restoreReadingMode();
    this.endFullRender();
    this.scrollRenderRetries = 0;
    this.thinkGate.clear();
    if (this.scrollOpenEl)
      clearThinkMarks(this.scrollOpenEl);
    document.body.classList.remove(THINK_RUN_CLASS, FOCUS_RUN_CLASS, REDUCED_MOTION_CLASS);
    this.drawerGuard.stop();
    if (this.scrollOpenEl && this.runAnswers().close) {
      this.setToggleOpen(this.scrollOpenEl, false);
    }
    this.scrollOpenEl = null;
    this.restoreScrollSmoothing();
    this.scrollDwellUntil = 0;
    this.scrollThinkMs = 0;
    this.resetDwell();
    this.scrollBoxes = [];
    this.scrollTargets = [];
    this.scrollTargetsKey = "";
    if (this.scrollRaf !== null) {
      window.cancelAnimationFrame(this.scrollRaf);
      this.scrollRaf = null;
    }
    this.scrollPlan = [];
    this.scrollAt = -1;
    (_a = this.scrollBar) == null ? void 0 : _a.destroy();
    this.scrollBar = null;
    (_b = this.scrollDebugOverlay) == null ? void 0 : _b.destroy();
    this.scrollDebugOverlay = null;
    this.scrollHoldPaused = false;
    this.syncScrollFab();
    this.syncHoldPause();
    if (notify)
      this.say("Autoscroll stopped.");
  }
  async setScrollReverse(reverse) {
    this.settings.scrollReverse = reverse;
    await this.saveSettings();
    if (this.scrollPlan.length && this.scrollContainer) {
      this.refreshScrollPlan();
      const container = this.scrollContainer;
      const max = container.scrollHeight - container.clientHeight;
      this.scrollPos = seedStartOffset(container.scrollTop, max, reverse);
      if (Math.floor(this.scrollPos) !== container.scrollTop) {
        container.scrollTop = Math.floor(this.scrollPos);
      }
      this.scrollDir = reverse ? -1 : 1;
      this.scrollDwellDir = this.scrollDir;
      this.resetDwell();
      this.scrollDwellUntil = 0;
      this.scrollMovedPx = 0;
      this.scrollAt = firstStopFrom(this.scrollPlan, this.scrollPos, reverse);
    }
    await this.rememberPerNoteScrollPrefs();
    this.renderScrollBar();
    this.syncScrollFab();
    this.say(reverse ? "Autoscroll: reverse \u2191" : "Autoscroll: forward \u2193");
  }
  async setScrollFilter(filter) {
    applyScrollFilter(this.settings, filter);
    await this.saveSettings();
    if (this.scrollContainer && this.scrollPlan.length) {
      this.refreshScrollPlan();
    }
    this.renderScrollBar();
    this.say(`Autoscroll filter: ${filterLabel(this.settings.scrollFilter)}`);
  }
  async nudgeScrollSpeed(delta) {
    this.settings.scrollSpeed = clampSpeed(this.settings.scrollSpeed + delta);
    await this.saveSettings();
    await this.rememberPerNoteScrollPrefs();
    this.renderScrollBar();
  }
  /** Recompute the plan mid-session (filter / mode / direction changed). */
  refreshScrollPlan() {
    const container = this.scrollContainer;
    if (!container)
      return;
    resetRunGate(this);
    this.scrollPlan = this.buildScrollPlan(container);
    this.scrollAt = 0;
    this.scrollBoxes = [];
    this.scrollBoxesAt = 0;
    this.scrollTargetsKey = "";
    this.scrollRouteIdx = 0;
    this.scrollRouteStop = 0;
    this.resetDwell();
    this.scrollDwellUntil = 0;
    this.scrollDir = this.settings.scrollReverse ? -1 : 1;
    this.scrollDwellDir = this.scrollDir;
    this.scrollHoldUntil = 0;
    this.closeFilteredStrays(container, null);
    this.renderScrollBar();
  }
  /** "3/12" — route legs in route/shuffle mode, dwell stops otherwise. */
  scrollProgressLabel() {
    var _a;
    const route = (_a = this.settings.scrollRoute) != null ? _a : [];
    if ((this.settings.scrollMode === "route" || this.settings.scrollMode === "shuffle") && route.length) {
      return `${Math.min(this.scrollRouteIdx + 1, route.length)}/${route.length}`;
    }
    const total = this.scrollTargets.length || this.scrollPlan.length;
    return total ? `${Math.min(this.scrollAt + 1, total)}/${total}` : "0/0";
  }
  /** Mount or drop the debug overlay to match the setting. */
  syncScrollDebugOverlay() {
    var _a;
    this.thinkTimeline.enabled = !!this.settings.scrollTimingDebug;
    if ((this.settings.scrollDebug || this.settings.scrollTimingDebug) && this.scrollRunning) {
      if (!this.scrollDebugOverlay) {
        this.scrollDebugOverlay = new ScrollDebugOverlay();
        this.scrollDebugOverlay.mount(document.body);
      }
    } else {
      (_a = this.scrollDebugOverlay) == null ? void 0 : _a.destroy();
      this.scrollDebugOverlay = null;
    }
  }
  paintScrollDebug(frame, ts) {
    var _a;
    const overlay = this.scrollDebugOverlay;
    const container = this.scrollContainer;
    if (!overlay || !container)
      return;
    overlay.update({
      ...loopFrame({
        pos: this.scrollPos,
        container,
        speed: clampSpeed(this.settings.scrollSpeed),
        dir: this.scrollDir,
        mode: this.settings.scrollMode,
        routeIdx: this.scrollRouteIdx,
        routeLen: ((_a = this.settings.scrollRoute) != null ? _a : []).length,
        routeStop: this.scrollRouteStop,
        stops: this.scrollTargets.length,
        at: this.scrollAt,
        dwellKey: this.scrollDwellKey,
        dwellUntil: this.scrollDwellUntil,
        ts,
        lastEvent: this.scrollLastEvent,
        lastGrade: this.scrollLastGrade,
        progress: this.scrollProgressLabel()
      }),
      thinkPhase: this.thinkGate.phaseLabel(ts),
      timing: this.thinkTimeline.enabled ? this.thinkTimeline.lines() : void 0,
      ...this.filterTelemetry(container),
      ...this.stopTelemetry(container),
      ...frame
    });
  }
  /**
   * v1.4.9 — stop / anchor / skip read-out: which stop the loop is on, the
   * anchored offset it parks at, the orientation the anchor maths ran against,
   * and how many stops a layout shift left behind (recovered). Reverse legs use
   * the same numbers; only the direction line differs.
   */
  stopTelemetry(container) {
    var _a, _b, _c, _d;
    const stop = this.scrollAt >= 0 ? this.scrollTargets[this.scrollAt] : void 0;
    return stopFrame({
      anchor: String((_a = this.settings.scrollStopAnchor) != null ? _a : DEFAULT_STOP_ANCHOR),
      anchorTop: stop ? stop.top : null,
      stopTop: (_c = (_b = this.scrollBoxes.find((b) => b.page === (stop == null ? void 0 : stop.page))) == null ? void 0 : _b.top) != null ? _c : null,
      width: container.clientWidth,
      height: container.clientHeight,
      layoutSig: layoutSignature(this.scrollBoxes),
      stopKey: (_d = stop == null ? void 0 : stop.key) != null ? _d : this.scrollDwellKey,
      visited: this.scrollVisited.size,
      pending: Math.max(0, this.scrollTargets.length - this.scrollVisited.size),
      skipped: this.scrollSkipCount,
      lastSkips: this.scrollLastSkips,
      reverseWrap: this.scrollDir < 0 ? Math.max(0, this.scrollTargets.length - 1) : null
    });
  }
  /**
   * v1.2.5 — colour-filter read-out for the debug overlay: what was found,
   * what survived the filter, and which raw type the current target was
   * graded from. This is what makes a "Red only finds nothing" report
   * diagnosable from the phone screen.
   */
  filterTelemetry(container) {
    const filter = this.settings.scrollFilter;
    const all = this.collectStops(container, filter);
    const target = this.scrollPlan[this.scrollAt];
    return filterFrame({
      filterLabel: filterLabel(filter),
      found: Math.max(collectToggleEls(container).length, all.length),
      kept: all.filter((s) => matchesFilter(s.color, filter)).length,
      colors: colorCounts(this.collectStops(container).map((s) => s.color)),
      targetColor: target ? target.color : null,
      targetType: (target == null ? void 0 : target.el) ? toggleTypeOf(target.el) : null
    });
  }
  renderScrollBar() {
    var _a;
    (_a = this.scrollBar) == null ? void 0 : _a.render({
      running: this.scrollRunning,
      speed: this.settings.scrollSpeed,
      reverse: this.settings.scrollReverse,
      filterLabel: filterLabel(this.settings.scrollFilter),
      progress: this.scrollProgressLabel(),
      modeIcon: modeIcon(this.settings.scrollMode),
      modeLabel: modeLabel(this.modeConfig()),
      dwellLabel: formatDwell(clampHold(this.settings.scrollHold)),
      speedLabel: `${multiplierFromSpeed(this.settings.scrollSpeed)}x`
    });
  }
  /* ---------- v1.1.2: the reader's own loop mechanics ---------- */
  /** Current pause rules in the reader's DwellSettings shape. */
  dwellCfg() {
    return {
      ...toDwellSettings(
        this.modeConfig(),
        clampHold(this.settings.scrollHold),
        // Tall answers must be paged in every advance mode. “Screens” adds
        // note-level stops; “Both” must still finish each selected toggle.
        this.settings.scrollChunkTall
      ),
      loopRoute: this.settings.scrollLoopRoute
    };
  }
  /** Measure the colour-filtered toggles as page boxes in content space. */
  measureScrollBoxes(container) {
    const t0 = nowMs();
    const kept = this.collectStops(container, this.settings.scrollFilter);
    kept.splice(0, kept.length, ...sessionStops(kept, this.settings));
    const grew = kept.length > this.scrollTotalItems;
    kept.splice(0, kept.length, ...sessionStops(kept, this.settings));
    this.scrollTotalItems = kept.length;
    this.scrollNoteTotal = noteToggleCount(container);
    this.scrollSourceTotal = scanSourceToggles(this.noteSource()).total;
    this.scrollElByOrdinal = /* @__PURE__ */ new Map();
    this.scrollElByIdentity = /* @__PURE__ */ new Map();
    this.scrollBoxes = kept.map((st) => {
      this.scrollElByOrdinal.set(st.ordinal, st.el);
      this.scrollElByIdentity.set(st.identity, st.el);
      return { page: st.ordinal, top: st.top, height: st.height, identity: st.identity };
    }).sort((a, b) => a.top - b.top);
    this.scrollTargetsKey = "";
    if (grew && this.scrollRunning) {
      this.scrollLastEvent = `plan healed \u2192 ${kept.length}/${this.scrollSourceTotal || kept.length} toggles`;
    }
    this.perf.filter.add(nowMs() - t0);
  }
  /** v1.4.7 — drop the cache so the next frame re-anchors for the new viewport. */
  reanchorAfterResize() {
    this.scrollTargetsKey = "";
    this.scrollBoxesAt = 0;
  }
  /** Cached dwell targets — rebuilt only when the inputs change. */
  currentTargets(container, cfg) {
    var _a, _b, _c;
    const anchor = this.settings.scrollStopAnchor;
    const key = `${targetsKey(container, cfg, anchor, this.scrollBoxes)}|${(_a = this.settings.scrollAdvanceBy) != null ? _a : "toggles"}|${(_b = this.settings.scrollScreenOverlap) != null ? _b : 0.1}|${clampViewportPct(this.settings.scrollViewportPct)}|${container.scrollHeight}`;
    if (key !== this.scrollTargetsKey) {
      this.scrollTargetsKey = key;
      const toggleTargets = anchoredTargets(this.scrollBoxes, cfg, container, anchor);
      const advanceBy = (_c = this.settings.scrollAdvanceBy) != null ? _c : "toggles";
      const derived = this.screenPlanFor(container);
      const screenVh = derived.screenPx;
      const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      const screenTargets = this.screenPlanTops(container, this.scrollBoxes.map((b) => b.top)).map((top, index) => ({
        page: -(index + 1),
        top,
        height: screenVh,
        index: 0,
        key: `screen:${index}`,
        identity: `screen:${index}`
      }));
      const targets = advanceBy === "screens" && !["odd", "even"].includes(this.settings.scrollMode) ? screenTargets : advanceBy === "both" ? [...toggleTargets, ...gapScreenStops(toggleTargets, derived.stepPx, maxScroll, screenMergeTolerance(screenVh), screenVh)].sort((a, b) => a.top - b.top) : toggleTargets;
      this.scrollTargets = targets;
      this.scrollPlan = targets.map((t) => ({
        index: t.page > 0 ? t.page - 1 : -1,
        top: t.top,
        color: t.page > 0 ? "other" : "other",
        ordinal: t.page > 0 ? t.page : 0
      }));
    }
    return this.scrollTargets;
  }
  resetDwell() {
    this.scrollDwellKey = null;
    this.scrollVisited.clear();
    this.scrollVisitedToggles.clear();
    this.scrollActiveIdentity = null;
    this.scrollSkipCount = 0;
    this.scrollLastSkips = [];
  }
  endScrollFrame(ts) {
    if (this.scrollDebugOverlay)
      this.paintScrollDebug({}, ts);
    this.scheduleScrollFrame();
  }
  /** v1.6.1 — the think settings this note is actually running with. */
  thinkSettingsForNote() {
    return effectiveThinkSettings(this.settings, noteThinkScope(this.noteSource()));
  }
  /**
   * v1.6.1 — close every open toggle that the active filter excludes.
   *
   * A hand-opened answer (or one left open by an earlier plan) is
   * indistinguishable from a filter leak on screen, so a filtered run clears
   * them before and during the run.
   */
  closeFilteredStrays(container, keep) {
    const filter = this.settings.scrollFilter;
    if (!container || filter.length === 0 || !this.runAnswers().close)
      return 0;
    const scan = this.collectStops(container).filter((s) => !!s.el).map((s) => ({ el: s.el, color: s.color, open: this.isToggleOpen(s.el) }));
    const strays = strayOpenToggles(scan, filter, keep != null ? keep : this.scrollOpenEl);
    for (const el2 of strays) {
      clearThinkMarks(el2);
      this.setToggleOpen(el2, false);
    }
    return strays.length;
  }
  /**
   * v1.7.1 — a screen stop is a pacing mark, not a toggle: it never opens,
   * closes or re-counts anything. It simply earns its own dwell.
   */
  parkOnScreen(stop, dwellMs) {
    this.scrollLastEvent = screenStopLabel(stop, dwellMs);
    this.scrollThinkMs = 0;
    return true;
  }
  /**
   * v1.7.1 — "Close them when leaving" waits until the open toggle really is
   * left behind: its continuation chunks and any screen stop inside its answer
   * must be read first. A tall answer used to fold after its first screenful.
   */
  closeOpenToggleIfLeaving(container) {
    const el2 = this.scrollOpenEl;
    if (!el2 || !this.runAnswers().close)
      return;
    const cfg = this.dwellCfg();
    let stillReading = this.scrollRouteStop > 0;
    if (!isRouteMode(cfg)) {
      this.measureScrollBoxes(container);
      const active = this.scrollActiveIdentity;
      const box = this.scrollBoxes.find((b) => active ? b.identity === active : b.page === this.scrollOpenOrdinal);
      stillReading = keepOpenAtDwellEnd(this.currentTargets(container, cfg), this.scrollVisited, box, this.scrollPos, this.scrollDir);
    }
    if (stillReading)
      return;
    this.setToggleOpen(el2, false);
    this.scrollOpenEl = null;
  }
  /**
   * Open the toggle for `ordinal`. Returns false when nothing could be opened —
   * the caller must then keep gliding instead of holding an empty stop.
   * v1.7.1 — `continuation` = a later screenful of the toggle that is already
   * open: nothing is re-opened and the think countdown does not run again.
   */
  parkOnToggle(ordinal, now, identity, continuation = false) {
    const res = resolveParkTarget({
      identity,
      ordinal,
      byIdentity: this.scrollElByIdentity,
      byOrdinal: this.scrollElByOrdinal,
      filter: this.settings.scrollFilter,
      colorOf: (el3) => kindOf(toggleTypeOf(el3))
    });
    const el2 = res.el;
    if (!el2 || isRefusedPark(res.reason)) {
      this.scrollLastEvent = parkSkipLabel(res, ordinal);
      this.scrollBoxesAt = 0;
      if (this.scrollOpenEl && this.runAnswers().close) {
        this.thinkGate.clear();
        this.thinkTimeline.mark("close", this.scrollOpenOrdinal, now);
        this.setToggleOpen(this.scrollOpenEl, false);
        this.scrollOpenEl = null;
      }
      this.scrollThinkMs = 0;
      this.scrollActiveIdentity = nextActiveIdentity(identity, false);
      return false;
    }
    if (continuation && this.scrollOpenEl === el2 && this.isToggleOpen(el2)) {
      this.scrollLastEvent = `continue toggle ${ordinal} (next screenful)`;
      this.scrollThinkMs = 0;
      return true;
    }
    if (this.scrollOpenEl && this.scrollOpenEl !== el2 && this.runAnswers().close) {
      this.thinkGate.clear();
      this.thinkTimeline.mark("close", this.scrollOpenOrdinal, now);
      this.setToggleOpen(this.scrollOpenEl, false);
    }
    if (openAtArrival(this.runAnswers().open, this.runAnswers().think ? thinkMsFor(titleTextOf(el2), this.thinkSettingsForNote()) : 0)) {
      this.setToggleOpen(el2, true);
      this.thinkTimeline.mark("open", ordinal, now);
    }
    this.scrollOpenEl = el2;
    this.scrollOpenOrdinal = ordinal;
    this.closeFilteredStrays(this.scrollContainer, el2);
    this.scrollThinkMs = this.runAnswers().think ? this.thinkGate.begin(el2, this.thinkSettingsForNote(), now) : 0;
    if (this.scrollThinkMs > 0) {
      this.thinkTimeline.mark("countdown", ordinal, now, `${Math.round(this.scrollThinkMs / 1e3)}s`);
    }
    this.scrollBoxesAt = 0;
    if (identity)
      this.scrollVisitedToggles.add(identity);
    this.scrollActiveIdentity = nextActiveIdentity(identity, true);
    this.noteScrollVisit(ordinal, now);
    return true;
  }
  /** Reader parity: a visit opens here and is graded when the pause ends. */
  noteScrollVisit(ordinal, now = Date.now()) {
    if (!Number.isFinite(ordinal) || ordinal <= 0)
      return;
    if (this.settings.scrollMode !== "shuffle")
      return;
    const open = this.scrollVisit;
    if (open && open.ordinal !== ordinal) {
      this.scrollVisit = null;
      void this.gradeLeavingStop(open.ordinal, Date.now() - open.at);
    }
    if (!this.scrollVisit)
      this.scrollVisit = { ordinal, at: Date.now() };
  }
  closeScrollVisit() {
    const open = this.scrollVisit;
    if (!open || this.settings.scrollMode !== "shuffle")
      return;
    this.scrollVisit = null;
    void this.gradeLeavingStop(open.ordinal, Date.now() - open.at);
  }
  /** Element that carries the sub-pixel remainder while running. */
  pickSmoothEl(container) {
    var _a;
    try {
      if ((_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)").matches)
        return null;
      const candidate = Array.from(container.children).find((c) => {
        if (!(c instanceof HTMLElement))
          return false;
        const pos = getComputedStyle(c).position;
        return pos !== "sticky" && pos !== "fixed";
      });
      if (!candidate)
        return null;
      const t = getComputedStyle(candidate).transform;
      if (t && t !== "none")
        return null;
      return candidate;
    } catch (e) {
      return null;
    }
  }
  restoreScrollSmoothing() {
    var _a;
    if (this.scrollSmoothEl) {
      this.scrollSmoothEl.style.transform = (_a = this.scrollPrevTransform) != null ? _a : "";
      this.scrollSmoothEl.style.willChange = "";
    }
    this.scrollSmoothEl = null;
    this.scrollPrevTransform = null;
    if (this.scrollContainer && this.scrollPrevBehavior !== null) {
      this.scrollContainer.style.scrollBehavior = this.scrollPrevBehavior;
    }
    this.scrollPrevBehavior = null;
  }
  scheduleScrollFrame() {
    if (this.scrollHoldPaused)
      return;
    if (this.scrollRaf !== null)
      window.cancelAnimationFrame(this.scrollRaf);
    this.scrollRaf = window.requestAnimationFrame((ts) => this.autoScrollFrame(ts));
  }
  /**
   * v1.1.2 — ported from the reader's `useAutoScroll` same-origin loop:
   * float position, per-leg route direction, `crossedTarget` dwell guard and
   * the sub-pixel `translate3d` remainder.
   */
  /** v1.4.10 — no progress for SCROLL_STUCK_MS stops the run. True = stopped. */
  noteScrollProgress(moved, ts, why) {
    if (moved) {
      this.scrollStuckSince = 0;
      return false;
    }
    if (!this.scrollStuckSince)
      this.scrollStuckSince = ts;
    if (!isScrollStuck(this.scrollStuckSince, ts))
      return false;
    this.scrollLastEvent = `stopped: ${why}`;
    new import_obsidian26.Notice(MSG_NO_SCROLLER, 8e3);
    this.stopAutoScroll(false);
    return true;
  }
  autoScrollFrame(ts) {
    var _a, _b;
    this.scrollRaf = null;
    if (!this.scrollRunning || this.scrollHoldPaused)
      return;
    const container = this.scrollContainer;
    if (!container || !container.isConnected) {
      this.stopAutoScroll(false);
      return;
    }
    if (!this.scrollLastFrame)
      this.scrollLastFrame = ts;
    const dt = frameFactor(ts - this.scrollLastFrame);
    this.scrollFrameAvg = nextFrameAvg(this.scrollFrameAvg, ts - this.scrollLastFrame);
    this.scrollLastFrame = ts;
    const smooth = effectiveSmoothness(normaliseSmoothness(this.settings.scrollSmoothness), this.scrollFrameAvg);
    const perFrame = clampSpeed(this.settings.scrollSpeed) / 60 * rampFactor(ts - this.scrollReleasedAt, smooth);
    const revealAt = this.thinkGate.revealAt;
    if (this.thinkGate.tick(ts)) {
      this.scrollDwellUntil = ts + Math.max(16, this.scrollDwellUntil - revealAt);
      this.scrollBoxesAt = 0;
      this.thinkTimeline.mark("reveal", this.scrollOpenOrdinal, ts);
    }
    if (this.scrollDwellUntil && ts < this.scrollDwellUntil) {
      this.scrollPos = container.scrollTop;
      if (this.thinkGate.tick(ts)) {
        if (this.scrollOpenEl && this.runAnswers().open)
          this.setToggleOpen(this.scrollOpenEl, true);
        this.scrollBoxesAt = 0;
        this.thinkTimeline.mark("reveal", this.scrollOpenOrdinal, ts);
      } else if (this.thinkGate.thinking) {
        this.thinkTimeline.mark("tick", this.scrollOpenOrdinal, ts);
      }
      if (this.scrollDebugOverlay)
        this.paintScrollDebug({}, ts);
      this.scheduleScrollFrame();
      return;
    }
    if (this.scrollDwellUntil && ts >= this.scrollDwellUntil) {
      if (finishRouteDwell(this, ts))
        return;
      this.scrollDwellUntil = 0;
      this.scrollReleasedAt = ts;
      this.closeScrollVisit();
      this.thinkGate.clear();
      this.closeOpenToggleIfLeaving(container);
      this.renderScrollBar();
    }
    const max = container.scrollHeight - container.clientHeight;
    markProgrammaticScroll();
    if (max > 2) {
      if (Math.abs(container.scrollTop - this.scrollPos) > 2)
        this.scrollPos = container.scrollTop;
      const cfg = this.dwellCfg();
      const routeMode = isRouteMode(cfg);
      const remeasureMs = this.renderedFully() ? 500 : 200;
      if (ts - this.scrollBoxesAt > remeasureMs || this.scrollBoxes.length === 0) {
        this.scrollBoxesAt = ts;
        this.measureScrollBoxes(container);
      }
      let routeTarget = null;
      let routeStops = [];
      if (routeMode) {
        const targetQ = sourceQuestions(this.noteSource()).find((q) => q.ordinal === cfg.route[this.scrollRouteIdx % cfg.route.length]);
        if (((_a = this.settings.scrollStartSequence) == null ? void 0 : _a.length) && targetQ && matchesFilter(kindOf(targetQ.kind), this.settings.scrollFilter) && !this.scrollBoxes.some((b) => b.page === targetQ.ordinal) && seekExactQuestion(container, this.collectStops(container), targetQ.question)) {
          this.scrollPos = container.scrollTop;
          this.endScrollFrame(ts);
          return;
        }
        const next = nextRouteIndex(cfg.route, this.scrollRouteIdx, this.scrollBoxes.map((b) => b.page), cfg.loopRoute);
        if (next === null) {
          this.stopAutoScroll(false);
          return;
        }
        this.scrollRouteIdx = next;
        const wanted = cfg.route[this.scrollRouteIdx % cfg.route.length];
        const hit = this.scrollBoxes.find((b) => b.page === wanted);
        if (hit) {
          routeStops = routeStopTops(container, hit, cfg.a4, this.settings.scrollStopAnchor);
          routeTarget = routeStops[Math.min(this.scrollRouteStop, routeStops.length - 1)];
          this.scrollDir = legDirection(routeTarget, this.scrollPos, this.scrollDir);
        }
      } else {
        this.scrollDir = this.settings.scrollReverse ? -1 : 1;
      }
      const prevPos = this.scrollPos;
      this.scrollPos = advancePosition(this.scrollPos, perFrame, dt, this.scrollDir, max);
      this.scrollMovedPx += Math.abs(this.scrollPos - prevPos);
      const whole = scrollWriteValue(this.scrollPos, smooth);
      container.scrollTop = whole;
      if (this.noteScrollProgress(Math.abs(container.scrollTop - whole) <= 2, ts, "scrollTop writes ignored"))
        return;
      if (routeMode) {
        if (routeTarget != null && waypointReached(prevPos, this.scrollPos, routeTarget)) {
          this.scrollPos = routeTarget;
          container.scrollTop = Math.floor(routeTarget);
          const continuation = this.scrollRouteStop > 0;
          const holdMs = continuation ? clampScreenDwellMs(this.settings.scrollScreenDwellMs) : cfg.seconds * 1e3;
          const ordinal = cfg.route[this.scrollRouteIdx % cfg.route.length];
          this.scrollLastEvent = `waypointReached toggle ${ordinal} @ ${Math.round(routeTarget)}`;
          const parked = this.parkOnToggle(ordinal, ts, (_b = this.scrollBoxes.find((box) => box.page === ordinal)) == null ? void 0 : _b.identity, continuation);
          this.scrollDwellUntil = dwellPlan(ts, holdMs + this.readMs(holdMs, parked), this.scrollThinkMs, parked).dwellUntil;
          if (this.scrollRouteStop < routeStops.length - 1) {
            this.scrollRouteStop += 1;
            this.endScrollFrame(ts);
            return;
          }
          this.scrollRouteStop = 0;
          const last = this.scrollRouteIdx >= cfg.route.length - 1;
          if (last && !cfg.loopRoute) {
            this.scrollRouteIdx = cfg.route.length;
            this.endScrollFrame(ts);
            return;
          }
          this.scrollRouteIdx = last ? 0 : this.scrollRouteIdx + 1;
          this.renderScrollBar();
          this.endScrollFrame(ts);
          return;
        }
      } else {
        if (this.scrollDwellDir !== this.scrollDir) {
          this.scrollDwellDir = this.scrollDir;
          this.resetDwell();
        }
        const targets = this.currentTargets(container, cfg);
        const pick = pickStops(
          targets,
          prevPos,
          this.scrollPos,
          this.scrollDir,
          this.scrollVisited,
          this.scrollVisitedToggles,
          this.scrollActiveIdentity
        );
        if (pick.missed.length) {
          this.perf.noteSkipped(pick.missed.length);
          this.scrollSkipCount += pick.missed.length;
          this.scrollLastSkips = [...this.scrollLastSkips, ...pick.missed.map((m) => m.key)].slice(-3);
        }
        const crossed = pick.stop;
        if (shouldPark(this.scrollDwellKey, crossed)) {
          const stop = crossed;
          this.scrollDwellKey = stop.key;
          this.scrollVisited.add(stop.key);
          this.scrollPos = stop.top;
          container.scrollTop = Math.floor(stop.top);
          this.scrollAt = targets.findIndex((t) => t.key === stop.key);
          this.scrollLastEvent = `crossedTarget ${stop.key} @ ${Math.round(stop.top)}`;
          const holdMs = stopHoldMs(stop, cfg.seconds, clampScreenDwellMs(this.settings.scrollScreenDwellMs), targets.some((t) => t.page === stop.page && t.index > 0));
          const parked = isScreenStop(stop.page) ? this.parkOnScreen(stop, holdMs) : this.parkOnToggle(stop.page, ts, stop.identity, isContinuationStop(stop));
          this.scrollDwellUntil = dwellPlan(ts, holdMs + this.readMs(holdMs, parked), this.scrollThinkMs, parked).dwellUntil;
          this.renderScrollBar();
          this.endScrollFrame(ts);
          return;
        }
      }
      if (!this.scrollSmoothEl) {
        const cand = this.pickSmoothEl(container);
        if (cand) {
          this.scrollSmoothEl = cand;
          this.scrollPrevTransform = cand.style.transform;
          cand.style.willChange = "transform";
        }
      }
      if (this.scrollSmoothEl) {
        const frac = this.scrollPos - whole;
        this.scrollSmoothEl.style.transform = `translate3d(0, ${-frac}px, 0)`;
      }
      const atEdge = finishedAtEdge(this.scrollPos, max, this.scrollDir, this.scrollMovedPx);
      if (atEdge && !routeMode) {
        if (this.settings.scrollLoop) {
          this.scrollPos = this.scrollDir < 0 ? max : 0;
          container.scrollTop = Math.floor(this.scrollPos);
          this.thinkGate.clear();
          if (this.scrollOpenEl && this.runAnswers().close) {
            this.setToggleOpen(this.scrollOpenEl, false);
            this.scrollOpenEl = null;
          }
          this.scrollDwellUntil = 0;
          this.scrollThinkMs = 0;
          this.resetDwell();
          this.scrollBoxesAt = 0;
          this.scrollMovedPx = 0;
        } else {
          this.say("Autoscroll finished \u2014 every selected toggle revised.");
          this.stopAutoScroll(false);
          return;
        }
      }
    } else if (ts - this.scrollRelocateAt > 400) {
      this.scrollRelocateAt = ts;
      const better = this.findScrollContainer();
      if (better && better !== container && better.scrollHeight - better.clientHeight > 2) {
        this.restoreScrollSmoothing();
        this.scrollContainer = better;
        this.scrollPrevBehavior = better.style.scrollBehavior;
        better.style.scrollBehavior = "auto";
        this.scrollPos = better.scrollTop;
        this.scrollBoxes = [];
        this.scrollBoxesAt = 0;
        this.scrollSmoothEl = null;
        this.scrollStuckSince = 0;
      } else if (this.noteScrollProgress(false, ts, "no scrollable container"))
        return;
    }
    if (this.scrollDebugOverlay)
      this.paintScrollDebug({}, ts);
    this.scheduleScrollFrame();
  }
  /** Visible title text of a toggle, used for the per-question "⏱30" marker. */
  quizTitleOf(el2) {
    return toggleTitleOf(el2);
  }
  /** v1.3.0 — colours the quiz asks about. */
  quizFilterColors() {
    return effectiveQuizFilter(this.settings);
  }
  async setQuizFilter(filter) {
    applyQuizFilter(this.settings, filter);
    await this.saveSettings();
    if (this.scrollContainer && this.scrollPlan.length)
      this.refreshScrollPlan();
    this.renderScrollBar();
    if (!this.settings.scrollQuiet)
      new import_obsidian26.Notice(`Quiz filter: ${filterLabel(this.settings.quizFilter)}`);
  }
  /** Primary command: start, pause or resume the quiz. */
  toggleQuiz() {
    if (this.quizState && this.quizState.phase !== "done") {
      this.toggleQuizPause();
      return;
    }
    this.startQuizRun();
  }
  startQuizRun() {
    var _a;
    if (this.beginFullRender()) {
      window.setTimeout(() => {
        if (!this.quizState)
          this.startQuizRun();
      }, 220);
      return;
    }
    const container = this.findViewContainer();
    if (!container) {
      new import_obsidian26.Notice("Open a note first \u2014 quiz mode needs a note view.");
      this.endFullRender();
      return;
    }
    const filter = this.quizFilterColors();
    document.body.classList.add("ntt-review-measuring");
    const stops = planStops(
      this.collectStops(container, filter),
      filter,
      this.settings.scrollReverse
    );
    document.body.classList.remove("ntt-review-measuring");
    if (stops.length === 0) {
      const inSource = this.sourceMatchCount(filter);
      const stillRendering = inSource > 0 && !this.renderedFully();
      const nothingRendered = this.collectStops(container).length === 0;
      if ((stillRendering || nothingRendered) && this.sourceHasToggles() && !this.quizRetryPending && this.quizRenderRetries < 4) {
        this.quizRetryPending = true;
        this.quizRenderRetries += 1;
        window.setTimeout(() => {
          this.quizRetryPending = false;
          if (!this.quizState)
            this.startQuizRun();
        }, 350);
        return;
      }
      this.quizRenderRetries = 0;
      new import_obsidian26.Notice(
        inSource > 0 ? `Quiz could not read this filter yet (${filterLabel(filter)}) \u2014 note me is filter ke ${inSource} toggle hain, note ko poora scroll karke dobara try karo.` : `No toggles match the filter (${filterLabel(filter)}).`,
        6e3
      );
      return;
    }
    this.quizRenderRetries = 0;
    this.quizContainer = container;
    this.quizStops = stops;
    this.quizTitles = stops.map((s) => s.el ? this.quizTitleOf(s.el) : "");
    this.quizSnapshot = snapshotToggles(stops.map((s) => s.el));
    document.body.classList.add(QUIZ_ACTIVE_CLASS);
    for (const s of stops) {
      if (!s.el)
        continue;
      if (this.settings.quizKeepAnswersOpen)
        this.forceQuizOpen(s.el);
      else
        setQuizVisible(s.el, false);
    }
    this.clearAnswerWant();
    this.quizState = startQuiz(this.quizTitles, this.settings);
    if (!this.quizBoard)
      this.quizBoard = new QuizBoard(document);
    if (!this.settings.quizMinimalUi && !this.quizBar) {
      this.quizBar = new QuizBar({
        onTogglePause: () => this.toggleQuizPause(),
        onRevealNow: () => this.quizRevealNow(),
        onNext: () => this.quizNext(),
        onStop: () => this.stopQuiz(true)
      });
    }
    this.scrollQuizTo(0);
    this.perf.reset();
    const first = (_a = this.quizTitles[0]) != null ? _a : "";
    this.perf.timer.start(1, first, "question", questionMs(first, this.settings), Date.now());
    if (!this.settings.scrollQuiet)
      new import_obsidian26.Notice(quizStartLabel(stops.length, this.settings));
    this.renderQuizHud();
    this.startQuizLoop();
  }
  stopQuiz(notify) {
    var _a, _b;
    this.clearAnswerWant();
    if (this.quizInterval !== null) {
      window.clearInterval(this.quizInterval);
      this.quizInterval = null;
    }
    const summary = this.quizState ? quizSummary(this.quizState) : "";
    clearQuizVisibility(
      this.quizStops.map((s) => s.el),
      this.quizSnapshot
    );
    document.body.classList.remove(QUIZ_ACTIVE_CLASS);
    if (!this.scrollRunning)
      this.endFullRender();
    this.quizState = null;
    this.quizSnapshot = [];
    this.quizStops = [];
    this.quizTitles = [];
    this.quizContainer = null;
    (_a = this.quizBoard) == null ? void 0 : _a.destroy();
    this.quizBoard = null;
    (_b = this.quizBar) == null ? void 0 : _b.destroy();
    this.quizBar = null;
    if (notify)
      new import_obsidian26.Notice(summary || "Quiz stopped.");
  }
  toggleQuizPause() {
    if (!this.quizState) {
      this.startQuizRun();
      return;
    }
    this.quizState = this.quizState.running ? pauseQuiz(this.quizState) : resumeQuiz(this.quizState);
    if (this.quizState.running)
      this.perf.timer.addPause(Date.now() - this.quizLastFrame);
    this.perf.freezes.ignoreNext();
    this.quizLastFrame = Date.now();
    this.renderQuizHud();
    if (!this.settings.scrollQuiet) {
      new import_obsidian26.Notice(this.quizState.running ? "Quiz resumed." : "Quiz paused.");
    }
  }
  quizRevealNow() {
    if (!this.quizState)
      return;
    const { state, event } = revealNow(this.quizState, this.settings);
    this.quizState = state;
    this.applyQuizEvent(event);
  }
  quizNext() {
    if (!this.quizState)
      return;
    const { state, event } = skipQuestion(this.quizState, this.quizTitles, this.settings);
    this.quizState = state;
    this.applyQuizEvent(event);
  }
  /**
   * v1.3.2 — re-map the captured questions onto the elements that are in the
   * document right now. Obsidian re-renders reading-view sections while the
   * quiz scrolls; without this a re-rendered question is revealed on a
   * detached node and looks skipped (the Q21 → Q23 report).
   */
  ensureQuizEls() {
    const container = this.quizContainer;
    if (!container || !this.quizStops.length)
      return;
    if (!needsHeal(this.quizStops.map((s) => s.el)))
      return;
    const healStart = nowMs();
    const fresh = this.collectStops(container, this.quizFilterColors()).map((s) => s.el).filter((el2) => !!el2);
    const healed = healQuizEls(
      this.quizStops.map((s) => s.el),
      this.quizTitles,
      fresh,
      (el2) => this.quizTitleOf(el2)
    );
    this.quizStops = this.quizStops.map((s, i) => ({ ...s, el: healed[i] }));
    this.perf.quizHeal.add(nowMs() - healStart);
  }
  /** React to an engine event: open the answer, move on, or finish. */
  applyQuizEvent(event) {
    var _a;
    if (!this.quizState)
      return;
    if (event)
      this.markQuizPhase(event);
    if (event === "reveal") {
      this.ensureQuizEls();
      this.applyQuizVisibility(this.quizState.at, true);
      this.forceQuizOpen((_a = this.quizStops[this.quizState.at]) == null ? void 0 : _a.el);
      if (this.settings.quizBeepOnTimeUp && !this.settings.scrollQuiet) {
        new import_obsidian26.Notice("\u23F0 Time up \u2014 answer revealed.");
      }
    } else if (event === "next") {
      this.ensureQuizEls();
      this.scrollQuizTo(this.quizState.at);
    } else if (event === "done") {
      const summary = quizSummary(this.quizState);
      this.stopQuiz(false);
      new import_obsidian26.Notice(`${summary}
${perfVerdict(this.perf.report())}`, 9e3);
      return;
    }
    this.renderQuizHud();
  }
  /**
   * v1.4.10 — reveal an answer for real: plugin classes first, a genuine open
   * only when that did not land (natively collapsed / re-rendered callout).
   */
  forceQuizOpen(el2) {
    if (!el2 || !el2.isConnected)
      return;
    setQuizVisible(el2, true);
    if (!revealLanded(el2))
      this.setToggleOpen(el2, true);
  }
  /** Only the current question may show its answer, and only after the reveal. */
  applyQuizVisibility(index, revealed) {
    if (this.settings.quizKeepAnswersOpen) {
      for (const s of this.quizStops)
        this.forceQuizOpen(s.el);
      return;
    }
    applyQuizVisibilityClasses(
      this.quizStops.map((s) => s.el),
      index,
      revealed,
      this.settings.quizCloseAfterReveal
    );
  }
  /** Close every other toggle and bring question `index` into view. */
  scrollQuizTo(index) {
    const container = this.quizContainer;
    const stop = this.quizStops[index];
    if (!container || !stop)
      return;
    this.applyQuizVisibility(index, false);
    const el2 = stop.el;
    const scroll = () => {
      var _a, _b;
      this.ensureQuizEls();
      const live = (_b = (_a = this.quizStops[index]) == null ? void 0 : _a.el) != null ? _b : el2;
      const top = live && live.isConnected ? live.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop : stop.top;
      const h = live && live.isConnected ? live.getBoundingClientRect().height : 0;
      container.scrollTo({
        top: anchorScrollTop(container, top, h, this.settings.scrollStopAnchor),
        behavior: "smooth"
      });
      this.renderQuizHud();
    };
    if (typeof window.requestAnimationFrame === "function")
      window.requestAnimationFrame(scroll);
    else
      scroll();
  }
  startQuizLoop() {
    if (this.quizInterval !== null)
      window.clearInterval(this.quizInterval);
    this.quizLastFrame = Date.now();
    this.quizInterval = window.setInterval(() => this.quizFrame(), 250);
    this.registerInterval(this.quizInterval);
  }
  quizFrame() {
    if (!this.quizState)
      return;
    const container = this.quizContainer;
    if (!container || !container.isConnected) {
      this.stopQuiz(false);
      return;
    }
    const now = Date.now();
    const dt = Math.min(2e3, now - this.quizLastFrame);
    if (this.quizState.running)
      this.perf.freezes.tick(now - this.quizLastFrame, this.quizState.phase, now);
    this.quizLastFrame = now;
    const { state, event } = quizTick(this.quizState, dt, this.quizTitles, this.settings);
    this.quizState = state;
    if (event)
      this.applyQuizEvent(event);
    else
      this.renderQuizHud();
  }
  /** v1.4.7 — close the phase that just ended, open the next one for the report. */
  markQuizPhase(event) {
    var _a;
    const st = this.quizState;
    if (!st)
      return;
    this.perf.timer.finish(Date.now());
    if (event === "done")
      return;
    const title = (_a = this.quizTitles[st.at]) != null ? _a : "";
    const reveal = event === "reveal";
    const ms3 = reveal ? clampRevealSeconds(this.settings.quizRevealSeconds) * 1e3 : questionMs(title, this.settings);
    this.perf.timer.start(st.at + 1, title, reveal ? "reveal" : "question", ms3, Date.now());
  }
  /** Paint the inline ring (and the optional dock) from the engine state. */
  renderQuizHud() {
    const st = this.quizState;
    if (!st)
      return;
    const paintAt = nowMs();
    this.perf.quizRender.mark(paintAt);
    this.ensureQuizEls();
    paintQuizHud({
      board: this.quizBoard,
      bar: this.quizBar,
      els: this.quizStops.map((s) => s.el),
      totals: this.quizTitles.map((t) => questionMs(t, this.settings)),
      at: st.at,
      remaining: st.remaining,
      ratio: quizPhaseRatio(st, this.quizTitles, this.settings),
      phase: st.phase,
      running: st.running,
      total: st.total,
      progress: quizProgressLabel(st)
    });
    this.perf.badgeRender.add(nowMs() - paintAt);
  }
  /**
   * Remove schedule entries whose note no longer exists.
   * Returns how many were removed; `silent` skips the notice (startup).
   */
  async pruneSchedule(silent = false) {
    var _a, _b, _c;
    const existing = this.app.vault.getMarkdownFiles().map((f) => f.path);
    const { store, removed } = pruneCards((_a = this.settings.srs) != null ? _a : {}, existing);
    const mem = pruneCards((_b = this.settings.scrollMemory) != null ? _b : {}, existing);
    const per = pruneCards((_c = this.settings.scrollPerNote) != null ? _c : {}, existing);
    const total = removed.length + mem.removed.length + per.removed.length;
    if (total) {
      this.settings.srs = store;
      this.settings.scrollMemory = mem.store;
      this.settings.scrollPerNote = per.store;
      await this.saveSettings();
      this.renderTimer();
    }
    if (!silent) {
      new import_obsidian26.Notice(
        total ? `Removed ${total} saved entr${total === 1 ? "y" : "ies"} for missing notes.` : "Recall schedule is already clean."
      );
    }
    return total;
  }
  async loadSettings() {
    const raw = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    const migration = migrateSettings(raw);
    this.settings = migration.settings;
    if (migration.changed)
      await this.saveSettings();
    const nums = (v) => Array.isArray(v) ? v.map((n) => Math.floor(Number(n))).filter((n) => n > 0) : [];
    this.settings.scrollPicks = nums(this.settings.scrollPicks);
    this.settings.scrollRoute = nums(this.settings.scrollRoute);
    this.settings.scrollUserRoute = nums(this.settings.scrollUserRoute);
    if (!this.settings.scrollUserRoute.length && this.settings.scrollMode === "route") {
      this.settings.scrollUserRoute = [...this.settings.scrollRoute];
    }
    this.settings.scrollLoopRoute = !!this.settings.scrollLoopRoute;
    this.settings.scrollShuffleFrom = Math.max(0, Math.floor(Number(this.settings.scrollShuffleFrom) || 0));
    this.settings.scrollShuffleTo = Math.max(0, Math.floor(Number(this.settings.scrollShuffleTo) || 0));
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
};
