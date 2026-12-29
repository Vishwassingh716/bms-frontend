
import React, { useRef, useState, useEffect } from "react";
import axiosInstance from "../api/axiosInstance";

const OtpVerification = ({ email, onVerified, onBack }) => {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [timer, setTimer] = useState(30);

  const inputRefs = useRef([]);

  // Resend OTP countdown
  useEffect(() => {
    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  // OTP input
  const handleChange = (value, index) => {
    if (!/^\d*$/.test(value)) return;

    const updatedOtp = [...otp];
    updatedOtp[index] = value.slice(-1);

    setOtp(updatedOtp);
    setError("");
    setSuccess("");

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Backspace navigation
  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      if (otp[index]) {
        const updatedOtp = [...otp];
        updatedOtp[index] = "";
        setOtp(updatedOtp);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }

    if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Paste OTP
  const handlePaste = (e) => {
    e.preventDefault();

    const pastedOtp = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pastedOtp) return;

    const updatedOtp = ["", "", "", "", "", ""];

    pastedOtp.split("").forEach((digit, index) => {
      updatedOtp[index] = digit;
    });

    setOtp(updatedOtp);
    setError("");
    setSuccess("");

    inputRefs.current[
      Math.min(pastedOtp.length, 5)
    ]?.focus();
  };

  // Verify email OTP
  const handleVerify = async (e) => {
    e.preventDefault();

    const code = otp.join("");

    if (code.length !== 6) {
      setError("Please enter the complete 6-digit code.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await axiosInstance.post(
        "/auth/verify-email",
        {
          email,
          code,
        }
      );

      console.log("Email verification:", response.data);

      setSuccess(
        typeof response.data === "string"
          ? response.data
          : "Email verified successfully."
      );

      onVerified();
    } catch (err) {
      setError(
        typeof err.response?.data === "string"
          ? err.response.data
          : err.response?.data?.message ||
            "Invalid or expired OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResend = async () => {
    if (timer > 0 || resendLoading) return;

    setResendLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await axiosInstance.post(
        "/auth/resend-otp",
        {
          email,
        }
      );

      console.log("OTP resend:", response.data);

      setOtp(["", "", "", "", "", ""]);
      setTimer(30);

      inputRefs.current[0]?.focus();

      setSuccess(
        typeof response.data === "string"
          ? response.data
          : "A new OTP has been sent to your email."
      );
    } catch (err) {
      setError(
        typeof err.response?.data === "string"
          ? err.response.data
          : err.response?.data?.message ||
            "Unable to resend OTP. Please try again."
      );
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#07100b]/80 p-6 text-white shadow-[0_0_60px_rgba(0,180,75,0.08)] backdrop-blur-2xl sm:p-8">

      {/* Top emerald glow */}
      <div
        className="pointer-events-none absolute left-0 top-0 h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(52,211,153,0.7), transparent)",
        }}
      />

      {/* Email Icon */}
      <div className="mb-6 flex justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/10 text-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.12)]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </div>
      </div>

      {/* Heading */}
      <h1 className="text-center text-2xl font-bold tracking-tight text-white">
        Verify your email
      </h1>

      <p className="mt-2 text-center text-sm leading-6 text-white/50">
        We've sent a verification code to
        <br />

        <span className="font-semibold text-emerald-300">
          {email}
        </span>
      </p>

      {/* OTP Form */}
      <form onSubmit={handleVerify} className="mt-7">

        {/* OTP Inputs */}
        <div className="flex justify-center gap-2 sm:gap-3">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              onChange={(e) =>
                handleChange(e.target.value, index)
              }
              onKeyDown={(e) =>
                handleKeyDown(e, index)
              }
              onPaste={handlePaste}
              aria-label={`OTP digit ${index + 1}`}
              className="h-12 w-10 rounded-xl border border-white/10 bg-black/30 text-center text-xl font-semibold text-white outline-none transition duration-300 focus:border-emerald-400/60 focus:bg-emerald-950/30 focus:ring-4 focus:ring-emerald-500/10 sm:h-14 sm:w-12"
            />
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3">
            <p className="text-center text-sm text-red-400">
              {error}
            </p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <p className="mt-4 text-center text-sm text-emerald-400">
            {success}
          </p>
        )}

        {/* Verify Button */}
        <button
          type="submit"
          disabled={otp.join("").length !== 6 || loading}
          className="mt-7 w-full rounded-xl border border-emerald-300/30 bg-emerald-600 py-3 font-semibold text-white shadow-[0_0_25px_rgba(16,185,129,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-[0_0_35px_rgba(16,185,129,0.3)] focus:outline-none focus:ring-4 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify & Continue"}
        </button>
      </form>

      {/* Resend OTP */}
      <div className="mt-6 text-center">
        <p className="text-sm text-white/50">
          Didn't receive the code?{" "}

          <button
            type="button"
            onClick={handleResend}
            disabled={timer > 0 || resendLoading}
            className="font-semibold text-emerald-400 transition hover:text-emerald-300 disabled:cursor-not-allowed disabled:text-white/25"
          >
            {resendLoading ? "Sending..." : "Resend OTP"}
          </button>
        </p>

        {timer > 0 && (
          <p className="mt-2 text-xs text-white/30">
            Resend available in 00:
            {String(timer).padStart(2, "0")}
          </p>
        )}
      </div>

      {/* Back to Registration */}
      <button
        type="button"
        onClick={onBack}
        className="mt-5 block w-full text-center text-sm font-medium text-white/40 transition hover:text-emerald-300"
      >
        ← Back to registration
      </button>
    </div>
  );
};

export default OtpVerification;
