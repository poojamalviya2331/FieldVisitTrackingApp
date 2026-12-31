const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const crypto = require("crypto");

const brevoApiKey = defineSecret("BREVO_API_KEY");
const senderEmail = defineSecret("BREVO_SENDER_EMAIL");
const senderName = defineSecret("BREVO_SENDER_NAME");

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

exports.requestEmailOtp = onCall(
  { cors: true, secrets: [brevoApiKey, senderEmail, senderName] },
  async (request) => {
    const email = normalizeEmail(request.data?.email);
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      throw new HttpsError("invalid-argument", "Enter a valid email address");
    }

    const db = admin.firestore();
    const ref = db.collection("emailOtps").doc(hash(email));
    const existing = await ref.get();
    if (existing.exists) {
      const lastSentAt = existing.data()?.sentAt || 0;
      if (Date.now() - lastSentAt < OTP_COOLDOWN_MS) {
        throw new HttpsError("resource-exhausted", "Please wait 60 seconds before requesting another code.");
      }
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const safeName = String(request.data?.name || email.split("@")[0]).trim().slice(0, 80);

    // Security fix: NEVER accept a caller-supplied role. New users always start as "employee".
    const challenge = {
      otpHash: hash(otp),
      email,
      name: safeName,
      expiresAt: Date.now() + OTP_TTL_MS,
      sentAt: Date.now(),
      attempts: 0,
    };

    await ref.set(challenge);

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": brevoApiKey.value(),
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { email: senderEmail.value(), name: senderName.value() },
        to: [{ email }],
        subject: "Your FieldFlow verification code",
        htmlContent: `<p>Your FieldFlow verification code is:</p><h2>${otp}</h2><p>This code expires in 10 minutes.</p>`,
      }),
    });

    if (!response.ok) {
      throw new HttpsError("internal", "Unable to send verification email");
    }
    return { success: true };
  }
);

exports.verifyEmailOtp = onCall({ cors: true }, async (request) => {
  const email = normalizeEmail(request.data?.email);
  const otp = String(request.data?.otp || "").trim();
  if (!email || !/^\d{6}$/.test(otp)) {
    throw new HttpsError("invalid-argument", "Enter a valid email and 6-digit code");
  }

  const db = admin.firestore();
  const ref = db.collection("emailOtps").doc(hash(email));
  const snapshot = await ref.get();
  const challenge = snapshot.data();

  if (!challenge || challenge.expiresAt < Date.now() || challenge.attempts >= MAX_ATTEMPTS) {
    throw new HttpsError("permission-denied", "OTP expired. Request a new code.");
  }

  if (hash(otp) !== challenge.otpHash) {
    await ref.update({ attempts: admin.firestore.FieldValue.increment(1) });
    throw new HttpsError("permission-denied", "Invalid verification code");
  }

  let user;
  try {
    user = await admin.auth().getUserByEmail(email);
  } catch (error) {
    if (error.code !== "auth/user-not-found") throw error;
    user = await admin.auth().createUser({
      email,
      emailVerified: true,
      displayName: challenge.name,
    });
  }

  // Preserve existing role if user profile already exists; otherwise force "employee".
  const userRef = db.collection("users").doc(user.uid);
  const userDoc = await userRef.get();
  const existingRole = userDoc.exists ? userDoc.data()?.role || "employee" : "employee";
  const isActive = userDoc.exists ? userDoc.data()?.isActive !== false : true;

  if (!isActive) {
    await ref.delete();
    throw new HttpsError("permission-denied", "Your account has been deactivated. Contact your administrator.");
  }

  const profilePatch = {
    id: user.uid,
    email,
    name: userDoc.exists ? userDoc.data()?.name || challenge.name : challenge.name,
    role: existingRole,
    isActive: true,
    lastLoginAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  if (!userDoc.exists) {
    profilePatch.createdAt = admin.firestore.FieldValue.serverTimestamp();
  }

  await userRef.set(profilePatch, { merge: true });
  await admin.auth().setCustomUserClaims(user.uid, { role: existingRole });
  await ref.delete();

  return { token: await admin.auth().createCustomToken(user.uid, { role: existingRole }) };
});
