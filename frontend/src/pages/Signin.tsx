import { FaArrowRight, FaGoogle, FaRedditAlien } from 'react-icons/fa';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectUserLoading, signInUser } from '../store/userSlice';

function Signin() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    signin_session: false,
  });
  const [error, setError] = useState('');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const loading = useAppSelector(selectUserLoading);
  const [prevDetails, setPrevDetails] = useState({ email: '', password: '' });

  const socialBtn =
    'group w-[90%] flex items-center justify-center rounded-md border border-gray-300 bg-white p-2 ' +
    'cursor-pointer transition duration-200 ease-out ' +
    'hover:-translate-y-0.5 hover:border-gray-400 hover:bg-gray-50 hover:shadow-md ' +
    'active:translate-y-0 active:scale-[0.98] active:shadow-none ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f172a]/40 ' +
    'motion-reduce:transition-none motion-reduce:transform-none';

  const socialIcon = 'transition-transform duration-200 group-hover:scale-110';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      prevDetails.email === formData.email &&
      prevDetails.password === formData.password
    ) {
      setError('Check your password or email again.');
      setTimeout(() => {
        setError('');
      }, 5000);
      return;
    }
    try {
      await dispatch(
        signInUser({
          email: formData.email,
          password: formData.password,
          remember: formData.signin_session,
        })
      ).unwrap();
      navigate('/');
    } catch (err) {
      const message =
        typeof err === 'object' &&
        err !== null &&
        'message' in err &&
        typeof err.message === 'string'
          ? err.message
          : 'Could not sign in. Try again.';
      setError(message);
    } finally {
      setPrevDetails({ email: formData.email, password: formData.password });
      setTimeout(() => {
        setError('');
      }, 5000);
    }
  };

  return (
    <div>
      <div className="my-8 max-w-125 mx-auto p-6 border-[1.5px] bg-white border-solid border-gray-300 rounded-md flex flex-col items-center justify-center">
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
          <div
            id="quick-signin"
            className="w-full flex flex-col gap-2 items-center"
          >
            <button id="google-signup" type="button" className={socialBtn}>
              <FaGoogle
                className={`${socialIcon} group-hover:text-[#4285F4]`}
              />
              <span className="ml-2 font-semibold">Sign in with Google</span>
            </button>

            <button id="reddit-signup" type="button" className={socialBtn}>
              <FaRedditAlien
                className={`${socialIcon} group-hover:text-[#FF4500]`}
              />
              <span className="ml-2 font-semibold">Sign in with Reddit</span>
            </button>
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
                maxLength={20}
                minLength={8}
                required
              />
            </div>
            <div>
              <div className="flex w-full items-start gap-2 text-gray-700">
                <input
                  type="checkbox"
                  id="signin_session"
                  checked={formData.signin_session}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      signin_session: e.target.checked,
                    })
                  }
                  className="mt-1 h-4 w-4 shrink-0 checkbox relative peer"
                />
                <label htmlFor="signin_session" className="font-semibold">
                  Keep me signed in
                </label>
                <svg
                  className="
                  absolute 
                  w-4 h-4 mt-1
                  hidden peer-checked:block pointer-events-none text-white ml-auto"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
              <p className="text-sm leading-5 text-left ml-6">
                Stay signed in on this device for 30 days.
              </p>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full my-4 py-4 px-10 rounded-md bg-[#000722] font-semibold text-white flex gap-2 items-center font-grotesk justify-center disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{loading ? 'Signing in…' : 'Sign In'}</span>
              <FaArrowRight />
            </button>
          </div>
          <hr className="text-gray-300" />
          <div
            id="sign-up"
            className="mt-4 text-center text-gray-700 font-grotesk"
          >
            Don't have an account?{' '}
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
