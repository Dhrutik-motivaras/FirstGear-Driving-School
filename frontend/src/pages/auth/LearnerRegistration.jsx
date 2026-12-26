
import { useState } from "react";
import {
  UserRound,
  Phone,
  MapPin,
  GraduationCap,
  Clock,
  CarFront,
  Bike,
  ArrowLeft,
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

function LearnerRegistration() {
  const [formData, setFormData] = useState({
    fullName: "",
    mobile: "",
    email: "",
    course: "",
    transmission: "manual",
    preferredTime: "",
    pickupAddress: "",
    terms: false,
  });

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    }

    if (!/^[6-9]\d{9}$/.test(formData.mobile)) {
      newErrors.mobile = "Enter a valid 10-digit Indian mobile number.";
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

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Frontend demonstration only.
    // Backend API integration will be added later.

    console.log("Learner enquiry:", formData);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="w-full max-w-lg border-slate-200 shadow-sm">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
              <GraduationCap size={32} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Enquiry Submitted!
            </h1>

            <p className="text-slate-600">
              Your registration details have been submitted successfully.
              Our staff will review your enquiry and contact you.
            </p>

            <div className="rounded-lg bg-amber-50 border border-amber-200 p-4">
              <p className="font-semibold text-amber-800">
                Application Status: Pending Approval
              </p>
              <p className="mt-1 text-sm text-amber-700">
                Your learner account will be activated after staff approval.
              </p>
            </div>

            <Button
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                setSubmitted(false);
                setFormData({
                  fullName: "",
                  mobile: "",
                  email: "",
                  course: "",
                  transmission: "manual",
                  preferredTime: "",
                  pickupAddress: "",
                  terms: false,
                });
              }}
            >
              Submit Another Enquiry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
              Fill in your details to start your driving journey.
              Our team will review your enquiry.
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
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                        }))
                      }
                    />
                  </div>

                  {errors.mobile && (
                    <p className="text-sm text-red-600">
                      {errors.mobile}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">
                    Email Address (Optional)
                  </Label>

                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="example@email.com"
                    value={formData.email}
                    onChange={handleChange}
                  />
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
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            course: course.value,
                          }))
                        }
                        className={`rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
                            : "border-slate-200 hover:border-blue-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon
                            size={22}
                            className="text-blue-600"
                          />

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
                    onCheckedChange={(checked) =>
                      setFormData((prev) => ({
                        ...prev,
                        terms: checked === true,
                      }))
                    }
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

              {/* Submit */}
              <Button
                type="submit"
                className="h-11 w-full bg-blue-600 text-base hover:bg-blue-700"
              >
                Submit Registration
              </Button>

              <p className="text-center text-xs text-slate-500">
                Your account will be activated only after staff approval.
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
