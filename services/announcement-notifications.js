"use strict";

const { sendEmail } = require("./email");

function clean(value) { return String(value ?? "").trim(); }
function normalizePhilippineMobile(value) {
  let digits = clean(value).replace(/[^\d+]/g, "");
  if (digits.startsWith("+63")) digits = digits.slice(1);
  else if (digits.startsWith("0")) digits = `63${digits.slice(1)}`;
  else if (digits.startsWith("9") && digits.length === 10) digits = `63${digits}`;
  return /^639\d{9}$/.test(digits) ? digits : null;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

async function sendAnnouncementNotifications(users, announcement, options = {}) {
  const appUrl = clean(process.env.APP_URL) || "https://capsuconnect.vercel.app";
  const title = clean(announcement.title);
  const content = clean(announcement.content);
  const html = `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#24201b"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(content).replace(/\n/g, "<br>")}</p><p><a href="${escapeHtml(appUrl)}/student-login.html">Open CAPSU Connect</a></p></div>`;
  const smsSender = clean(process.env.BREVO_SMS_SENDER);
  const apiKey = clean(process.env.BREVO_API_KEY);
  const results = { emailSent: 0, smsSent: 0, failed: 0 };

  for (const user of users) {
    const email = clean(user.email);
    if (options.email !== false && email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      try {
        await sendEmail({ to: email, subject: `CAPSU Connect: ${title}`, html, text: `${title}\n\n${content}\n\nOpen: ${appUrl}/student-login.html` });
        results.emailSent++;
      } catch (error) {
        results.failed++;
        console.warn(`Announcement email failed for user ${user.id}:`, error.message);
      }
    }

    const mobile = normalizePhilippineMobile(user.phone_number || user.phone || user.mobile_number || user.mobile || user.contact_number);
    if (mobile && apiKey && smsSender) {
      try {
        const response = await fetch("https://api.brevo.com/v3/transactionalSMS/sms", {
          method: "POST",
          headers: { accept: "application/json", "content-type": "application/json", "api-key": apiKey },
          body: JSON.stringify({ sender: smsSender, recipient: mobile, content: `CAPSU Connect: ${title}. ${content.slice(0, 240)} Open: ${appUrl}/student-login.html`, type: "transactional" })
        });
        if (!response.ok) throw new Error(`Brevo SMS returned HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
        results.smsSent++;
      } catch (error) {
        results.failed++;
        console.warn(`Announcement SMS failed for user ${user.id}:`, error.message);
      }
    }
  }
  return results;
}

module.exports = { sendAnnouncementNotifications, normalizePhilippineMobile };
