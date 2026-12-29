import React from "react";

const Navbar = () => {
  return (
    <div className="flex items-center justify-between p-3  text-white ">
      <div className="text-xl font-bold">OneSpace</div>

      <div className="flex items-center space-x-4">
        <a
          href="/register"
          className="px-4 py-1 rounded-full text-white border-emerald-400/30 bg-emerald-600/90  hover:bg-emerald-500 transition"
        >
          Register
        </a>

        <a
          href="/login"
          className="px-4 py-1 rounded-full text-white border-emerald-400/30 bg-emerald-600/90  hover:bg-emerald-500 transition"

        >
          Login
        </a>
      </div>
    </div>
  );
};

export default Navbar;
