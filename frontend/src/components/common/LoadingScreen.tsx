import { LoaderCircle, Route } from "lucide-react";

const LoadingScreen = ({ message = "Preparing your workspace..." }: { message?: string }) => (
  <div className="verification-page" role="status" aria-live="polite">
    <main className="verification-card">
      <div className="verification-icon loading" aria-hidden="true">
        <LoaderCircle size={28} />
      </div>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 8, fontWeight: 750, color: "#1d3738" }}>
        <Route size={18} />
        field<span style={{ color: "#719b47" }}>flow</span>
      </div>
      <p>{message}</p>
    </main>
  </div>
);

export default LoadingScreen;
