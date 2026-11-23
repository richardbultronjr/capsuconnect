"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { sendEmail } = require("../services/email");

test("Password reset uses text-only email to avoid HTML click-tracking redirects", () => {
  const source = fs.readFileSync(path.join(__dirname, "../routes/auth.js"), "utf8");
  const block = source.slice(source.indexOf('subject: "CAPSU Connect password reset"'), source.indexOf('subject: "CAPSU Connect password reset"') + 400);
  assert.match(block, /text:\s*`CAPSU Connect password reset/);
  assert.doesNotMatch(block, /html:/);
  assert.match(source, /\/reset-password\.html\?token=/);
});

test("Brevo payload omits htmlContent when only text is supplied", async () => {
  const prev = { key: process.env.BREVO_API_KEY, sender: process.env.BREVO_FROM_EMAIL, fetch: global.fetch };
  process.env.BREVO_API_KEY = "test-key";
  process.env.BREVO_FROM_EMAIL = "notifications@example.org";
  let body;
  global.fetch = async (_url, opts) => {
    body = JSON.parse(opts.body);
    return { ok: true, text: async () => JSON.stringify({ messageId: "test-id" }) };
  };
  try {
    await sendEmail({ to: "user@example.org", subject: "Password reset", text: "https://capsuconnect.vercel.app/reset-password.html?token=test" });
    assert.equal(body.htmlContent, undefined);
    assert.match(body.textContent, /capsuconnect\.vercel\.app\/reset-password\.html/);
    await sendEmail({ to: "user@example.org", subject: "Announcement", text: "Hello", html: "<b>Hello</b>" });
    assert.equal(body.htmlContent, "<b>Hello</b>");
    assert.equal(body.textContent, "Hello");
  } finally {
    global.fetch = prev.fetch;
    if (prev.key === undefined) delete process.env.BREVO_API_KEY; else process.env.BREVO_API_KEY = prev.key;
    if (prev.sender === undefined) delete process.env.BREVO_FROM_EMAIL; else process.env.BREVO_FROM_EMAIL = prev.sender;
  }
});
