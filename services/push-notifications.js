"use strict";

let webPush;
try { webPush = require("web-push"); } catch (_) { webPush = null; }

function configured() {
  return Boolean(webPush && process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);
}
function configure() {
  if (!configured()) return false;
  webPush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  return true;
}
async function sendPushToUser(db, userId, payload) {
  if (!configure()) return { sent:  0, skipped: true };
  const collection = db.collection("push_subscriptions");
  const subscriptions = await collection.find({ user_id: Number(userId) }).toArray();
  let sent = 0;
  for (const item of subscriptions) {
    try {
      await webPush.sendNotification(item.subscription, JSON.stringify(payload), { TTL: 60 * 60 });
      sent++;
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) await collection.deleteOne({ _id: item._id });
      else console.warn("Web push delivery failed:", error.message);
    }
  }
  return { sent, skipped: false };
}
module.exports = { configured, sendPushToUser };
