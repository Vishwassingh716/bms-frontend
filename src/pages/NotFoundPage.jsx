import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#080D0B] text-white flex flex-col items-center justify-center px-6">
      <div className="text-center">
        <p className="text-[#7C9B87] text-sm tracking-[0.3em] mb-4">
          ERROR 404
        </p>

        <h1 className="text-8xl font-bold tracking-tight text-white">
          404
        </h1>

        <h2 className="mt-4 text-2xl font-semibold">
          Page not found
        </h2>

        <p className="mt-3 text-[#9CAF9F] max-w-md mx-auto">
          The page you're looking for doesn't exist, has been moved,
          or you don't have access to it.
        </p>

        <div className="flex justify-center gap-3 mt-8">
          <Link
            to="/dashboard"
            className="px-6 py-3 rounded-xl bg-[#173C2C] hover:bg-[#20543D] transition text-white"
          >
            Go to Dashboard
          </Link>

          <button
            onClick={() => window.history.back()}
            className="px-6 py-3 rounded-xl border border-[#26352E] hover:bg-[#121B17] transition"
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}