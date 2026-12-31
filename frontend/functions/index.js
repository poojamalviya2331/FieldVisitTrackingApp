const admin = require("firebase-admin");

if (!admin.apps.length) {
  admin.initializeApp();
}

const { requestEmailOtp, verifyEmailOtp } = require("./src/auth/emailOtp");
const {
  syncMyClaims,
  setUserRole,
  assignManager,
  setUserActiveStatus,
} = require("./src/auth/userManagement");
const { onTaskCreated, onVisitCreated } = require("./src/notifications/triggers");

exports.requestEmailOtp = requestEmailOtp;
exports.verifyEmailOtp = verifyEmailOtp;
exports.syncMyClaims = syncMyClaims;
exports.setUserRole = setUserRole;
exports.assignManager = assignManager;
exports.setUserActiveStatus = setUserActiveStatus;
exports.onTaskCreated = onTaskCreated;
exports.onVisitCreated = onVisitCreated;
