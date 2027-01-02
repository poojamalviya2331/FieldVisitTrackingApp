import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Construction, LoaderCircle, MailCheck, Route, X } from "lucide-react";
import { isSignInWithEmailLink } from "firebase/auth";
import { firebaseAuth } from "../../services/firebase";
import { ValidationModal } from "../../components/ValidationModal";
import { useAuthStore } from "../../store/authStore";
import { getDefaultRouteForRole } from "../../constants/routes";

const errorMessage = (error: unknown) => {
  const code = (error as { code?: string }).code;
  if (code === "auth/popup-closed-by-user") return "Google sign-in was cancelled.";
  if (code === "auth/account-disabled") return "Your account has been deactivated. Contact your administrator.";
  if (code === "auth/invalid-action-code" || code === "auth/expired-action-code") {
    return "This sign-in link has expired or has already been used. Please request a new link.";
  }
  return (error as { message?: string }).message || "Unable to sign in. Please try again.";
};

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

const Login = () => {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const currentUser = useAuthStore((state) => state.user);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const completeGoogleRedirect = useAuthStore((state) => state.completeGoogleRedirect);
  const sendEmailLink = useAuthStore((state) => state.sendEmailLink);
  const loginWithEmailLink = useAuthStore((state) => state.loginWithEmailLink);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [underConstructionOpen, setUnderConstructionOpen] = useState(false);
  const [linkStatus, setLinkStatus] = useState<"idle" | "verifying" | "success">(() =>
    isSignInWithEmailLink(firebaseAuth, window.location.href) ? "verifying" : "idle"
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const handledRedirectRef = useRef(false);

  useEffect(() => {
    if (linkStatus === "idle" && isAuthenticated && currentUser) {
      navigate(getDefaultRouteForRole(currentUser.role), { replace: true });
    }
  }, [linkStatus, isAuthenticated, currentUser, navigate]);

  useEffect(() => {
    if (linkStatus !== "success" || !currentUser) return;
    const timer = window.setTimeout(() => {
      navigate(getDefaultRouteForRole(currentUser.role), { replace: true });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [linkStatus, currentUser, navigate]);

  useEffect(() => {
    if (handledRedirectRef.current) return;
    handledRedirectRef.current = true;

    void (async () => {
      try {
        const redirectUser = await completeGoogleRedirect();
        if (redirectUser) {
          navigate(getDefaultRouteForRole(redirectUser.role), { replace: true });
          return;
        }
        if (isSignInWithEmailLink(firebaseAuth, window.location.href)) {
          setLinkStatus("verifying");
          const linkUser = await loginWithEmailLink();
          if (linkUser) {
            setLinkStatus("success");
            setMessage("Authentication successful! Opening your dashboard...");
          } else {
            setLinkStatus("idle");
          }
        }
      } catch (authError) {
        setLinkStatus("idle");
        setError(errorMessage(authError));
      }
    })();
  }, [completeGoogleRedirect, loginWithEmailLink, navigate]);

  const handleGoogleSignIn = async () => {
    setError("");
    setMessage("");
    setGoogleLoading(true);
    try {
      const user = await loginWithGoogle();
      if (user) {
        navigate(getDefaultRouteForRole(user.role), { replace: true });
      }
    } catch (authError) {
      const code = (authError as { code?: string }).code;
      if (
        code === "auth/email-link-under-construction" ||
        code === "auth/quota-exceeded" ||
        code === "auth/too-many-requests" ||
        code === "auth/operation-not-allowed"
      ) {
        setUnderConstructionOpen(true);
      } else {
        setError(errorMessage(authError));
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      await sendEmailLink(normalizedEmail, name);
      setSent(true);
      setMessage("Sign-in link sent. Open it from this email to continue to your dashboard.");
    } catch (authError) {
      const code = (authError as { code?: string }).code;
      if (
        code === "auth/email-link-under-construction" ||
        code === "auth/quota-exceeded" ||
        code === "auth/too-many-requests" ||
        code === "auth/operation-not-allowed"
      ) {
        setUnderConstructionOpen(true);
      } else {
        setError(errorMessage(authError));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <section className="login-showcase">
        <div className="login-brand">
          <Route size={19} />
          field<span>flow</span>
        </div>
        <div className="login-copy">
          <p className="eyebrow">Field operations, simplified</p>
          <h2>
            Every visit.
            <br />
            Right on track.
          </h2>
          <p>Plan your day, stay connected with clients, and keep your field work moving.</p>
        </div>
        <div className="login-feature">
          <span>
            <CheckCircle2 size={16} />
          </span>
          Your field day, all in one place
        </div>
      </section>
      <div className="login-card-wrap">
        <div className="login-card">
          <div className="login-card-title">
            {linkStatus === "verifying" ? (
              <LoaderCircle size={22} />
            ) : linkStatus === "success" ? (
              <CheckCircle2 size={22} />
            ) : (
              <MailCheck size={22} />
            )}
            <span>
              <small>Secure access</small>
              <h1>
                {linkStatus === "verifying"
                  ? "Signing you in"
                  : linkStatus === "success"
                    ? "Authentication successful"
                    : sent
                      ? "Check your inbox"
                      : "Welcome to FieldFlow"}
              </h1>
            </span>
          </div>
          <p>
            {linkStatus === "verifying"
              ? "Verifying your email sign-in link..."
              : linkStatus === "success"
                ? "Your email is verified. Redirecting to your dashboard..."
                : sent
                  ? `We sent a sign-in link to ${email}. Clicking it will open your dashboard.`
                  : "Sign in with Google or a secure email link."}
          </p>
          <form onSubmit={submit}>
            {linkStatus === "idle" && !sent && (
              <>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading || loading}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    background: "#ffffff",
                    color: "#1f3435",
                    border: "1px solid #d5e0d5",
                    marginBottom: 16,
                  }}
                >
                  <GoogleIcon />
                  {googleLoading ? "Signing in..." : "Continue with Google"}
                </button>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 16,
                    color: "#809089",
                    fontSize: 11,
                  }}
                >
                  <span style={{ flex: 1, height: 1, background: "#e2e9e1" }} />
                  <span>or sign in with email link</span>
                  <span style={{ flex: 1, height: 1, background: "#e2e9e1" }} />
                </div>
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <label htmlFor="email">
                  Email address<span className="required-mark">*</span>
                </label>
                <input
                  type="email"
                  id="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
                <button type="submit" disabled={loading || googleLoading}>
                  {loading ? "Sending..." : "Send sign-in link"}
                </button>
              </>
            )}
            {linkStatus === "idle" && sent && (
              <button
                type="button"
                className="button-quiet"
                onClick={() => {
                  setSent(false);
                  setMessage("");
                }}
              >
                Use another email
              </button>
            )}
          </form>
        </div>
      </div>
      {(error || (linkStatus === "idle" && message)) && (
        <ValidationModal
          messages={[error || message]}
          onClose={() => {
            setError("");
            setMessage("");
          }}
        />
      )}
      {underConstructionOpen && (
        <div
          className="validation-overlay"
          role="presentation"
          onClick={() => setUnderConstructionOpen(false)}
        >
          <section
            className="validation-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="email-link-under-construction-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2 id="email-link-under-construction-title">
                Under Construction <Construction size={22} />
              </h2>
              <button
                type="button"
                onClick={() => setUnderConstructionOpen(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </header>
            <div className="validation-message-list">
              <p>
                Email sign-in link is currently under construction. Please use{" "}
                <strong>Continue with Google</strong> to sign in.
              </p>
            </div>
            <footer>
              <button
                type="button"
                className="button-primary"
                onClick={() => setUnderConstructionOpen(false)}
              >
                OK
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
};

export default Login;
