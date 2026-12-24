import { useState } from "react";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Field, PasswordField } from "../components/ui/Field";
import usePageTitle from "../hooks/usePageTitle";
import AuthLayout, { authLinkClass } from "../layouts/AuthLayout";
import { requestPasswordReset, setNewPassword } from "../services/authService";
import { getErrorMessage } from "../utils/errors";

const ForgotPassword = () => {
  usePageTitle("Reset your password");
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(getErrorMessage(error, "Something went wrong. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = (event) => {
    event.preventDefault();
    run(async () => {
      await requestPasswordReset(email);
      setOtp("");
      setCodeSent(true);
    });
  };

  const resetPassword = (event) => {
    event.preventDefault();
    run(async () => {
      await setNewPassword({ email, otp, password });
      toast.success("Password changed. Log in with your new password.");
      navigate("/login");
    });
  };

  return (
    <AuthLayout
      title="Reset your password"
      footer={
        <Link to="/login" className={authLinkClass}>
          Back to log in
        </Link>
      }
    >
      {!codeSent ? (
        <form key="email" onSubmit={sendCode} className="space-y-5">
          <Field
            label="Email"
            hint="We will send a 6-digit code to this address."
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Sending..." : "Send code"}
          </Button>
        </form>
      ) : (
        <form key="reset" onSubmit={resetPassword} className="space-y-5">
          <p className="text-muted">
            If <strong className="break-all font-medium text-ink">{email}</strong> has an account, a code is on its way.
            It works for 10 minutes. Check your spam folder too.
          </p>
          <Field
            label="6-digit code"
            className="tracking-widest"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            required
          />
          <PasswordField
            label="New password"
            hint="At least 8 characters"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Saving..." : "Change password"}
          </Button>
          <Button variant="quiet" disabled={busy} onClick={() => setCodeSent(false)} className="w-full">
            Send a new code or change email
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPassword;
