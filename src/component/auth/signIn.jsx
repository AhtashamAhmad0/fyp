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

      // Make login request
      const response = await DataService.post("/auth/login", form);

      // Save user info in localStorage
      const userData = response.data; // backend should return user info
      localStorage.setItem(
        "user",
        JSON.stringify({
          user_id: userData.user_id,
          first_name: userData.first_name,
          last_name: userData.last_name,
          email: userData.email,
        })
      );

      // Navigate to dashboard or account page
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
    <div className="min-h-screen flex relative">
      {/* Top Left Logo */}
      <img
        src={logo}
        alt="Logo"
        className="w-10 h-10 absolute top-4 left-4"
      />

      {/* Left Side */}
      <div className="w-1/2 bg-green-900 text-white flex flex-col items-center justify-center px-8">
        <h1 className="text-4xl font-bold mb-4">Welcome Back</h1>
        <p className="text-lg text-green-100 text-center max-w-md">
          Access your files anytime, anywhere. Secure. Fast. Reliable.
        </p>
      </div>

      {/* Right Side */}
      <div className="w-1/2 bg-white flex flex-col items-center justify-center">
        {/* Logo */}
        <img src={logo} alt="Logo" className="w-14 h-14 mb-6" />

        <form
          onSubmit={handleSubmit}
          className="w-80 space-y-4 bg-white p-8 rounded shadow-md"
        >
          <h2 className="text-2xl font-bold text-center">Sign In</h2>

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
