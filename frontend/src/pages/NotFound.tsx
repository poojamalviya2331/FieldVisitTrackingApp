import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <div>
      <h1>404 - Page Not Found</h1>
      <p>The requested page does not exist.</p>

      <Link to="/dashboard">
        Go to Dashboard
      </Link>
    </div>
  );
};

export default NotFound;