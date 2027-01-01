import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FaUserEdit,
  FaBookmark,
  FaSearch,
  FaSignOutAlt,
  FaUserCheck,
  FaCheck,
} from 'react-icons/fa';
import {
  selectUser,
  selectIsAuthenticated,
  selectUserLoading,
  selectUserHydrated,
  saveProfile,
  signOutUser,
} from '../store/userSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';

const UserProfile = () => {
  const user = useAppSelector(selectUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const loading = useAppSelector(selectUserLoading);
  const hydrated = useAppSelector(selectUserHydrated);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    username: user?.username || '',
    email: user?.email || '',
    role: user?.role || '',
    bio: user?.bio || '',
  });
  const [saveError, setSaveError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const startEditing = () => {
    if (!user) return;
    setSaveError('');
    setFormData({
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      bio: user.bio,
    });
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError('');

    try {
      await dispatch(
        saveProfile({
          name: formData.name,
          username: formData.username,
          email: formData.email,
          role: formData.role,
          bio: formData.bio,
        })
      ).unwrap();
      setIsEditing(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      const message =
        typeof err === 'object' &&
        err !== null &&
        'message' in err &&
        typeof err.message === 'string'
          ? err.message
          : 'Could not save your profile.';
      setSaveError(message);
    }
  };

  const handleLogout = async () => {
    await dispatch(signOutUser());
    navigate('/signin');
  };

  // First paint after a reload: wait for /auth/me before deciding we're signed out.
  if (!hydrated && loading && !user) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <div className="max-w-md mx-auto mt-16 p-8 text-center font-grotesk text-[#64748b]">
          Restoring your session…
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <div className="max-w-md mx-auto mt-16 p-8 bg-white border border-gray-300 rounded-lg shadow-sm text-center font-grotesk">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-500">
            <FaSignOutAlt className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">You are logged out</h2>
          <p className="text-gray-600 mb-6">
            Sign in to view your user profile, saved references, and search
            history.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              to="/signin"
              className="py-2 px-6 bg-[#000722] text-white font-semibold rounded-md hover:bg-[#1e293b] transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="py-2 px-6 border border-gray-300 text-gray-800 font-semibold rounded-md hover:bg-gray-50 transition-colors"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-12 font-grotesk">
      <main className="max-w-4xl mx-auto px-4 mt-8">
        {savedSuccess && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md flex items-center gap-3">
            <FaCheck className="w-5 h-5 text-emerald-600" />
            <span>Your profile details have been successfully updated!</span>
          </div>
        )}

        {/* Profile Card Header */}
        <div className="bg-white border border-gray-300 rounded-lg p-6 md:p-8 shadow-sm mb-6">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            <div className="relative">
              <img
                src={user.avatar || '/popup-bg.jpg'}
                alt={user.name}
                className="w-24 h-24 md:w-28 md:h-28 rounded-full border-4 border-gray-200 object-cover shadow-sm"
              />
              <span
                className="absolute bottom-1 right-1 bg-emerald-500 border-2 border-white w-5 h-5 rounded-full"
                title="Signed in"
              />
            </div>

            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold text-[#0f172a]">
                    {user.name}
                  </h1>
                  <p className="font-jbmono text-sm text-[#64748b]">
                    @{user.username} • {user.email}
                  </p>
                </div>
                <div className="flex items-center justify-center md:justify-end gap-3 mt-2 md:mt-0">
                  <button
                    onClick={() =>
                      isEditing ? setIsEditing(false) : startEditing()
                    }
                    className="flex items-center gap-2 py-2 px-4 border border-gray-300 rounded-md text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <FaUserEdit className="w-4 h-4" />
                    <span>{isEditing ? 'Cancel Edit' : 'Edit Profile'}</span>
                  </button>
                  <button
                    onClick={handleLogout}
                    disabled={loading}
                    className="flex items-center gap-2 py-2 px-4 bg-red-50 text-red-700 border border-red-200 rounded-md text-sm font-semibold hover:bg-red-100 transition-colors disabled:opacity-60"
                  >
                    <FaSignOutAlt className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-center md:justify-start items-center gap-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#eff4ff] text-[#1e40af] border border-blue-100">
                  <FaUserCheck className="w-3 h-3 mr-1.5" />
                  {user.role || 'Researcher'}
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                  Member since {user.joinedDate || '2026'}
                </span>
              </div>

              <p className="mt-4 text-gray-600 max-w-2xl text-sm leading-relaxed">
                {user.bio ||
                  'No bio provided yet. Use Edit Profile to add one.'}
              </p>
            </div>
          </div>
        </div>

        {/* User Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-white border border-gray-300 rounded-lg p-5 flex items-center gap-4 shadow-sm">
            <div className="p-3 bg-blue-50 text-blue-700 rounded-lg">
              <FaBookmark className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-bold font-jbmono text-[#0f172a]">
                {user.savedReferencesCount ?? 0}
              </p>
              <p className="text-sm text-gray-600">
                Saved References & Citations
              </p>
            </div>
          </div>

          <div className="bg-white border border-gray-300 rounded-lg p-5 flex items-center gap-4 shadow-sm">
            <div className="p-3 bg-purple-50 text-purple-700 rounded-lg">
              <FaSearch className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-bold font-jbmono text-[#0f172a]">
                {user.searchHistoryCount ?? 0}
              </p>
              <p className="text-sm text-gray-600">Searches Across Corpus</p>
            </div>
          </div>
        </div>

        {/* Edit Profile Form or Details Section */}
        {isEditing ? (
          <div className="bg-white border border-gray-300 rounded-lg p-6 md:p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-[#0f172a] mb-6 border-b pb-3">
              Edit Profile Information
            </h2>

            {saveError && (
              <p
                role="alert"
                className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {saveError}
              </p>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-md p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="username"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Username
                  </label>
                  <input
                    type="text"
                    id="username"
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-md p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    minLength={3}
                    maxLength={30}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-md p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="role"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Academic Role / Field
                  </label>
                  <input
                    type="text"
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleInputChange}
                    placeholder="e.g. Academic Researcher, Student, Historian"
                    className="w-full border border-gray-300 rounded-md p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="bio"
                  className="block text-sm font-semibold text-gray-700 mb-1"
                >
                  Bio / Research Focus
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  rows={3}
                  value={formData.bio}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-md p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Tell us about your research interests..."
                  maxLength={500}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="py-2.5 px-5 border border-gray-300 rounded-md text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2.5 px-6 bg-[#000722] text-white rounded-md text-sm font-semibold hover:bg-[#1e293b] transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="bg-white border border-gray-300 rounded-lg p-6 md:p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-[#0f172a] mb-4">
              Account Details
            </h2>
            <div className="text-sm text-gray-600 space-y-3 font-grotesk">
              <p>
                <strong className="text-gray-800">User ID:</strong>{' '}
                <code className="font-jbmono bg-gray-100 px-2 py-0.5 rounded">
                  {user.id}
                </code>
              </p>
              <p>
                <strong className="text-gray-800">Session:</strong> Secured with
                an httpOnly cookie. Checking “Keep me signed in” keeps this
                device signed in for 30 days.
              </p>
              <p>
                <strong className="text-gray-800">Profile data:</strong> Stored
                in MongoDB and editable above.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default UserProfile;
