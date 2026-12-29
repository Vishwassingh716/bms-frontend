import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import OtpVerification from "../components/OtpVerification"; // Adjust path if needed

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState("login");
  const [email, setEmail] = useState("");

  const [credentials, setCredentials] = useState({
    username: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      await login(credentials);
      navigate("/dashboard");
    }  catch (err) {
  const responseData = err.response?.data;

  const code =
    typeof responseData === "string"
      ? responseData
      : responseData?.code;

  if (code === "OTP_REQUIRED") {
    setEmail(credentials.username);
    setStep("verify");
  } else {
    setError(
      typeof responseData === "string"
        ? responseData
        : responseData?.message ||
          "Login failed. Please check your credentials."
    );
  }
} finally {
      setLoading(false);
    }
  };

  const handleVerified = async () => {
    setLoading(true);
    setError("");

    try {
      await login(credentials);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Email verified, but login failed. Please try logging in again."
      );

      setStep("login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#020504] px-4 py-10 text-white">

      {/* Forest green ambient lighting */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `
            radial-gradient(
              ellipse 100% 70% at 50% 110%,
              rgba(0, 255, 100, 0.30),
              rgba(0, 120, 55, 0.18) 35%,
              transparent 75%
            ),
            radial-gradient(
              ellipse 60% 45% at 15% 100%,
              rgba(0, 160, 70, 0.20),
              transparent 75%
            ),
            radial-gradient(
              ellipse 60% 45% at 90% 100%,
              rgba(0, 150, 65, 0.18),
              transparent 75%
            ),
            linear-gradient(
              to bottom,
              #020504,
              #030906 65%,
              #04140a
            )
          `,
        }}
      />

      {/* Green light behind the card */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-500px w-500px -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(0,180,75,0.12), transparent 70%)",
          filter: "blur(35px)",
        }}
      />

      {/* Uneven starfield */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage: `
            radial-gradient(1px 1px at 8% 12%, rgba(255,255,255,0.8) 50%, transparent 100%),
            radial-gradient(1.5px 1.5px at 17% 37%, rgba(180,255,210,0.7) 50%, transparent 100%),
            radial-gradient(1px 1px at 29% 8%, rgba(255,255,255,0.6) 50%, transparent 100%),
            radial-gradient(2px 2px at 41% 22%, rgba(220,255,235,0.8) 50%, transparent 100%),
            radial-gradient(1px 1px at 53% 11%, rgba(255,255,255,0.5) 50%, transparent 100%),
            radial-gradient(1px 1px at 64% 42%, rgba(180,255,210,0.6) 50%, transparent 100%),
            radial-gradient(1.5px 1.5px at 76% 16%, rgba(255,255,255,0.8) 50%, transparent 100%),
            radial-gradient(1px 1px at 88% 33%, rgba(220,255,235,0.6) 50%, transparent 100%),
            radial-gradient(1px 1px at 94% 7%, rgba(255,255,255,0.7) 50%, transparent 100%),
            radial-gradient(1px 1px at 12% 65%, rgba(180,255,210,0.5) 50%, transparent 100%),
            radial-gradient(1.5px 1.5px at 35% 78%, rgba(255,255,255,0.5) 50%, transparent 100%),
            radial-gradient(1px 1px at 72% 71%, rgba(220,255,235,0.5) 50%, transparent 100%),
            radial-gradient(1px 1px at 91% 83%, rgba(255,255,255,0.6) 50%, transparent 100%)
          `,
        }}
      />

      {/* Background constellation words */}
      <div className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden">

        {/* WORKSPACE */}
        <svg
          className="absolute left-[-5%] top-[12%] h-32 w-[55%] opacity-50 md:h-44"
          viewBox="0 0 700 160"
          fill="none"
        >
          <g fill="#D7FFE6">
            {Array.from({ length: 50 }).map((_, i) => {
              const x = 20 + i * 13.4;
              const y = 75 + Math.sin(i * 1.7) * 38;

              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={i % 5 === 0 ? 1.8 : 1}
                />
              );
            })}
          </g>

          <text
            x="350"
            y="105"
            textAnchor="middle"
            fill="#A8FFC9"
            fillOpacity="0.035"
            fontSize="72"
            fontWeight="900"
            letterSpacing="8"
          >
            WORKSPACE
          </text>
        </svg>

        {/* DEALS */}
        <svg
          className="absolute right-[-10%] top-[35%] h-32 w-[40%] opacity-40 md:h-44"
          viewBox="0 0 500 180"
          fill="none"
        >
          <g fill="#D7FFE6">
            {Array.from({ length: 35 }).map((_, i) => {
              const x = 20 + i * 13.2;
              const y = 90 + Math.sin(i * 1.8) * 40;

              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={i % 6 === 0 ? 1.8 : 1}
                />
              );
            })}
          </g>

          <text
            x="250"
            y="110"
            textAnchor="middle"
            fill="#A8FFC9"
            fillOpacity="0.035"
            fontSize="90"
            fontWeight="900"
            letterSpacing="12"
          >
            DEALS
          </text>
        </svg>

        {/* GROWTH */}
        <svg
          className="absolute bottom-[5%] left-[20%] h-32 w-[55%] opacity-40 md:h-44"
          viewBox="0 0 600 160"
          fill="none"
        >
          <g fill="#D7FFE6">
            {Array.from({ length: 40 }).map((_, i) => {
              const x = 20 + i * 14;
              const y = 80 + Math.sin(i * 1.5) * 42;

              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={i % 5 === 0 ? 1.8 : 1}
                />
              );
            })}
          </g>

          <text
            x="300"
            y="110"
            textAnchor="middle"
            fill="#A8FFC9"
            fillOpacity="0.035"
            fontSize="90"
            fontWeight="900"
            letterSpacing="12"
          >
            GROWTH
          </text>
        </svg>
      </div>

      {/* Login / OTP content */}
      <div className="relative z-10 w-full max-w-md">

        {/* Logo */}
        <Link
          to="/"
          className="mb-8 block text-center text-4xl font-bold tracking-tight"
        >
          One
          <span className="bg-linear-to-r from-emerald-300 to-green-500 bg-clip-text text-transparent">
            Space
          </span>
        </Link>

        {step === "verify" ? (
          <OtpVerification
            email={email}
            onVerified={handleVerified}
            onBack={() => {
              setStep("login");
              setError("");
            }}
          />
        ) : (
          <>
            {/* Glassmorphism card */}
            <div className="relative overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#07100b]/80 p-6 shadow-[0_0_60px_rgba(0,180,75,0.08)] backdrop-blur-2xl sm:p-8">

              {/* Card top glow */}
              <div
                className="pointer-events-none absolute left-0 top-0 h-px w-full"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, rgba(52,211,153,0.7), transparent)",
                }}
              />


              {/* Error message */}
              {error && (
                <p className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                  {error}
                </p>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">

                {/* Username */}
                <div>

                  <input
                    id="username"
                    name="username"
                    type="text"
                    value={credentials.username}
                    onChange={handleChange}
                    placeholder="Email"
                    autoComplete="username"
                    required
                    className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white placeholder:text-white/30 outline-none transition duration-300 focus:border-emerald-400/60 focus:bg-emerald-950/20 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>

                {/* Password */}
                <div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    value={credentials.password}
                    onChange={handleChange}
                    placeholder="password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white placeholder:text-white/30 outline-none transition duration-300 focus:border-emerald-400/60 focus:bg-emerald-950/20 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>

                {/* Forgot password */}
                

                {/* Login button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl border border-emerald-300/30 bg-emerald-600 py-3 font-semibold text-white shadow-[0_0_25px_rgba(16,185,129,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-[0_0_35px_rgba(16,185,129,0.3)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Logging in..." : "Log in"}
                </button>
              </form>

              <div className="flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-sm font-medium text-emerald-400 transition hover:text-emerald-300 py-0.5"
                  >
                    Forgot password?
                  </Link>
                </div>

              {/* Register link */}
              <p className="mt-6 text-center text-sm text-white/50">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-emerald-400 transition hover:text-emerald-300"
                >
                  Create account
                </Link>
              </p>
            </div>
          </>
        )}

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-white/30">
          Secure access to your OneSpace workspace.
        </p>
      </div>
    </main>
  );
};

export default LoginPage;

