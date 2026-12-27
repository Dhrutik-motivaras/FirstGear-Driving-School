
import { Link } from "react-router-dom";
import {
  CarFront,
  Bike,
  GraduationCap,
  ShieldCheck,
  CalendarDays,
  Clock,
  Users,
  CheckCircle2,
  ArrowRight,
  Phone,
  MapPin,
  Mail,
  Menu,
  Star,
  ClipboardCheck,
  UserCheck,
  Award,
} from "lucide-react";

function LandingPage() {
  const courses = [
    {
      title: "Two Wheeler Training",
      subtitle: "Learn to ride with confidence.",
      description:
        "Build your riding skills with practical training and guidance from experienced instructors.",
      icon: Bike,
      features: [
        "Basic riding techniques",
        "Road safety awareness",
        "Practical riding sessions",
      ],
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Four Wheeler Training",
      subtitle: "Your journey towards driving starts here.",
      description:
        "Learn car driving from the basics, including vehicle control and real-road driving skills.",
      icon: CarFront,
      features: [
        "Vehicle control fundamentals",
        "Parking and reversing",
        "Practical driving sessions",
      ],
      color: "bg-sky-50 text-sky-600",
    },
  ];

  const benefits = [
    {
      icon: Users,
      title: "Experienced Instructors",
      description:
        "Learn with instructor guidance and structured driving sessions.",
    },
    {
      icon: CalendarDays,
      title: "Easy Lesson Scheduling",
      description:
        "Manage your driving lesson schedule through one platform.",
    },
    {
      icon: ShieldCheck,
      title: "Safety First",
      description:
        "Understand traffic rules and develop safe driving habits.",
    },
    {
      icon: GraduationCap,
      title: "Track Your Progress",
      description:
        "Keep track of your lessons and learning progress.",
    },
  ];

  const steps = [
    {
      number: "01",
      icon: ClipboardCheck,
      title: "Register Your Details",
      description:
        "Submit your basic information and choose your driving interest.",
    },
    {
      number: "02",
      icon: Phone,
      title: "Verify Your Mobile",
      description:
        "Verify your mobile number using the OTP verification process.",
    },
    {
      number: "03",
      icon: UserCheck,
      title: "Staff Confirmation",
      description:
        "Our staff reviews your registration and helps you get started.",
    },
    {
      number: "04",
      icon: CarFront,
      title: "Start Learning",
      description:
        "Once approved, manage your lessons and begin your driving journey.",
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-800">

      {/* NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">

          {/* LOGO */}
          <Link to="/" className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2.5 text-white">
              <CarFront size={28} />
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">
                FirstGear
              </h1>
              <p className="text-xs text-slate-500">
                Driving School
              </p>
            </div>
          </Link>

          {/* NAVIGATION */}
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#home" className="text-sm font-medium hover:text-blue-600">
              Home
            </a>
            <a href="#about" className="text-sm font-medium hover:text-blue-600">
              About Us
            </a>
            <a href="#courses" className="text-sm font-medium hover:text-blue-600">
              Courses
            </a>
            <a href="#benefits" className="text-sm font-medium hover:text-blue-600">
              Why FirstGear
            </a>
            <a href="#contact" className="text-sm font-medium hover:text-blue-600">
              Contact
            </a>
          </nav>

          {/* AUTH BUTTONS */}
          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/login"
              className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Sign In
            </Link>

            <Link
              to="/register"
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              Get Started
            </Link>
          </div>

          {/* MOBILE MENU ICON */}
          <button
            type="button"
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            aria-label="Navigation menu"
            onClick={() =>
              document.getElementById("mobile-menu")?.classList.toggle("hidden")
            }
          >
            <Menu size={25} />
          </button>
        </div>

        {/* MOBILE NAVIGATION */}
        <div
          id="mobile-menu"
          className="hidden border-t border-slate-200 bg-white px-5 py-5 md:hidden"
        >
          <nav className="flex flex-col gap-4">
            <a href="#home" className="text-sm font-medium">Home</a>
            <a href="#about" className="text-sm font-medium">About Us</a>
            <a href="#courses" className="text-sm font-medium">Courses</a>
            <a href="#benefits" className="text-sm font-medium">Why FirstGear</a>
            <a href="#contact" className="text-sm font-medium">Contact</a>

            <Link
              to="/login"
              className="rounded-lg border border-slate-300 py-2.5 text-center text-sm font-semibold"
            >
              Sign In
            </Link>

            <Link
              to="/register"
              className="rounded-lg bg-blue-600 py-2.5 text-center text-sm font-semibold text-white"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* HERO SECTION */}
      <section id="home" className="overflow-hidden bg-sky-50">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">

          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
              <Star size={16} />
              Your journey starts here
            </div>

            <h1 className="text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Learn to Drive.
              <span className="block text-blue-600">
                Drive with Confidence.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600">
              Start your driving journey with FirstGear. Get professional
              guidance, structured lessons, and a smarter way to learn
              two-wheeler and four-wheeler driving.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-md transition hover:bg-blue-700"
              >
                Start Your Journey
                <ArrowRight size={19} />
              </Link>

              <a
                href="#courses"
                className="rounded-lg border border-slate-300 bg-white px-6 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Explore Courses
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-blue-600" />
                Structured Lessons
              </div>

              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-blue-600" />
                Safety Focused
              </div>
            </div>
          </div>

          {/* HERO VISUAL */}
          <div className="relative">
            <div className="absolute -right-8 -top-8 h-48 w-48 rounded-full bg-blue-200/50 blur-3xl" />

            <div className="relative overflow-hidden rounded-3xl border border-blue-100 bg-white p-5 shadow-xl sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    Welcome to FirstGear
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-slate-900">
                    Your Driving Journey
                  </h2>
                </div>

                <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                  <GraduationCap size={28} />
                </div>
              </div>

              <div className="my-8 grid grid-cols-2 gap-4">

                <div className="rounded-2xl bg-sky-50 p-5">
                  <Bike size={35} className="text-blue-600" />
                  <h3 className="mt-4 font-bold text-slate-900">
                    Two Wheeler
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Learn to ride safely.
                  </p>
                </div>

                <div className="rounded-2xl bg-blue-50 p-5">
                  <CarFront size={35} className="text-blue-600" />
                  <h3 className="mt-4 font-bold text-slate-900">
                    Four Wheeler
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Master car driving.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 p-6 text-white">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={28} className="text-blue-400" />
                  <div>
                    <h3 className="font-semibold">
                      Safety Comes First
                    </h3>
                    <p className="mt-1 text-sm text-slate-300">
                      Learn the right skills for safer roads.
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-5 text-center text-xs text-slate-400">
                Learn • Practice • Progress
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-semibold uppercase tracking-widest text-blue-600">
              About FirstGear
            </p>

            <h2 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
              A Smarter Way to Learn Driving
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              FirstGear is a driving school management platform designed
              to make the learning experience easier and more organized.
              From registration and course selection to lesson scheduling
              and progress tracking, everything comes together in one place.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">

            <div className="rounded-2xl border border-slate-200 p-7 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mb-5 inline-flex rounded-xl bg-blue-50 p-3 text-blue-600">
                <CalendarDays size={27} />
              </div>
              <h3 className="text-lg font-bold">Organized Learning</h3>
              <p className="mt-3 text-sm leading-7 text-slate-500">
                Manage registration, courses, and driving lessons
                through a structured process.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-7 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mb-5 inline-flex rounded-xl bg-blue-50 p-3 text-blue-600">
                <Users size={27} />
              </div>
              <h3 className="text-lg font-bold">Instructor Guidance</h3>
              <p className="mt-3 text-sm leading-7 text-slate-500">
                Connect learners with instructors for guided
                practical driving sessions.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-7 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mb-5 inline-flex rounded-xl bg-blue-50 p-3 text-blue-600">
                <Award size={27} />
              </div>
              <h3 className="text-lg font-bold">Learning Progress</h3>
              <p className="mt-3 text-sm leading-7 text-slate-500">
                Keep track of lesson completion and your
                driving learning journey.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* COURSES SECTION */}
      <section id="courses" className="bg-slate-50 px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">

          <div className="text-center">
            <p className="font-semibold uppercase tracking-widest text-blue-600">
              Our Courses
            </p>

            <h2 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
              Choose Your Driving Course
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-slate-600">
              Whether you want to learn two-wheeler or four-wheeler
              driving, FirstGear helps you take the next step.
            </p>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-2">
            {courses.map((course) => {
              const Icon = course.icon;

              return (
                <div
                  key={course.title}
                  className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className={`inline-flex rounded-xl p-4 ${course.color}`}>
                    <Icon size={32} />
                  </div>

                  <h3 className="mt-6 text-2xl font-bold text-slate-900">
                    {course.title}
                  </h3>

                  <p className="mt-2 font-medium text-blue-600">
                    {course.subtitle}
                  </p>

                  <p className="mt-4 leading-7 text-slate-500">
                    {course.description}
                  </p>

                  <div className="mt-6 space-y-3">
                    {course.features.map((feature) => (
                      <div
                        key={feature}
                        className="flex items-center gap-3 text-sm text-slate-600"
                      >
                        <CheckCircle2
                          size={18}
                          className="shrink-0 text-blue-600"
                        />
                        {feature}
                      </div>
                    ))}
                  </div>

                  <Link
                    to="/register"
                    className="mt-8 inline-flex items-center gap-2 font-semibold text-blue-600 hover:text-blue-700"
                  >
                    Register Now
                    <ArrowRight size={18} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section id="benefits" className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">

          <div className="text-center">
            <p className="font-semibold uppercase tracking-widest text-blue-600">
              Why Choose Us
            </p>

            <h2 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
              Everything You Need to Learn
            </h2>
          </div>

          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;

              return (
                <div key={benefit.title} className="text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                    <Icon size={30} />
                  </div>

                  <h3 className="mt-5 font-bold text-slate-900">
                    {benefit.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-sky-50 px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">

          <div className="text-center">
            <p className="font-semibold uppercase tracking-widest text-blue-600">
              Getting Started
            </p>

            <h2 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
              Start Your Journey in 4 Steps
            </h2>

            <p className="mt-4 text-slate-600">
              A simple process to get started with FirstGear.
            </p>
          </div>

          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="rounded-2xl border border-blue-100 bg-white p-7 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-bold text-blue-200">
                      {step.number}
                    </span>

                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                      <Icon size={25} />
                    </div>
                  </div>

                  <h3 className="mt-6 font-bold text-slate-900">
                    {step.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-blue-600 px-7 py-14 text-center text-white shadow-xl sm:px-14">

          <h2 className="text-3xl font-bold sm:text-4xl">
            Ready to Start Your Driving Journey?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
            Take the first step towards becoming a confident driver.
            Register with FirstGear and let your learning journey begin.
          </p>

          <Link
            to="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-7 py-3.5 font-semibold text-blue-700 transition hover:bg-blue-50"
          >
            Register Now
            <ArrowRight size={19} />
          </Link>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="bg-slate-50 px-5 py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">

          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-900">
              Get in Touch
            </h2>

            <p className="mt-3 text-slate-500">
              Have questions? Connect with our driving school team.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">

            <div className="rounded-xl bg-white p-6 text-center shadow-sm">
              <Phone className="mx-auto text-blue-600" size={26} />
              <h3 className="mt-3 font-semibold">Call Us</h3>
              <p className="mt-2 text-sm text-slate-500">
                Contact details coming soon
              </p>
            </div>

            <div className="rounded-xl bg-white p-6 text-center shadow-sm">
              <Mail className="mx-auto text-blue-600" size={26} />
              <h3 className="mt-3 font-semibold">Email Us</h3>
              <p className="mt-2 text-sm text-slate-500">
                Email details coming soon
              </p>
            </div>

            <div className="rounded-xl bg-white p-6 text-center shadow-sm">
              <MapPin className="mx-auto text-blue-600" size={26} />
              <h3 className="mt-3 font-semibold">Our Location</h3>
              <p className="mt-2 text-sm text-slate-500">
                Driving school address coming soon
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-900 px-5 py-10 text-white lg:px-8">
        <div className="mx-auto max-w-7xl">

          <div className="flex flex-col justify-between gap-8 md:flex-row">

            <div>
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-600 p-2.5">
                  <CarFront size={25} />
                </div>

                <div>
                  <h2 className="text-xl font-bold">FirstGear</h2>
                  <p className="text-xs text-slate-400">
                    Driving School
                  </p>
                </div>
              </div>

              <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">
                Your trusted platform for organized driving lessons
                and a confident driving journey.
              </p>
            </div>

            <div>
              <h3 className="font-semibold">Quick Links</h3>

              <div className="mt-4 flex flex-col gap-3 text-sm text-slate-400">
                <a href="#home" className="hover:text-white">Home</a>
                <a href="#about" className="hover:text-white">About Us</a>
                <a href="#courses" className="hover:text-white">Courses</a>
                <Link to="/login" className="hover:text-white">Sign In</Link>
                <Link to="/register" className="hover:text-white">Register</Link>
              </div>
            </div>

          </div>

          <div className="mt-10 border-t border-slate-700 pt-6 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} FirstGear Driving School.
            All rights reserved.
          </div>

        </div>
      </footer>

    </div>
  );
}

export default LandingPage;
