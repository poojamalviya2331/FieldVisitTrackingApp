
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { CheckCircle2, Route } from "lucide-react";
import type { EmployeeRole } from "../../types/auth.types";
import { ValidationModal } from "../../components/ValidationModal";

const Login = () => {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<EmployeeRole>("employee");
  const [validationMessages, setValidationMessages] = useState<string[]>([]);

  const handleLogin = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const missingFields = [!email.trim() && "Email address", !password && "Password"].filter(Boolean);
    if (missingFields.length) { setValidationMessages(missingFields.map((field) => `Enter ${field}`)); return; }

    login({ id: role === "employee" ? "EMP001" : "MGR001", name: role === "employee" ? "Pooja Malviya" : "Rajiv Sharma", email, role });
    navigate(role === "employee" ? "/dashboard" : "/manager/dashboard");
  };

  return (
    <div className="login-container">
      <section className="login-showcase">
        <div className="login-brand"><Route size={19} />field<span>flow</span></div>
        <div className="login-copy"><p className="eyebrow">Field operations, simplified</p><h2>Every visit.<br />Right on track.</h2><p>Plan your day, stay connected with clients, and keep your field work moving — even when you are offline.</p></div>
        <div className="login-feature"><span><CheckCircle2 size={16} /></span> Your field day, all in one place</div>
      </section>
      <div className="login-card-wrap"><div className="login-card">
        <p className="eyebrow">Employee portal</p><h1>Welcome back</h1>
        <p>Sign in to continue to your field workspace.</p>

        <form onSubmit={handleLogin}>
          <div className="role-switch"><button type="button" className={role === "employee" ? "active" : ""} onClick={() => setRole("employee")}>Employee</button><button type="button" className={role !== "employee" ? "active" : ""} onClick={() => setRole("manager")}>Manager / Admin</button></div>
          <label htmlFor="email">Email address<span className="required-mark">*</span></label>

          <input
            type="email"
            id="email" placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Password<span className="required-mark">*</span></label>

          <input
            type="password"
            id="password" placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">
            Sign in
          </button>
        </form><p className="login-help">Demo workspace · Use any email and password</p>
    </div></div>{validationMessages.length > 0 && <ValidationModal messages={validationMessages} onClose={() => setValidationMessages([])} />}
    </div>
  );
};

export default Login;
