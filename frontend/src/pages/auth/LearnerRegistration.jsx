import { useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  GraduationCap,
  CarFront,
  ShieldCheck,
  Eye,
  EyeOff,
  Phone,
  Mail,
  LockKeyhole,
  KeyRound,
  CheckCircle2,
  ArrowLeft,
  Calendar,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

import { registerLearner, verifyOtp, resendOtp } from "../../api/authApi";

function calculateAge(dobString) {
  if (!dobString) return null;
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

function BrandingPanel() {
  return (
    <div className="flex flex-col justify-between bg-sky-50 p-8 sm:p-12">
      <div>
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-3 text-white">
            <CarFront size={30} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">FirstGear</h1>
            <p className="text-sm text-slate-500">Driving School</p>
          </div>
        </div>

        {/* Welcome Content */}
        <div className="mt-12 md:mt-20">
          <span className="inline-block rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
            Your journey starts here
          </span>

          <h2 className="mt-6 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
            Learn to drive.
            <br />
            Drive with confidence.
          </h2>

          <p className="mt-5 max-w-md leading-7 text-slate-600">
            Manage your driving lessons, track your learning progress, and stay
            connected with your driving school — all in one place.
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
            <h3 className="font-semibold text-slate-800">Secure Access</h3>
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
  );
}

function LearnerRegistration() {
  const [formData, setFormData] = useState({
    fullName: "",
    mobile: "",
    email: "",
    dob: "",
    password: "",
    terms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState("form"); // "form" | "otp" | "done"
  const [otp, setOtp] = useState("");
  const [registeredPhone, setRegisteredPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [apiMessage, setApiMessage] = useState("");

  const userAge = calculateAge(formData.dob);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    setApiError("");
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    }

    if (!/^[6-9]\d{9}$/.test(formData.mobile)) {
      newErrors.mobile = "Enter a valid 10-digit Indian mobile number.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!formData.dob) {
      newErrors.dob = "Date of birth is required.";
    } else {
      const age = calculateAge(formData.dob);
      if (age === null || age < 16) {
        newErrors.dob =
          "You must be at least 16 years old (16+ for gearless scooters, 18+ for cars).";
      } else if (age > 100) {
        newErrors.dob = "Please enter a valid date of birth.";
      }
    }

    if (!formData.password || formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }

    if (!formData.terms) {
      newErrors.terms = "Please accept the terms.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setApiMessage("");

    if (!validateForm()) return;

    try {
      setLoading(true);
      const res = await registerLearner({
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.mobile,
        date_of_birth: formData.dob,
        password: formData.password,
      });

      setRegisteredPhone(res.data.user.phone);
      setApiMessage(
        res.message || "Enter the 6-digit OTP printed in the server console."
      );
      setStep("otp");
    } catch (err) {
      setApiError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setApiError("");
    setApiMessage("");

    if (otp.trim().length !== 6) {
      setApiError("Please enter the 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);
      const res = await verifyOtp(registeredPhone, otp.trim());
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      setStep("done");
    } catch (err) {
      setApiError(err.message || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setApiError("");
    setApiMessage("");

    try {
      setLoading(true);
      const res = await resendOtp(registeredPhone);
      setApiMessage(
        res.message || "A new OTP has been printed in the server console."
      );
    } catch (err) {
      setApiError(err.message || "Could not resend OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep("form");
    setOtp("");
    setRegisteredPhone("");
    setApiError("");
    setApiMessage("");
    setErrors({});
    setFormData({
      fullName: "",
      mobile: "",
      email: "",
      dob: "",
      password: "",
      terms: false,
    });
  };

  // STEP 2: OTP VERIFICATION SCREEN
  if (step === "otp") {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-8 flex items-center justify-center">
        <div className="w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div className="grid md:grid-cols-2">
            <BrandingPanel />

            <div className="flex items-center justify-center p-7 sm:p-12">
              <div className="w-full max-w-md">
                <div className="mb-8">
                  <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                    Mobile Verification
                  </p>
                  <h2 className="mt-3 text-3xl font-bold text-slate-900">
                    Verify Your Number
                  </h2>
                  <p className="mt-2 text-slate-500">
                    Enter the 6-digit OTP printed in the server console for{" "}
                    <span className="font-medium text-slate-800">
                      +{registeredPhone}
                    </span>
                    .
                  </p>
                </div>

                <form onSubmit={handleVerifyOtp} className="space-y-6">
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
                          setApiError("");
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-4 font-semibold tracking-widest text-slate-800 outline-none transition placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    {loading ? "Verifying..." : "Verify & Continue"}
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResendOtp}
                    className="w-full rounded-lg border border-slate-300 bg-white py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    Resend OTP
                  </button>

                  {apiError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {apiError}
                    </div>
                  )}

                  {apiMessage && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                      {apiMessage}
                    </div>
                  )}
                </form>

                <div className="mt-8 border-t border-slate-200 pt-6">
                  <p className="text-center text-sm text-slate-500">
                    Already verified?{" "}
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

  // STEP 3: SUCCESS SCREEN
  if (step === "done") {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-8 flex items-center justify-center">
        <div className="w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div className="grid md:grid-cols-2">
            <BrandingPanel />

            <div className="flex items-center justify-center p-7 sm:p-12">
              <div className="w-full max-w-md text-center space-y-5">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
                  <CheckCircle2 size={32} />
                </div>

                <div>
                  <p className="text-sm font-semibold uppercase tracking-wider text-green-600">
                    All Set
                  </p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">
                    Account Verified!
                  </h2>
                </div>

                <p className="text-slate-600">
                  Your account has been created and verified successfully. You
                  can now sign in and explore available courses.
                </p>

                <div className="space-y-3 pt-2">
                  <Link
                    to="/login"
                    className="block w-full rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700"
                  >
                    Go to Sign In
                  </Link>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="w-full rounded-lg border border-slate-300 bg-white py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Register Another Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STEP 1: REGISTRATION FORM
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
        <div className="grid md:grid-cols-2">
          <BrandingPanel />

          {/* RIGHT SIDE - REGISTRATION FORM */}
          <div className="flex items-center justify-center p-7 sm:p-12">
            <div className="w-full max-w-md">
              <div className="mb-8">
                <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                  New Account
                </p>

                <h2 className="mt-3 text-3xl font-bold text-slate-900">
                  Learner Registration
                </h2>

                <p className="mt-2 text-slate-500">
                  Create your account to start your driving journey with
                  FirstGear.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Full Name */}
                <div>
                  <Label
                    htmlFor="fullName"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Full Name *
                  </Label>
                  <div className="relative">
                    <UserRound
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <Input
                      id="fullName"
                      name="fullName"
                      placeholder="Enter your full name"
                      value={formData.fullName}
                      onChange={handleChange}
                      className={`h-11 rounded-lg border bg-white pl-10 pr-4 text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-100 ${
                        errors.fullName
                          ? "border-red-500"
                          : "border-slate-300 focus-visible:border-blue-600"
                      }`}
                    />
                  </div>
                  {errors.fullName && (
                    <p className="mt-1.5 text-sm text-red-600">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* Mobile Number */}
                <div>
                  <Label
                    htmlFor="mobile"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Mobile Number *
                  </Label>
                  <div className="flex gap-2">
                    <div className="flex items-center rounded-lg border border-slate-300 bg-slate-100 px-3 text-sm font-medium text-slate-600">
                      +91
                    </div>
                    <div className="relative flex-1">
                      <Phone
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <Input
                        id="mobile"
                        name="mobile"
                        type="tel"
                        maxLength={10}
                        placeholder="Enter 10-digit mobile number"
                        value={formData.mobile}
                        onChange={(e) => {
                          setFormData((prev) => ({
                            ...prev,
                            mobile: e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 10),
                          }));
                          if (errors.mobile) {
                            setErrors((prev) => ({ ...prev, mobile: "" }));
                          }
                          setApiError("");
                        }}
                        className={`h-11 rounded-lg border bg-white pl-10 pr-4 text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-100 ${
                          errors.mobile
                            ? "border-red-500"
                            : "border-slate-300 focus-visible:border-blue-600"
                        }`}
                      />
                    </div>
                  </div>
                  {errors.mobile && (
                    <p className="mt-1.5 text-sm text-red-600">
                      {errors.mobile}
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <Label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Email Address *
                  </Label>
                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="example@email.com"
                      value={formData.email}
                      onChange={handleChange}
                      className={`h-11 rounded-lg border bg-white pl-10 pr-4 text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-100 ${
                        errors.email
                          ? "border-red-500"
                          : "border-slate-300 focus-visible:border-blue-600"
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1.5 text-sm text-red-600">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Date of Birth */}
                <div>
                  <Label
                    htmlFor="dob"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Date of Birth *
                  </Label>
                  <div className="relative">
                    <Calendar
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <Input
                      id="dob"
                      name="dob"
                      type="date"
                      max={new Date().toISOString().split("T")[0]}
                      value={formData.dob}
                      onChange={handleChange}
                      className={`h-11 rounded-lg border bg-white pl-10 pr-4 text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-100 ${
                        errors.dob
                          ? "border-red-500"
                          : "border-slate-300 focus-visible:border-blue-600"
                      }`}
                    />
                  </div>
                  {errors.dob ? (
                    <p className="mt-1.5 text-sm text-red-600">{errors.dob}</p>
                  ) : (
                    userAge !== null &&
                    userAge >= 16 && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        Age: {userAge} years —{" "}
                        {userAge >= 18
                          ? "Eligible for two-wheelers & car courses."
                          : "Eligible for gearless two-wheeler (scooty) courses only."}
                      </p>
                    )
                  )}
                </div>

                {/* Password */}
                <div>
                  <Label
                    htmlFor="password"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Password *
                  </Label>
                  <div className="relative">
                    <LockKeyhole
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a password (min 6 characters)"
                      value={formData.password}
                      onChange={handleChange}
                      className={`h-11 rounded-lg border bg-white pl-10 pr-11 text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-100 ${
                        errors.password
                          ? "border-red-500"
                          : "border-slate-300 focus-visible:border-blue-600"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1.5 text-sm text-red-600">
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Terms */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="terms"
                      checked={formData.terms}
                      onCheckedChange={(checked) => {
                        setFormData((prev) => ({
                          ...prev,
                          terms: checked === true,
                        }));
                        if (errors.terms) {
                          setErrors((prev) => ({ ...prev, terms: "" }));
                        }
                      }}
                    />
                    <Label
                      htmlFor="terms"
                      className="text-sm font-normal leading-5 text-slate-600"
                    >
                      I confirm that the information provided is correct and
                      agree to be contacted by FirstGear staff.
                    </Label>
                  </div>
                  {errors.terms && (
                    <p className="text-sm text-red-600">{errors.terms}</p>
                  )}
                </div>

                {apiError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {apiError}
                  </div>
                )}

                {/* Submit */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-11 w-full rounded-lg bg-blue-600 text-base font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  {loading ? "Creating Account..." : "Create Account"}
                </Button>

                <p className="text-center text-xs text-slate-500">
                  Your account will be activated after mobile OTP verification.
                </p>
              </form>

              {/* FOOTER */}
              <div className="mt-8 border-t border-slate-200 pt-6">
                <p className="text-center text-sm text-slate-500">
                  Already have an account?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    Sign In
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

export default LearnerRegistration;