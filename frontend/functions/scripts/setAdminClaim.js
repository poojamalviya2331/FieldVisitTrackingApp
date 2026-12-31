/**
 * One-time CLI bootstrap script to grant the initial `admin` (or `manager`) role
 * to an existing Firebase Auth user.
 *
 * Usage:
 *   cd frontend/functions
 *   npm install
 *   set GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\service-account.json
 *   node scripts/setAdminClaim.js user@company.com admin
 *
 * NEVER commit your service account JSON key to version control.
 */
const admin = require("firebase-admin");

const VALID_ROLES = new Set(["employee", "manager", "admin"]);
const [, , emailArg, roleArg = "admin"] = process.argv;

if (!emailArg || !VALID_ROLES.has(roleArg)) {
  console.error("Usage: node scripts/setAdminClaim.js <email> [employee|manager|admin]");
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
});

async function main() {
  const email = emailArg.trim().toLowerCase();
  const user = await admin.auth().getUserByEmail(email);

  await admin.auth().setCustomUserClaims(user.uid, { role: roleArg });
  await admin.firestore().collection("users").doc(user.uid).set(
    {
      id: user.uid,
      email: user.email,
      name: user.displayName || email.split("@")[0],
      role: roleArg,
      isActive: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(`Successfully granted role "${roleArg}" to ${email} (uid: ${user.uid}).`);
  console.log("Ask the user to sign out and sign back in to refresh their ID token.");
  process.exit(0);
}

main().catch((error) => {
  console.error("Failed to set role claim:", error);
  process.exit(1);
});
