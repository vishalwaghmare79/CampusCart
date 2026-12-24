import React, { useState } from "react";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import { requestPasswordReset, setNewPassword } from "../services/authService";
import { getErrorMessage } from "../utils/errors";

const inputClass =
  "w-full px-3 py-2 rounded-lg bg-white text-gray-800 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500";
const labelClass = "block text-sm font-medium mb-1";
const buttonClass =
  "w-full py-2 bg-blue-600 rounded-lg text-white font-bold shadow-md hover:bg-blue-700 transition duration-300 disabled:opacity-50";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    run(async () => {
      const res = await setNewPassword({ email, otp, password });
      toast.success(res.message);
      navigate("/login");
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-50 to-blue-100 p-4">
      <div className="w-full max-w-md bg-gray-50 rounded-lg shadow-xl p-8 text-gray-800">
        <h1 className="text-2xl font-bold mb-2">Reset your password</h1>

        {!codeSent ? (
          <form key="email" onSubmit={sendCode} className="space-y-4">
            <p className="text-gray-600">Enter your account email and we will send you a 6-digit code.</p>
            <div>
              <label htmlFor="email" className={labelClass}>Email Address</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                className={inputClass}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <button disabled={busy} className={buttonClass}>{busy ? "Sending..." : "Send code"}</button>
          </form>
        ) : (
          <form key="reset" onSubmit={resetPassword} className="space-y-4">
            <p className="text-gray-600">
              If <strong className="break-all">{email}</strong> has an account, a code is on its way. It works for 10
              minutes. Check your spam folder too.
            </p>
            <div>
              <label htmlFor="otp" className={labelClass}>6-digit code</label>
              <input
                id="otp"
                className={`${inputClass} tracking-widest`}
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                required
              />
            </div>
            <div>
              <label htmlFor="password" className={labelClass}>New password (at least 8 characters)</label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                className={inputClass}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className={labelClass}>Confirm new password</label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                className={inputClass}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </div>
            <button disabled={busy} className={buttonClass}>{busy ? "Saving..." : "Change password"}</button>
            <button
              type="button"
              onClick={() => setCodeSent(false)}
              disabled={busy}
              className="text-blue-600 hover:underline"
            >
              Send a new code or change email
            </button>
          </form>
        )}

        <p className="mt-6 text-sm">
          <Link to="/login" className="text-blue-600 hover:underline">Back to login</Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
