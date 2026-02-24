// src/pages/SignUp.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import DataService from "../../service/axios";
import logo from "../../../public/logo.png";

export default function SignUp() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const callApi = async () => {
    try {
      setLoading(true);
      setError("");

      console.log("Signup form data:", form);

      await DataService.post("auth/signup", form, {
        headers: { "Content-Type": "application/json" },
      });

      navigate("/signin");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || "Signup failed");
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
      {/* Left Side */}
      <div className="w-1/2 bg-green-900 text-white flex flex-col items-center justify-center px-8">
        <h1 className="text-4xl font-bold mb-4">Create Your Account</h1>
        <p className="text-lg text-green-100 text-center max-w-md">
          Join Dropbox to store, manage, and share your files securely.
        </p>
      </div>

      {/* Right Side */}
      <div className="w-1/2 bg-white flex flex-col items-center justify-center">
        <img src={logo} alt="Logo" className="w-14 h-14 mb-6" />

        <form
          onSubmit={handleSubmit}
          className="w-80 space-y-4 bg-white p-8 rounded shadow-md"
        >
          <h2 className="text-2xl font-bold text-center">Sign Up</h2>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <input
            type="text"
            placeholder="First Name"
            value={form.first_name}
            onChange={(e) =>
              setForm({ ...form, first_name: e.target.value })
            }
            className="w-full border p-2 rounded"
            required
          />

          <input
            type="text"
            placeholder="Last Name"
            value={form.last_name}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
            className="w-full border p-2 rounded"
            required
          />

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
            {loading ? "Signing up..." : "Sign Up"}
          </button>

          <p className="text-center text-sm">
            Already have an account?{" "}
            <Link to="/signin" className="text-green-800 font-semibold">
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
