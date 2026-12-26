import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Phone,
  CarFront,
  ShieldCheck,
  GraduationCap,
  KeyRound,
  ArrowLeft,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: Enter Phone, 2: Enter OTP & New Password
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError("");
    setMessage("");

    if (!phone.trim()) {
      setError("Please enter your registered mobile number.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to send OTP.");
      } else {
        setMessage(data.message || "OTP printed in the server console.");
        setStep(2);
        setCooldown(60);
      }
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!otp.trim() || otp.trim().length !== 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.trim(),
          otp: otp.trim(),
          new_password: newPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to reset password.");
      } else {
        setMessage("Password reset successfully! Redirecting to login...");
        setTimeout(() => navigate("/login"), 1800);
      }
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
        <div className="grid md:grid-cols-2">
          {/* LEFT SIDE - BRANDING */}
          <div className="flex flex-col justify-between bg-sky-50 p-8 sm:p-12">
            <div>
              {/* Logo */}
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-600 p-3 text-white">
                  <CarFront size={30} />
                </div>

                <div>
                  <h1 className="text-2xl font-bold text-slate-900">
                    FirstGear
                  </h1>
                  <p className="text-sm text-slate-500">Driving School</p>
                </div>
              </div>

              {/* Welcome Content */}
              <div className="mt-16 sm:mt-24">
                <span className="inline-block rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
                  Your journey starts here
                </span>

                <h2 className="mt-6 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
                  Learn to drive.
                  <br />
                  Drive with confidence.
                </h2>

                <p className="mt-5 max-w-md leading-7 text-slate-600">
                  Manage your driving lessons, track your learning progress, and
                  stay connected with your driving school — all in one place.
                </p>
              </div>
            </div>

            {/* Feature Highlights */}
            <div className="mt-12 space-y-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white p-3 text-blue-600 shadow-sm">
                  <GraduationCap size={22} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">
                    Track Your Learning
                  </h3>
                  <p className="text-sm text-slate-500">
                    Monitor your driving progress.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white p-3 text-blue-600 shadow-sm">
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">
                    Secure Access
                  </h3>
                  <p className="text-sm text-slate-500">
                    Access based on your assigned role.
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-12 text-xs text-slate-500">
              © 2026 FirstGear Driving School. All rights reserved.
            </p>
          </div>

          {/* RIGHT SIDE - FORGOT / RESET PASSWORD FORM */}
          <div className="flex items-center justify-center p-7 sm:p-12">
            <div className="w-full max-w-md">
              <div className="mb-8">
                <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                  Account Recovery
                </p>

                <h2 className="mt-3 text-3xl font-bold text-slate-900">
                  {step === 1 ? "Forgot Password?" : "Reset Password"}
                </h2>

                <p className="mt-2 text-slate-500">
                  {step === 1
                    ? "Enter your registered mobile number to receive an OTP."
                    : `Enter the 6-digit OTP sent for +91 ${phone}.`}
                </p>
              </div>

              {step === 1 ? (
                <form onSubmit={handleRequestOtp} className="space-y-6">
                  {/* MOBILE NUMBER FIELD */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Mobile Number
                    </label>

                    <div className="flex gap-2">
                      <div className="flex items-center rounded-lg border border-slate-300 bg-slate-100 px-3 text-sm font-medium text-slate-600">
                        +91
                      </div>

                      <div className="relative flex-1">
                        <Phone
                          size={19}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          type="tel"
                          maxLength={10}
                          placeholder="Enter 10-digit mobile number"
                          value={phone}
                          onChange={(e) => {
                            setPhone(
                              e.target.value.replace(/\D/g, "").slice(0, 10)
                            );
                            setError("");
                            setMessage("");
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-4 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* SEND OTP BUTTON */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    {loading ? "Sending OTP..." : "Send OTP"}
                  </button>

                  {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {error}
                    </div>
                  )}

                  {message && (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                      {message}
                    </div>
                  )}
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-5">
                  {/* OTP FIELD */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      OTP Code
                    </label>

                    <div className="relative">
                      <KeyRound
                        size={19}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit OTP"
                        value={otp}
                        onChange={(e) => {
                          setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                          setError("");
                          setMessage("");
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-4 font-semibold tracking-widest text-slate-800 outline-none transition placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        required
                      />
                    </div>
                  </div>

                  {/* NEW PASSWORD FIELD */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      New Password
                    </label>

                    <div className="relative">
                      <LockKeyhole
                        size={19}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type={showNewPassword ? "text" : "password"}
                        placeholder="At least 6 characters"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          setError("");
                          setMessage("");
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-12 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        required
                      />

                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600"
                        aria-label={
                          showNewPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showNewPassword ? (
                          <EyeOff size={19} />
                        ) : (
                          <Eye size={19} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* CONFIRM PASSWORD FIELD */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Confirm New Password
                    </label>

                    <div className="relative">
                      <LockKeyhole
                        size={19}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setError("");
                          setMessage("");
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-12 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        required
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600"
                        aria-label={
                          showConfirmPassword
                            ? "Hide password"
                            : "Show password"
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={19} />
                        ) : (
                          <Eye size={19} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* RESET PASSWORD BUTTON */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    {loading ? "Resetting Password..." : "Reset Password"}
                  </button>

                  {/* CHANGE PHONE & RESEND OTP */}
                  <div className="flex items-center justify-between text-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        setOtp("");
                        setNewPassword("");
                        setConfirmPassword("");
                        setError("");
                        setMessage("");
                      }}
                      className="text-slate-600 transition hover:text-blue-600 hover:underline"
                    >
                      Change number
                    </button>

                    <button
                      type="button"
                      disabled={cooldown > 0 || loading}
                      onClick={() => handleRequestOtp()}
                      className="font-medium text-blue-600 transition hover:underline disabled:text-slate-400 disabled:no-underline"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                    </button>
                  </div>

                  {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {error}
                    </div>
                  )}

                  {message && (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                      {message}
                    </div>
                  )}
                </form>
              )}

              {/* FOOTER */}
              <div className="mt-8 border-t border-slate-200 pt-6">
                <p className="text-center text-sm text-slate-500">
                  Remember your password?{" "}
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                  >
                    <ArrowLeft size={14} />
                    Back to Sign In
                  </Link>
                </p>

                <p className="mt-2 text-center text-xs text-slate-400">
                  Admin · Staff · Instructor · Learner
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;