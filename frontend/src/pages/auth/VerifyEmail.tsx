import { useEffect, useState } from "react";
import { CheckCircle2, LoaderCircle, MailCheck, Route, XCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { applyActionCode } from "firebase/auth";
import { firebaseAuth } from "../../services/firebase";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const actionCode = searchParams.get("oobCode");
  const canVerify = Boolean(firebaseAuth && actionCode);
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    canVerify ? "loading" : "error"
  );
  const [errorMessage, setErrorMessage] = useState(
    "This verification link is invalid or has expired."
  );

  useEffect(() => {
    if (!canVerify || !actionCode) return;
    let active = true;
    applyActionCode(firebaseAuth, actionCode)
      .then(() => {
        if (active) setStatus("success");
      })
      .catch((error: { code?: string }) => {
        if (!active) return;
        if (error.code === "auth/invalid-action-code") {
          setErrorMessage("This verification link has already been used or is no longer valid.");
        }
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [canVerify, actionCode]);

  return (
    <div className="verification-page">
      <div className="verification-brand">
        <Route size={19} />
        field<span>flow</span>
      </div>
      <main className="verification-card">
        {status === "loading" && (
          <>
            <div className="verification-icon loading">
              <LoaderCircle size={30} />
            </div>
            <p className="eyebrow">Please wait</p>
            <h1>Verifying your email</h1>
            <p>We are confirming your email address securely.</p>
          </>
        )}
        {status === "success" && (
          <>
            <div className="verification-icon success">
              <CheckCircle2 size={30} />
            </div>
            <p className="eyebrow">Email verified</p>
            <h1>Your account is ready</h1>
            <p>Your email address has been verified successfully. You can now sign in to FieldFlow.</p>
            <Link className="verification-primary-link" to="/login">
              Continue to sign in
            </Link>
          </>
        )}
        {status === "error" && (
          <>
            <div className="verification-icon error">
              <XCircle size={30} />
            </div>
            <p className="eyebrow">Verification failed</p>
            <h1>Link not valid</h1>
            <p>{errorMessage}</p>
            <Link className="verification-primary-link" to="/login">
              Back to sign in
            </Link>
            <span className="verification-secondary-link">
              <MailCheck size={14} />
              Request a new verification email from the login page.
            </span>
          </>
        )}
      </main>
    </div>
  );
};

export default VerifyEmail;
