import { useState } from "react";
import {
  UserRound,
  GraduationCap,
  Clock,
  CarFront,
  Bike,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

import { registerLearner, verifyOtp, resendOtp } from "../../api/authApi";

function LearnerRegistration() {
  const [formData, setFormData] = useState({
    fullName: "",
    mobile: "",
    email: "",
    password: "",
    course: "",
    transmission: "manual",
    preferredTime: "",
    pickupAddress: "",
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

    if (!formData.password || formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }

    if (!formData.course) {
      newErrors.course = "Please select a course.";
    }

    if (!formData.preferredTime) {
      newErrors.preferredTime = "Select your preferred time.";
    }

    if (!formData.pickupAddress.trim()) {
      newErrors.pickupAddress = "Pickup address is required.";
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
        password: formData.password,
        course_slug: formData.course,
        transmission: formData.transmission,
        preferred_time: formData.preferredTime,
        pickup_address: formData.pickupAddress.trim(),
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
      setApiMessage(res.message || "A new OTP has been printed in the server console.");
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
      password: "",
      course: "",
      transmission: "manual",
      preferredTime: "",
      pickupAddress: "",
      terms: false,
    });
  };

  // STEP 2: OTP VERIFICATION SCREEN
  if (step === "otp") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="w-full max-w-md border-slate-200 shadow-sm">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <ShieldCheck size={30} />
            </div>
            <CardTitle className="text-2xl">Verify Mobile Number</CardTitle>
            <CardDescription>
              Enter the 6-digit OTP printed in the server console for{" "}
              <span className="font-medium text-slate-800">+{registeredPhone}</span>.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setApiError("");
                }}
                className="text-center text-lg tracking-widest"
              />

              {apiError && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {apiError}
                </div>
              )}

              {apiMessage && (
                <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                  {apiMessage}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={handleResendOtp}
                className="w-full"
              >
                Resend OTP
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // STEP 3: SUCCESS SCREEN
  if (step === "done") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="w-full max-w-lg border-slate-200 shadow-sm">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
              <GraduationCap size={32} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Registration Verified!
            </h1>

            <p className="text-slate-600">
              Your account is verified and your course enrollment request has been saved.
              Our staff will review your enrollment and contact you.
            </p>

            <div className="rounded-lg bg-amber-50 border border-amber-200 p-4">
              <p className="font-semibold text-amber-800">
                Enrollment Status: Pending Approval
              </p>
              <p className="mt-1 text-sm text-amber-700">
                You will be notified once FirstGear staff approves your schedule.
              </p>
            </div>

            <Button
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={resetForm}
            >
              Register Another Learner
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // STEP 1: REGISTRATION FORM
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-3xl">

        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <CarFront size={30} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            FirstGear
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Driving School Management System
          </p>
        </div>

        {/* Form Card */}
        <Card className="border-slate-200 shadow-sm">

          <CardHeader className="border-b border-slate-100 p-6 sm:p-8">
            <CardTitle className="text-2xl">
              Learner Registration
            </CardTitle>

            <CardDescription>
              Fill in your details to create your account and start your driving journey.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-8">

              {/* Personal Information */}
              <section className="space-y-5">
                <div className="flex items-center gap-2">
                  <UserRound className="text-blue-600" size={20} />
                  <h2 className="font-semibold text-lg">
                    Personal Information
                  </h2>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>

                  <Input
                    id="fullName"
                    name="fullName"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleChange}
                  />

                  {errors.fullName && (
                    <p className="text-sm text-red-600">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mobile">Mobile Number *</Label>

                  <div className="flex gap-2">
                    <div className="flex items-center rounded-md border border-slate-200 bg-slate-100 px-3 text-sm">
                      +91
                    </div>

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
                          mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                        }));
                        if (errors.mobile) {
                          setErrors((prev) => ({ ...prev, mobile: "" }));
                        }
                        setApiError("");
                      }}
                    />
                  </div>

                  {errors.mobile && (
                    <p className="text-sm text-red-600">
                      {errors.mobile}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>

                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="example@email.com"
                    value={formData.email}
                    onChange={handleChange}
                  />

                  {errors.email && (
                    <p className="text-sm text-red-600">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password *</Label>

                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a password (min 6 characters)"
                      value={formData.password}
                      onChange={handleChange}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  {errors.password && (
                    <p className="text-sm text-red-600">
                      {errors.password}
                    </p>
                  )}
                </div>
              </section>

              <div className="border-t border-slate-100" />

              {/* Course Information */}
              <section className="space-y-5">
                <div className="flex items-center gap-2">
                  <GraduationCap className="text-blue-600" size={20} />
                  <h2 className="font-semibold text-lg">
                    Course Selection
                  </h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    {
                      value: "two-wheeler",
                      title: "Two-Wheeler",
                      price: "₹3,500",
                      icon: Bike,
                    },
                    {
                      value: "car-learner",
                      title: "Car Learner",
                      price: "₹7,500",
                      icon: CarFront,
                    },
                    {
                      value: "car-licence",
                      title: "Car + Licence",
                      price: "₹10,500",
                      icon: GraduationCap,
                    },
                    {
                      value: "refresher",
                      title: "Refresher",
                      price: "₹700 / lesson",
                      icon: UserRound,
                    },
                  ].map((course) => {
                    const Icon = course.icon;
                    const selected = formData.course === course.value;

                    return (
                      <button
                        key={course.value}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({
                            ...prev,
                            course: course.value,
                          }));
                          if (errors.course) {
                            setErrors((prev) => ({ ...prev, course: "" }));
                          }
                        }}
                        className={`rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
                            : "border-slate-200 hover:border-blue-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon size={22} className="text-blue-600" />

                          {selected && (
                            <span className="text-xs font-semibold text-blue-700">
                              Selected
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 font-semibold text-slate-900">
                          {course.title}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          {course.price}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {errors.course && (
                  <p className="text-sm text-red-600">
                    {errors.course}
                  </p>
                )}

                {["car-learner", "car-licence"].includes(formData.course) && (
                  <div className="space-y-3">
                    <Label>Preferred Transmission</Label>

                    <div className="flex gap-5">
                      {["manual", "automatic"].map((type) => (
                        <label
                          key={type}
                          className="flex items-center gap-2 text-sm"
                        >
                          <input
                            type="radio"
                            name="transmission"
                            value={type}
                            checked={formData.transmission === type}
                            onChange={handleChange}
                            className="accent-blue-600"
                          />
                          {type === "manual" ? "Manual" : "Automatic"}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <div className="border-t border-slate-100" />

              {/* Learning Preferences */}
              <section className="space-y-5">
                <div className="flex items-center gap-2">
                  <Clock className="text-blue-600" size={20} />
                  <h2 className="font-semibold text-lg">
                    Learning Preferences
                  </h2>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="preferredTime">
                    Preferred Time Slot *
                  </Label>

                  <select
                    id="preferredTime"
                    name="preferredTime"
                    value={formData.preferredTime}
                    onChange={handleChange}
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="">Select preferred time</option>
                    <option value="06:00-09:00">Morning (6 AM – 9 AM)</option>
                    <option value="09:00-12:00">Late Morning (9 AM – 12 PM)</option>
                    <option value="12:00-15:00">Afternoon (12 PM – 3 PM)</option>
                    <option value="15:00-18:00">Evening (3 PM – 6 PM)</option>
                    <option value="18:00-20:00">Night (6 PM – 8 PM)</option>
                  </select>

                  {errors.preferredTime && (
                    <p className="text-sm text-red-600">
                      {errors.preferredTime}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pickupAddress">
                    Pickup Address *
                  </Label>

                  <Textarea
                    id="pickupAddress"
                    name="pickupAddress"
                    placeholder="Enter your complete pickup address"
                    rows={3}
                    value={formData.pickupAddress}
                    onChange={handleChange}
                  />

                  {errors.pickupAddress && (
                    <p className="text-sm text-red-600">
                      {errors.pickupAddress}
                    </p>
                  )}
                </div>
              </section>

              <div className="border-t border-slate-100" />

              {/* Terms */}
              <div className="space-y-2">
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
                    I confirm that the information provided is correct
                    and agree to be contacted by FirstGear staff.
                  </Label>
                </div>

                {errors.terms && (
                  <p className="text-sm text-red-600">
                    {errors.terms}
                  </p>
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
                className="h-11 w-full bg-blue-600 text-base hover:bg-blue-700"
              >
                {loading ? "Submitting..." : "Submit Registration"}
              </Button>

              <p className="text-center text-xs text-slate-500">
                Your enrollment will be activated after mobile OTP verification and staff approval.
              </p>

            </form>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-slate-500">
          © 2026 FirstGear Driving School. All rights reserved.
        </p>

      </div>
    </div>
  );
}

export default LearnerRegistration;