const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();
const db = admin.firestore();
const brevoApiKey = defineSecret("BREVO_API_KEY");
const senderEmail = defineSecret("BREVO_SENDER_EMAIL");
const senderName = defineSecret("BREVO_SENDER_NAME");

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

exports.requestEmailOtp = onCall({ cors: true, secrets: [brevoApiKey, senderEmail, senderName] }, async (request) => {
  const email = normalizeEmail(request.data?.email);
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpsError("invalid-argument", "Enter a valid email address");
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const challenge = { otpHash: hash(otp), email, name: String(request.data?.name || email.split("@")[0]), role: request.data?.role === "manager" || request.data?.role === "admin" ? request.data.role : "employee", expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 };
  await db.collection("emailOtps").doc(hash(email)).set(challenge);
  const response = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "accept": "application/json", "api-key": brevoApiKey.value(), "content-type": "application/json" }, body: JSON.stringify({ sender: { email: senderEmail.value(), name: senderName.value() }, to: [{ email }], subject: "Your FieldFlow verification code", htmlContent: `<p>Your FieldFlow verification code is:</p><h2>${otp}</h2><p>This code expires in 10 minutes.</p>` }) });
  if (!response.ok) throw new HttpsError("internal", "Unable to send verification email");
  return { success: true };
});

exports.verifyEmailOtp = onCall({ cors: true }, async (request) => {
  const email = normalizeEmail(request.data?.email); const otp = String(request.data?.otp || "");
  const ref = db.collection("emailOtps").doc(hash(email)); const snapshot = await ref.get(); const challenge = snapshot.data();
  if (!challenge || challenge.expiresAt < Date.now() || challenge.attempts >= 5) throw new HttpsError("permission-denied", "OTP expired. Request a new code.");
  if (hash(otp) !== challenge.otpHash) { await ref.update({ attempts: admin.firestore.FieldValue.increment(1) }); throw new HttpsError("permission-denied", "Invalid verification code"); }
  let user; try { user = await admin.auth().getUserByEmail(email); } catch (error) { if (error.code !== "auth/user-not-found") throw error; user = await admin.auth().createUser({ email, emailVerified: true, displayName: challenge.name }); }
  await db.collection("users").doc(user.uid).set({ id: user.uid, name: challenge.name, email, role: challenge.role }, { merge: true });
  await ref.delete();
  return { token: await admin.auth().createCustomToken(user.uid) };
});
