import { useState } from "react";
import { toast } from "react-toastify";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Field, PasswordField } from "../components/ui/Field";
import useAuth from "../hooks/useAuth";
import usePageTitle from "../hooks/usePageTitle";
import AuthLayout, { authLinkClass } from "../layouts/AuthLayout";
import { loginUser } from "../services/authService";
import { getErrorMessage } from "../utils/errors";

const Login = () => {
  usePageTitle("Log in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { setAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { user, token } = await loginUser(email.trim(), password);
      setAuth({ user, token });
      navigate(location.state?.from || "/", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Login failed. Check your connection and try again."));
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Log in"
      footer={
        <>
          New to CampusCart?{" "}
          <Link to="/register" state={location.state} className={authLinkClass}>
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-5">
        <Field
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <div>
          <PasswordField
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <Link to="/forgot-password" className={`mt-2 inline-block py-1 text-sm ${authLinkClass}`}>
            Forgot password?
          </Link>
        </div>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Logging in..." : "Log in"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Login;
