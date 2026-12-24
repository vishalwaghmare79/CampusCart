import { useState } from "react";
import { toast } from "react-toastify";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Field, PasswordField } from "../components/ui/Field";
import useAuth from "../hooks/useAuth";
import usePageTitle from "../hooks/usePageTitle";
import AuthLayout, { authLinkClass } from "../layouts/AuthLayout";
import { loginUser, registerUser } from "../services/authService";
import { getErrorMessage } from "../utils/errors";

const Register = () => {
  usePageTitle("Create an account");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const { setAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await registerUser(form);
    } catch (error) {
      toast.error(getErrorMessage(error, "Sign-up failed. Check your connection and try again."));
      setBusy(false);
      return;
    }

    try {
      const { user, token } = await loginUser(form.email.trim(), form.password);
      setAuth({ user, token });
      toast.success("Welcome to CampusCart!");
      navigate(location.state?.from || "/", { replace: true });
    } catch {
      toast.success("Account created. Log in to continue.");
      navigate("/login", { state: location.state });
    }
  };

  return (
    <AuthLayout
      title="Create an account"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" state={location.state} className={authLinkClass}>
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field
          label="Name"
          hint="Buyers and sellers will see this."
          autoComplete="name"
          value={form.name}
          onChange={update("name")}
          required
        />
        <Field
          label="Email"
          type="email"
          autoComplete="username"
          value={form.email}
          onChange={update("email")}
          required
        />
        <PasswordField
          label="Password"
          hint="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
          value={form.password}
          onChange={update("password")}
          required
        />
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Register;
