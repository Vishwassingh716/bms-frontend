import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import axiosInstance from "../api/axiosInstance"; // Adjust path to your Axios instance

const AcceptInvitationPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Invalid invitation link. Please contact your administrator.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await axiosInstance.post("/auth/accept-invitation", {
        token,
        newPassword: password,
      });

      setSuccess(true);
    } catch (err) {
      const responseData = err.response?.data;

      setError(
        typeof responseData === "string"
          ? responseData
          : responseData?.message ||
              "Unable to activate your account. Your invitation may have expired.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#020504] px-4 py-10 text-white">
      {/* Forest green ambient background */}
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

      {/* Green glow behind card */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-500px w-500px -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(0,180,75,0.12), transparent 70%)",
          filter: "blur(35px)",
        }}
      />

      {/* Starfield */}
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

      {/* Background constellation text */}
      <div className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden">
        <svg
          className="absolute left-[-5%] top-[12%] h-32 w-[55%] opacity-50 md:h-44"
          viewBox="0 0 700 160"
          fill="none"
        >
          <g fill="#D7FFE6">
            {Array.from({ length: 50 }).map((_, i) => {
              const x = 20 + i * 13.4;
              const y = 75 + Math.sin(i * 1.7) * 38;

              return <circle key={i} cx={x} cy={y} r={i % 5 === 0 ? 1.8 : 1} />;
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

        <svg
          className="absolute right-[-10%] top-[35%] h-32 w-[40%] opacity-40 md:h-44"
          viewBox="0 0 500 180"
          fill="none"
        >
          <g fill="#D7FFE6">
            {Array.from({ length: 35 }).map((_, i) => {
              const x = 20 + i * 13.2;
              const y = 90 + Math.sin(i * 1.8) * 40;

              return <circle key={i} cx={x} cy={y} r={i % 6 === 0 ? 1.8 : 1} />;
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
            ONESPACE
          </text>
        </svg>

        <svg
          className="absolute bottom-[5%] left-[20%] h-32 w-[55%] opacity-40 md:h-44"
          viewBox="0 0 600 160"
          fill="none"
        >
          <g fill="#D7FFE6">
            {Array.from({ length: 40 }).map((_, i) => {
              const x = 20 + i * 14;
              const y = 80 + Math.sin(i * 1.5) * 42;

              return <circle key={i} cx={x} cy={y} r={i % 5 === 0 ? 1.8 : 1} />;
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

      {/* Main content */}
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

        {/* Glass card */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#07100b]/80 p-6 shadow-[0_0_60px_rgba(0,180,75,0.08)] backdrop-blur-2xl sm:p-8">
          {/* Top glow */}
          <div
            className="pointer-events-none absolute left-0 top-0 h-px w-full"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(52,211,153,0.7), transparent)",
            }}
          />

          {!success ? (
            <>
              {/* Header */}
              <div className="mb-7 text-center">
                <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Activate your{" "}
                  <span className="bg-linear-to-r from-emerald-300 to-green-500 bg-clip-text text-transparent">
                    account
                  </span>
                </h1>
              </div>

              {/* Error */}
              {(error || !token) && (
                <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                  {error ||
                    "Invalid invitation link. Please contact your administrator."}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Password */}
                <div>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="new-password"
                      minLength={8}
                      required
                      disabled={!token || loading}
                      className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 pr-12 text-white placeholder:text-white/30 outline-none transition duration-300 focus:border-emerald-400/60 focus:bg-emerald-950/20 focus:ring-4 focus:ring-emerald-500/10 disabled:opacity-50"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-emerald-300"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  
                </div>

                {/* Confirm password */}
                <div>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      required
                      disabled={!token || loading}
                      className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 pr-12 text-white placeholder:text-white/30 outline-none transition duration-300 focus:border-emerald-400/60 focus:bg-emerald-950/20 focus:ring-4 focus:ring-emerald-500/10 disabled:opacity-50"
                    />
                   
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-emerald-300"
                      aria-label={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                   <p className="mt-2 text-xs text-white/35">
                    Use at least 8 characters.
                  </p>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading || !token}
                  className="w-full rounded-xl border border-emerald-300/30 bg-emerald-600 py-3 font-semibold text-white shadow-[0_0_25px_rgba(16,185,129,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-[0_0_35px_rgba(16,185,129,0.3)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Activating account..." : "Activate account"}
                </button>
              </form>
            </>
          ) : (
            /* Success state */
            <div className="py-5 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/10">
                <svg
                  className="h-8 w-8 text-emerald-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>

              <h1 className="text-2xl font-semibold">You're all set!</h1>

              <p className="mt-3 text-sm leading-relaxed text-white/45">
                Your password has been created and your OneSpace account is now
                active. You can sign in to your workspace.
              </p>

              <button
                onClick={() => navigate("/login")}
                className="mt-8 w-full rounded-xl border border-emerald-300/30 bg-emerald-600 py-3 font-semibold text-white shadow-[0_0_25px_rgba(16,185,129,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-[0_0_35px_rgba(16,185,129,0.3)]"
              >
                Go to login
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-white/30">
          Secure access to your OneSpace workspace.
        </p>
      </div>
    </main>
  );
};

export default AcceptInvitationPage;
