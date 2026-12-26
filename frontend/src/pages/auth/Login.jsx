import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Phone,
  CarFront,
  ShieldCheck,
  GraduationCap,
} from "lucide-react";
import { loginUser } from "../../api/authApi";

function Login() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();


  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!phone.trim()) {
      newErrors.phone = "Mobile number is required";
    } else if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      newErrors.phone = "Please enter a valid 10-digit Indian mobile number";
    }
    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 6) {
      newErrors.password = "Password must contain at least 6 characters";
    }

    setErrors(newErrors);
    setMessage("");
    setErrorMsg("");

    if (Object.keys(newErrors).length > 0) return;

    try {
      setLoading(true);
      const res = await loginUser(phone.trim(), password);

      const { token, user } = res.data;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      navigate(getDashboardPath(user.role), { replace: true });

      setMessage(res.message || `Welcome back, ${user.full_name}!`);
      // TODO: redirect based on user.role (Admin / Staff / Instructor / Learner)
    } catch (err) {
      if (err.status === 403 && err.data?.requires_verification) {
        setErrorMsg("Please verify your mobile number using the OTP first.");
        // TODO: route to OTP screen with err.data.phone
      } else {
        setErrorMsg(err.message);
      }
    } finally {
      setLoading(false);
    }
    useEffect(() => {
      const token = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");
      if (token && storedUser) {
        const user = JSON.parse(storedUser);
        navigate(getDashboardPath(user.role), { replace: true });
      }
    }, [navigate]);
  };



    const getDashboardPath = (role) => {
    const normalizedRole = role?.toLowerCase();
    if (normalizedRole === "admin" || normalizedRole === "staff") {
      return "/admin/dashboard";
    }
    if (normalizedRole === "instructor") {
      return "/instructor/dashboard";
    }
    return "/learner/dashboard";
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
                  <p className="text-sm text-slate-500">
                    Driving School
                  </p>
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
                  Manage your driving lessons, track your learning progress,
                  and stay connected with your driving school — all in one place.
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

          {/* RIGHT SIDE - LOGIN FORM */}
          <div className="flex items-center justify-center p-7 sm:p-12">

            <div className="w-full max-w-md">

              <div className="mb-8">

                <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                  Account Login
                </p>

                <h2 className="mt-3 text-3xl font-bold text-slate-900">
                  Welcome Back!
                </h2>

                <p className="mt-2 text-slate-500">
                  Please enter your details to sign in.
                </p>

              </div>

              <form onSubmit={handleSubmit} className="space-y-6">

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
                          setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                          setErrors((prev) => ({ ...prev, phone: "" }));
                          setMessage("");
                          setErrorMsg("");
                        }}
                        className={`w-full rounded-lg border bg-white py-3 pl-11 pr-4 text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-blue-100 ${
                          errors.phone
                            ? "border-red-500"
                            : "border-slate-300 focus:border-blue-600"
                        }`}
                      />

                    </div>
                  </div>

                  {errors.phone && (
                    <p className="mt-2 text-sm text-red-600">
                      {errors.phone}
                    </p>
                  )}

                </div>

                {/* PASSWORD FIELD */}
                <div>

                  <div className="mb-2 flex items-center justify-between">
                    <label className="block text-sm font-semibold text-slate-700">
                      Password
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-sm font-medium text-blue-600 hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <div className="relative">

                    <LockKeyhole
                      size={19}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrors((prev) => ({ ...prev, password: "" }));
                        setMessage("");
                        setErrorMsg("");
                      }}
                      className={`w-full rounded-lg border bg-white py-3 pl-11 pr-12 text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-blue-100 ${
                        errors.password
                          ? "border-red-500"
                          : "border-slate-300 focus:border-blue-600"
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
                      {showPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>

                  </div>

                  {errors.password && (
                    <p className="mt-2 text-sm text-red-600">
                      {errors.password}
                    </p>
                  )}

                </div>

                {/* LOGIN BUTTON */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {loading ? "Signing In..." : "Sign In"}
                </button>

                {errorMsg && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {errorMsg}
                  </div>
                )}

                {message && (
                  <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                    {message}
                  </div>
                )}

              </form>

              {/* FOOTER */}
              <div className="mt-8 border-t border-slate-200 pt-6">

                <p className="text-center text-sm text-slate-600">
                  Don&apos;t have an account?{" "}
                  <Link
                    to="/register"
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    Register
                  </Link>
                </p>

                <p className="mt-3 text-center text-xs text-slate-400">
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

export default Login;