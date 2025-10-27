import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import ThemeToggle from "./ThemeToggle";

const Login = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isRegister = mode === "register";
  const baseApiUrl =
    api.defaults.baseURL?.replace(/\/+$/, "") || "http://localhost:5000";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister
        ? { name, email, password }
        : { email, password };
      const response = await api.post(endpoint, payload);

      localStorage.setItem("token", response.data.token);
      navigate("/dashboard");
    } catch (err) {
      const message =
        err.response?.data?.message || "Unable to complete the request.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleFacebookLogin = () => {
    window.location.href = `${baseApiUrl}/auth/facebook`;
  };

  const toggleMode = () => {
    setMode(isRegister ? "login" : "register");
    setError("");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-12">
      <div className="pointer-events-none absolute inset-0 bg-gradient-radial opacity-80"></div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-sky-200/40 via-transparent to-indigo-200/20 dark:from-sky-900/30 dark:via-slate-950 dark:to-indigo-900/30" />
      <div className="absolute right-6 top-6 z-10">
        <ThemeToggle />
      </div>
      <div className="relative z-10 grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-slate-200/70 bg-white/80 shadow-glow backdrop-blur dark:border-slate-800/70 dark:bg-slate-900/80">
        <div className="hidden flex-col justify-between border-r border-slate-200/70 bg-gradient-to-br from-sky-600 via-sky-700 to-blue-900 p-10 text-white dark:border-slate-800/70 dark:from-sky-700 dark:via-slate-900 dark:to-slate-950 lg:flex">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em]">
              Facebook Scheduler
            </span>
            <h2 className="mt-6 text-4xl font-bold leading-tight">
              Plan, preview, and publish posts without leaving your dashboard.
            </h2>
            <p className="mt-4 text-base text-white/80">
              Manage multiple Facebook pages, collaborate with your team, and
              automate your social presence with confidence.
            </p>
          </div>
          <div>
            <p className="text-sm text-white/60">
              Tip: You can start with a local account and connect Facebook at
              any time.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-8 p-8 lg:p-12">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-slate-900 dark:text-slate-100">
              {isRegister ? "Create your workspace" : "Welcome back"}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isRegister
                ? "Set up your credentials, then connect your Facebook pages inside the dashboard."
                : "Log in with your credentials or continue with Facebook to get started."}
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-800/60 dark:bg-red-900/30 dark:text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div className="space-y-2">
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-slate-600 dark:text-slate-300"
                >
                  Full name
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 dark:border-slate-700 dark:bg-slate-900/60 dark:focus:border-sky-500"
                  placeholder="Alex Morgan"
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-600 dark:text-slate-300"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 dark:border-slate-700 dark:bg-slate-900/60 dark:focus:border-sky-500"
                placeholder="you@brand.com"
                required
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-600 dark:text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 pr-12 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 dark:border-slate-700 dark:bg-slate-900/60 dark:focus:border-sky-500"
                  placeholder={
                    isRegister ? "At least 8 characters" : "Enter your password"
                  }
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-3 flex items-center text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : isRegister
                ? "Create account"
                : "Log in"}
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-3 text-slate-400 dark:bg-slate-900 dark:text-slate-500">
                or
              </span>
            </div>
          </div>

          <button
            onClick={handleFacebookLogin}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:shadow dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
          >
            <span className="text-xl">📘</span>
            Continue with Facebook
          </button>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            {isRegister ? "Already have an account?" : "New here?"}{" "}
            <button
              type="button"
              onClick={toggleMode}
              className="font-semibold text-sky-600 hover:underline dark:text-sky-400"
            >
              {isRegister ? "Log in" : "Create one"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
