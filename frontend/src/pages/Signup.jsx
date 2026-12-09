import { FaGoogle, FaRedditAlien, FaArrowRight } from "react-icons/fa";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { Link, useNavigate } from "react-router-dom";
import AuthNavbar from "../components/AuthNavbar";
import { selectUserLoading, signUpUser } from "../store/userSlice";

const Signup = () => {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const loading = useAppSelector(selectUserLoading);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!termsAccepted) {
      setError("Please accept the Terms and Conditions to create an account.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    try {
      await dispatch(
        signUpUser({
          username: formData.username,
          email: formData.email,
          password: formData.password,
        }),
      ).unwrap();
      navigate("/profile");
    } catch (err) {
      setError(err?.message || "Could not create your account. Try again.");
    }
  };

  return (
    <>
      <AuthNavbar />
      <div className="mx-4 my-8 max-w-125 self-center p-6 border-[1.5px] bg-white border-solid border-gray-300 rounded-md flex flex-col items-center justify-center">
        <form onSubmit={handleSubmit} className="w-full">
          <div id="headers" className="mb-4">
            <h1 className="font-bold text-left md:text-4xl">Create your Refera Account</h1>
            <p className="text-left text-gray-700">
              Access your search history across devices, and save your saved
              references at your fingertips.
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-left text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <div id="quick-signup" className="w-full flex flex-col gap-2">
            <div
              id="google-signup"
              className="border border-gray-300 rounded-md p-2 flex justify-center items-center w-[90%]"
            >
              <FaGoogle />
              <span className="ml-2 font-semibold">Sign up with Google</span>
            </div>
            <div
              id="reddit-signup"
              className="border border-gray-300 rounded-md p-2 flex justify-center items-center w-[90%]"
            >
              <FaRedditAlien />
              <span className="ml-2 font-semibold">Sign up with Reddit</span>
            </div>
          </div>
          <div className="flex w-full items-center gap-4 my-4">
            <span className="h-px flex-1 bg-gray-300" />
            <p className="shrink-0 text-gray-700">
              or register with email
            </p>
            <span className="h-px flex-1 bg-gray-300" />
          </div>
          <div id="manual-signup">
            <div className="flex flex-col gap-2 mb-4">
              <label htmlFor="user-name" className="font-semibold text-left">
                Username
              </label>
              <input
                placeholder="Enter your username"
                id="user-name"
                autoComplete="username"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                className="border border-gray-300 rounded-md p-2 placeholder:px-2"
                minLength={3}
                maxLength={30}
                required
              />
            </div>
            <div className="flex flex-col gap-2 mb-4">
              <label htmlFor="email" className="font-semibold text-left">
                Email
              </label>
              <input
                placeholder="Enter your email"
                id="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="border border-gray-300 rounded-md p-2 placeholder:px-2"
                required
              />
            </div>
            <div className="flex flex-col gap-2 mb-4">
              <label htmlFor="password" className="font-semibold text-left">
                Password
              </label>
              <input
                placeholder="Enter your password"
                id="password"
                value={formData.password}
                type="password"
                autoComplete="new-password"
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="border border-gray-300 rounded-md p-2 placeholder:px-2"
                minLength={8}
                required
              />
            </div>
            <div className="flex w-full items-start gap-2">
              <input
                type="checkbox"
                id="terms"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0"
              />
              <label htmlFor="terms" className="text-left leading-5">
                I agree to the{" "}
                <a
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  Terms and Conditions
                </a>{" "}
                of Refera.
              </label>
            </div>
            <button
              type="submit"
              disabled={!termsAccepted || loading}
              className="w-full my-4 py-4 px-10 rounded-md bg-[#000722] font-semibold text-white flex gap-2 items-center font-grotesk justify-center disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{loading ? "Creating account…" : "Create Account"}</span>
              <FaArrowRight />
            </button>
          </div>
          <hr className="text-gray-300" />
          <div
            id="sign-in"
            className="mt-4 text-center text-gray-700 font-grotesk"
          >
            Already have an account?{" "}
            <Link to="/signin" className="underline font-bold text-black">
              Sign in
            </Link>
          </div>
        </form>
      </div>
    </>
  );
};

export default Signup;
