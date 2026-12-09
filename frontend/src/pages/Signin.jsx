import { FaArrowRight, FaGoogle, FaRedditAlien } from "react-icons/fa";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthNavbar from "../components/AuthNavbar";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { selectUserLoading, signInUser } from "../store/userSlice";

function Signin() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    signin_session: false,
  });
  const [error, setError] = useState("");
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const loading = useAppSelector(selectUserLoading);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await dispatch(
        signInUser({
          email: formData.email,
          password: formData.password,
          remember: formData.signin_session,
        }),
      ).unwrap();
      navigate("/profile");
    } catch (err) {
      setError(err?.message || "Could not sign in. Try again.");
    }
  };

  return (
    <div>
      <AuthNavbar />
      <div className="mx-4 my-8 max-w-125 md:mx-auto p-6 border-[1.5px] bg-white border-solid border-gray-300 rounded-md flex flex-col items-center justify-center">
        <form onSubmit={handleSubmit} className="w-full">
          <div id="headers" className="mb-4">
            <h1 className="font-bold text-left md:text-4xl">
              Signin to Refera
            </h1>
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

          <div id="quick-signin" className="w-full flex flex-col gap-2">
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
            <p className="shrink-0 text-gray-700">or sign in with email</p>
            <span className="h-px flex-1 bg-gray-300" />
          </div>
          <div id="manual-signin">
            <div className="flex flex-col gap-2 mb-4">
              <label htmlFor="email" className="font-semibold text-left">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Your email address"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="border border-gray-300 rounded-md p-2 placeholder:px-2"
                required
              />
            </div>
            <div className="flex flex-col gap-2 mb-4">
              <div className="flex justify-between">
                <label htmlFor="password" className="font-semibold text-left">
                  Password
                </label>
                <span className="text-sm underline">Forgot password?</span>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="border border-gray-300 rounded-md p-2 placeholder:px-2"
                required
              />
            </div>
            <div className="flex w-full items-start gap-2 text-gray-700">
              <input
                type="checkbox"
                id="signin_session"
                checked={formData.signin_session}
                onChange={(e) =>
                  setFormData({ ...formData, signin_session: e.target.checked })
                }
                className="mt-1 h-4 w-4 shrink-0"
              />
              <div>
                <label htmlFor="signin_session" className="text-left leading-5">
                  Keep me signed in
                </label>
                <p className="text-sm leading-5">
                  Stay signed in on this device for 30 days.
                </p>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full my-4 py-4 px-10 rounded-md bg-[#000722] font-semibold text-white flex gap-2 items-center font-grotesk justify-center disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{loading ? "Signing in…" : "Sign In"}</span>
              <FaArrowRight />
            </button>
          </div>
          <hr className="text-gray-300" />
          <div
            id="sign-up"
            className="mt-4 text-center text-gray-700 font-grotesk"
          >
            Don't have an account?{" "}
            <Link to="/signup" className="underline font-bold text-black">
              Sign up
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Signin;
