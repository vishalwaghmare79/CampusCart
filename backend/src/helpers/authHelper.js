import bcrypt from "bcrypt";
import crypto from "crypto";
import nodemailer from "nodemailer";

export const hashPassword = (password) => bcrypt.hash(password, 10);

export const comparePassword = (password, hash) => bcrypt.compare(password, hash);

export const generateOTP = () => crypto.randomInt(100000, 1000000).toString();

// OTPs are stored as a keyed hash, so a database leak does not expose usable codes.
export const hashOTP = (otp) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET_KEY).update(otp).digest("hex");

export const safeEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

export const mailer = {
  sendOTP: (email, otp) =>
    nodemailer
      .createTransport({
        service: "Gmail",
        auth: { user: process.env.EMAIL, pass: process.env.EMAIL_PASSWORD },
      })
      .sendMail({
        to: email,
        subject: "Your OTP for Password Reset",
        html: `<p>Your OTP for password reset is <strong>${otp}</strong>. This OTP is valid for 10 minutes.</p>`,
      }),
};
