"use strict";
/* A deliberately small Markdown subset. Raw HTML is always escaped. */
(function(root) {
  const escape = value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  function inline(value) {
    let html = escape(value);
    html = html.replace(/\[([^\]\n]{1,120})\]\((https?:\/\/[^\s)<>"']{1,500})\)/g, (_, label, url) =>
      `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer nofollow">${label}</a>`);
    html = html.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
    html = html.replace(/`([^`\n]+)`/g, "<code>$1</code>");
    return html;
  }
  function render(value) {
    const lines = String(value ?? "").replace(/\r\n?/g, "\n").slice(0, 5000).split("\n");
    const result = [];
    let list = "";
    const close = () => { if (list) { result.push(`</${list}>`); list = ""; } };
    for (const line of lines) {
      const heading = /^(#{1,3})\s+(.+)$/.exec(line);
      const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
      const ordered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
      if (heading) { close(); const n = heading[1].length; result.push(`<h${n + 2}>${inline(heading[2])}</h${n + 2}>`); }
      else if (bullet || ordered) {
        const type = bullet ? "ul" : "ol";
        if (list !== type) { close(); result.push(`<${type}>`); list = type; }
        result.push(`<li>${inline((bullet || ordered)[1])}</li>`);
      } else if (!line.trim()) { close(); }
      else { close(); result.push(`<p>${inline(line)}</p>`); }
    }
    close();
    return result.join("\n");
  }
  function attach(id) {
    if (typeof document === "undefined") return;
    const textarea = document.getElementById(id);
    if (!textarea || textarea.dataset.formatReady) return;
    textarea.dataset.formatReady = "1";
    const toolbar = document.createElement("div"); toolbar.className = "capsu-format-toolbar";
    const preview = document.createElement("div"); preview.className = "capsu-format-preview"; preview.hidden = true;
    const actions = [
      ["Bold", "bold"], ["Italic", "italic"], ["Heading", "heading"],
      ["Bullets", "bullet"], ["Numbers", "number"], ["Link", "link"], ["Preview", "preview"]
    ];
    function apply(action) {
      if (action === "preview") { preview.hidden = !preview.hidden; if (!preview.hidden) preview.innerHTML = render(textarea.value); return; }
      const start = textarea.selectionStart, end = textarea.selectionEnd;
      const value = textarea.value, selected = value.slice(start, end);
      let inserted;
      if (action === "bold") inserted = `**${selected || "bold text"}**`;
      else if (action === "italic") inserted = `*${selected || "italic text"}*`;
      else if (action === "heading") inserted = `## ${selected || "Heading"}`;
      else if (action === "bullet") inserted = `- ${selected || "List item"}`;
      else if (action === "number") inserted = `1. ${selected || "List item"}`;
      else if (action === "link") inserted = `[${selected || "Link text"}](https://example.com)`;
      else return;
      textarea.setRangeText(inserted, start, end, "select"); textarea.dispatchEvent(new Event("input", { bubbles: true })); textarea.focus();
      if (!preview.hidden) preview.innerHTML = render(textarea.value);
    }
    for (const [label, action] of actions) {
      const button = document.createElement("button"); button.type = "button"; button.textContent = label;
      button.title = `Format announcement: ${label}`; button.addEventListener("click", () => apply(action)); toolbar.appendChild(button);
    }
    textarea.parentNode.insertBefore(toolbar, textarea);
    textarea.insertAdjacentElement("afterend", preview);
    textarea.addEventListener("input", () => { if (!preview.hidden) preview.innerHTML = render(textarea.value); });
  }
  const api = { render, attach, escape };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CAPSUAnnouncementFormat = api;
})(typeof window !== "undefined" ? window : globalThis);
