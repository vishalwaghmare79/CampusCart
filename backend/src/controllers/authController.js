import JWT from "jsonwebtoken";
import {
  hashPassword,
  comparePassword,
  generateOTP,
  hashOTP,
  safeEqual,
  mailer,
} from "../helpers/authHelper.js";
import { User } from "../models/UserSchema.Model.js";

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

// Only accept plain strings. Objects such as { "$ne": null } would become query operators.
const text = (value) => (typeof value === "string" ? value.trim() : "");
const password = (value) => (typeof value === "string" ? value : "");
const emailOf = (body) => text(body?.email).toLowerCase();

const passwordProblem = (value) => {
  if (value.length < 8) return "Password must be at least 8 characters";
  if (Buffer.byteLength(value) > 72) return "Password is too long";
  return null;
};

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  address: user.address,
  phone: user.phone,
});

export const registerController = async (req, res) => {
  const name = text(req.body?.name);
  const email = emailOf(req.body);
  const pass = password(req.body?.password);

  if (!name) return fail(res, 400, "Name is required");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, "A valid email is required");
  const problem = passwordProblem(pass);
  if (problem) return fail(res, 400, problem);

  try {
    const user = await User.create({
      name,
      email,
      password: await hashPassword(pass),
      address: text(req.body.address),
      phone: text(req.body.phone),
    });
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: publicUser(user),
    });
  } catch (error) {
    if (error.code === 11000) return fail(res, 400, "User already registered. Please login.");
    throw error;
  }
};

export const loginController = async (req, res) => {
  const email = emailOf(req.body);
  const pass = password(req.body?.password);
  if (!email || !pass) return fail(res, 400, "Email and password are required");

  const user = await User.findOne({ email });
  if (!user || !(await comparePassword(pass, user.password))) {
    return fail(res, 401, "Invalid email or password.");
  }

  const token = JWT.sign({ _id: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: "7d" });
  res.json({ success: true, message: "Login successful.", user: publicUser(user), token });
};

export const requestPasswordReset = async (req, res) => {
  const email = emailOf(req.body);
  if (!email) return fail(res, 400, "Email is required");

  const otp = generateOTP();
  const user = await User.findOneAndUpdate(
    { email },
    { otp: hashOTP(otp), otpExpires: new Date(Date.now() + OTP_TTL_MS), otpAttempts: 0 }
  );
  if (user) {
    // Not awaited, so response time does not reveal whether the account exists.
    Promise.resolve(mailer.sendOTP(user.email, otp)).catch((error) =>
      console.error("Could not send OTP email:", error.message)
    );
  }

  res.json({ success: true, message: "If that email is registered, an OTP has been sent." });
};

// Counts the attempt first, so parallel guesses cannot get past the limit.
const findUserByOTP = async (email, otp) => {
  if (!email || !otp) return null;
  const user = await User.findOneAndUpdate(
    { email, otpExpires: { $gt: new Date() }, otpAttempts: { $lt: MAX_OTP_ATTEMPTS } },
    { $inc: { otpAttempts: 1 } },
    { returnDocument: "after" }
  );
  return user?.otp && safeEqual(user.otp, hashOTP(otp)) ? user : null;
};

export const verifyOTP = async (req, res) => {
  const user = await findUserByOTP(emailOf(req.body), text(req.body?.otp));
  if (!user) return fail(res, 400, "Invalid or expired OTP.");
  res.json({ success: true, message: "OTP verified successfully." });
};

export const setNewPassword = async (req, res) => {
  const pass = password(req.body?.password);
  const problem = passwordProblem(pass);
  if (problem) return fail(res, 400, problem);

  const user = await findUserByOTP(emailOf(req.body), text(req.body?.otp));
  if (!user) return fail(res, 400, "Invalid or expired OTP.");

  // Matching on the OTP again makes it single-use even if two requests arrive together.
  const updated = await User.findOneAndUpdate(
    { _id: user._id, otp: user.otp },
    {
      $set: { password: await hashPassword(pass), passwordChangedAt: new Date() },
      $unset: { otp: 1, otpExpires: 1, otpAttempts: 1 },
    }
  );
  if (!updated) return fail(res, 400, "Invalid or expired OTP.");
  res.json({ success: true, message: "Password updated successfully." });
};
