import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import DataService from "../../service/axios";
import logo from "../../../public/logo.png";

export default function SignIn() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const callApi = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await DataService.post("/auth/login", form);

      const userData = response.data;
      // After successful login, register the device
      
try {
    await DataService.post("/devices/register", {
        UserId: userData.user_id,
        DeviceName: navigator.platform, // e.g., "Win32"
        DeviceType: /Mobi|Android/i.test(navigator.userAgent) ? "Mobile" : "Desktop",
        UserAgent: navigator.userAgent,
        IPAddress: "0.0.0.0" // Ideally, let the backend handle IP extraction
    });
} catch (devErr) {
    console.error("Device registration failed", devErr);
}

      localStorage.setItem(
        "user",
        JSON.stringify({
          user_id: userData.user_id,
          first_name: userData.first_name,
          last_name: userData.last_name,
          email: userData.email,
        })
      );

      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Signin failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    callApi();
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row relative">
      
      {/* Top Left Logo */}
      <img
        src={logo}
        alt="Logo"
        className="w-14 h-14 md:w-18 md:h-18 absolute top-4 left-4"
      />

      {/* Left Side */}
      <div className="w-full md:w-1/2 bg-green-900 text-white flex flex-col items-center justify-center px-6 md:px-8 py-16 md:py-0 text-center md:text-left">
        <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold mb-4 leading-tight">
          All your files <br className="hidden md:block" /> always with you
        </h1>
        <p className="text-lg sm:text-xl md:text-2xl text-green-100 max-w-md">
          Sign in to access your account
        </p>
      </div>

      {/* Right Side */}
      <div className="w-full md:w-1/2 bg-white flex flex-col items-center justify-center py-12 md:py-0 px-4">
        
        {/* Logo */}
        <img
          src={logo}
          alt="Logo"
          className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 border-2 border-green-800 mb-6"
        />

        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md space-y-4 bg-white p-6 md:p-8 rounded shadow-md"
        >
          <h2 className="text-xl md:text-2xl font-bold text-center">
            Sign In
          </h2>

          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}

          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full border p-2 rounded"
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full border p-2 rounded"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-800 text-white py-2 rounded font-semibold disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <p className="text-center text-sm">
            Don’t have an account?{" "}
            <Link to="/signup" className="text-green-800 font-semibold">
              Sign Up
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}