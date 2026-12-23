import { useEffect } from 'react';
import { Routes, Route, Outlet } from 'react-router-dom';
import { useAppDispatch } from './store/hooks.js';
import { Home } from './Home.js';
import Signin from './pages/Signin.jsx';
import Signup from './pages/Signup.jsx';
import UserProfile from './pages/UserProfile.jsx';
import Works from './pages/Works.tsx';
import { fetchCurrentUser } from './store/userSlice.js';
import { Navbar } from './components/Navbar.tsx';
import { AuthNavbar } from './components/AuthNavbar.tsx';
import './App.css';

function App() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  return (
    <Routes>
      <Route
        element={
          <AuthNavbar>
            <Outlet />
          </AuthNavbar>
        }
      >
        <Route path="/signin" element={<Signin />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/profile" element={<UserProfile />} />
      </Route>
      <Route
        element={
          <Navbar>
            <Outlet />
          </Navbar>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path="/works/:type/:id" element={<Works />}  />
      </Route>
    </Routes>
  );
}

export default App;
