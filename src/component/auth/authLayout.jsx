import { Link } from "react-router-dom";
import logo from "../../../public/logo.png";

export default function Home() {
  return (
    <div className="min-h-screen flex relative">
      {/* Top Left Logo */}
      <img
        src={logo}
        alt="Logo"
        className="w-14 h-14 absolute top-4 left-4"
      />
      

      {/* Left Side */}
      <div className="w-1/2 bg-green-900 text-white flex flex-col items-center justify-center px-8">
        <h1 className="text-4xl font-bold mb-4">Welcome to Dropbox</h1>
        <p className="text-lg text-green-100 text-center max-w-md">
          Store, share, and access your files securely from anywhere in the
          world.
        </p>
      </div>

      {/* Right Side */}
      <div className="w-1/2 bg-white flex flex-col items-center justify-center space-y-6">
        {/* Logo on Right Side */}
        <img src={logo} alt="Logo" className="w-14 h-14" />

        <Link
          to="/signin"
          className="w-48 py-2 rounded bg-green-800 text-white font-semibold text-center"
        >
          Sign In
        </Link>

        <Link
          to="/signup"
          className="w-48 py-2 rounded border border-green-800 text-green-800 font-semibold text-center"
        >
          Sign Up
        </Link>
      </div>
    </div>
  );
}
