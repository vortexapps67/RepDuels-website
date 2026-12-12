/**
 * Firebase Client Config Endpoint
 * Returns public Firebase config for client-side SDK initialization.
 * Only exposes non-sensitive config values.
 */

function getEnv() {
  const apiKey = String(process.env.FIREBASE_API_KEY || "").trim();
  const authDomain = String(process.env.FIREBASE_AUTH_DOMAIN || "").trim();
  const projectId = String(process.env.FIREBASE_PROJECT_ID || "").trim();
  const storageBucket = String(process.env.FIREBASE_STORAGE_BUCKET || "").trim();
  const messagingSenderId = String(process.env.FIREBASE_MESSAGING_SENDER_ID || "").trim();
  const appId = String(process.env.FIREBASE_APP_ID || "").trim();
  const measurementId = String(process.env.FIREBASE_MEASUREMENT_ID || "").trim();

  return { apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId, measurementId };
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.end(JSON.stringify(payload));
}

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  const env = getEnv();
  if (!env.apiKey || !env.projectId) {
    return sendJson(res, 503, { ok: false, error: "Firebase config not configured on server" });
  }

  return sendJson(res, 200, {
    ok: true,
    apiKey: env.apiKey,
    authDomain: env.authDomain,
    projectId: env.projectId,
    storageBucket: env.storageBucket,
    messagingSenderId: env.messagingSenderId,
    appId: env.appId,
    measurementId: env.measurementId,
  });
};