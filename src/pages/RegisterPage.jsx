
import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import RegisterForm from "../components/RegisterForm";
import OtpVerification from "../components/OtpVerification";

const RegisterPage = () => {
  const [step, setStep] = useState("register");
  const [email, setEmail] = useState("");

  const navigate = useNavigate();

  const handleRegistrationSuccess = (registeredEmail) => {
    setEmail(registeredEmail);
    setStep("verify");
  };

  const handleVerified = () => {
    navigate("/login");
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

      {/* Green glow behind registration card */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-550px w-550px -translate-x-1/2 -translate-y-1/2 rounded-full"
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

      {/* Registration content */}
      <div className="relative z-10 w-full max-w-md">

        {/* Brand */}
        <Link
          to="/"
          className="mb-8 block text-center text-4xl font-bold tracking-tight"
        >
          One
          <span className="bg-linear-to-r from-emerald-300 to-green-500 bg-clip-text text-transparent">
            Space
          </span>
        </Link>

        {/* Registration / OTP Card */}
        {step === "register" ? (
          <RegisterForm onSuccess={handleRegistrationSuccess} />
        ) : (
          <OtpVerification
            email={email}
            onVerified={handleVerified}
            onBack={() => setStep("register")}
          />
        )}

        {/* Footer */}
        {step === "register" && (
          <p className="mt-6 text-center text-xs leading-6 text-white/35">
            By creating an account, you agree to our{" "}
            <Link
              to="/terms"
              className="text-emerald-400/80 hover:text-emerald-300"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              to="/privacy"
              className="text-emerald-400/80 hover:text-emerald-300"
            >
              Privacy Policy
            </Link>
            .
          </p>
        )}
      </div>
    </main>
  );
};

export default RegisterPage;
