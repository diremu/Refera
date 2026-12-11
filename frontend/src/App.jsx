import { useEffect } from 'react';
import { useAppDispatch } from './store/hooks.js';
import { Routes, Route } from 'react-router-dom';
import { Home } from './Home.js';
import Signin from './pages/Signin.jsx';
import Signup from './pages/Signup.jsx';
import UserProfile from './pages/UserProfile.jsx';
import { fetchCurrentUser } from './store/userSlice.js';
import './App.css';

function App() {
  const dispatch = useAppDispatch();

  // Restore the session on load: the httpOnly cookie (kept across restarts
  // when "Keep me signed in" was checked) is exchanged for the user profile.
  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/signin" element={<Signin />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/profile" element={<UserProfile />} />
    </Routes>
  );
}

export default App;
