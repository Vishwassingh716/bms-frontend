
import React, { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";

const RegisterForm = ({ onSuccess }) => {
  const { registerTenant } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);

    const tenantData = {
      companyName: formData.get("companyName").trim(),
      email: formData.get("email").trim(),
      password: formData.get("password"),
    };

    setLoading(true);
    setError("");

    try {
      const response = await registerTenant(tenantData);

      console.log("Registration response:", response);

      // Move to OTP verification
      onSuccess(tenantData.email);
    } catch (err) {
      console.error("Registration error:", err);

      setError(
        typeof err.response?.data === "string"
          ? err.response.data
          : err.response?.data?.message ||
            "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#07100b]/80 p-6 text-white shadow-[0_0_60px_rgba(0,180,75,0.08)] backdrop-blur-2xl sm:p-8">

      {/* Subtle emerald top border glow */}
      <div
        className="pointer-events-none absolute left-0 top-0 h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(52,211,153,0.7), transparent)",
        }}
      />

     

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">

        {/* Company Name */}
        <div>
          

          <input
            id="companyName"
            name="companyName"
            type="text"
            placeholder="Company Inc."
            autoComplete="organization"
            maxLength={200}
            required
            className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white placeholder:text-white/30 outline-none transition duration-300 focus:border-emerald-400/60 focus:bg-emerald-950/20 focus:ring-4 focus:ring-emerald-500/10"
          />
        </div>

        {/* Email */}
        <div>
          

          <input
            id="email"
            name="email"
            type="email"
            placeholder="work.email@company.com"
            autoComplete="email"
            maxLength={255}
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
            placeholder="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white placeholder:text-white/30 outline-none transition duration-300 focus:border-emerald-400/60 focus:bg-emerald-950/20 focus:ring-4 focus:ring-emerald-500/10"
          />

          <p className="mt-1.5 text-xs text-white/35">
            Use at least 8 characters.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3">
            <p className="text-sm text-red-400">
              {error}
            </p>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl border border-emerald-300/30 bg-emerald-600 py-3 font-semibold text-white shadow-[0_0_25px_rgba(16,185,129,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-[0_0_35px_rgba(16,185,129,0.3)] focus:outline-none focus:ring-4 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      {/* Login Link */}
      <p className="mt-5 text-center text-sm text-white/50">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-emerald-400 transition hover:text-emerald-300"
        >
          Log in
        </Link>
      </p>
    </div>
  );
};

export default RegisterForm;
