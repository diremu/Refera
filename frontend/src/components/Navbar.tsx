import { IoIosNotifications } from 'react-icons/io';
import { useState, type ReactNode } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { selectUser, selectIsAuthenticated } from '../store/userSlice';
import Footer from './Footer';
import type { User } from '../shared/types';

function Navbar({ children }: { children?: ReactNode }) {
  const [active, setActive] = useState<'search' | 'passage' | 'workbench'>(
    'search'
  );
  const user: User | null = useSelector(selectUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="px-4 lg:px-8 xl:px-12 py-2 flex justify-between items-center w-full border-b-[1.5px] border-gray-200">
        <div className="flex min-w-0 items-center h-20">
          <Link to="/" id="title-bar" className="flex items-center space-x-2">
            <img
              src="/popup-bg.jpg"
              className="w-10 h-10 shrink-0 rounded-md"
              alt="Refera Logo"
            />
            <h1 className="font-newsreader text-4xl whitespace-nowrap py-0 pr-2 text-[#0f172a]">
              Refera
            </h1>
            <span className="hidden lg:inline font-jbmono text-[#64748b] text-center uppercase text-[12px] whitespace-nowrap">
              Reference Finder
            </span>
          </Link>
        </div>

        <ul className="hidden xl:flex items-center gap-2 font-grotesk h-full list-none">
          <li
            className={`cursor-pointer text-wrap hover:bg-[#f1f5f9] text-[#64748b] hover:text-[#1e293b] h-full flex items-center text-[18px] text-center transition-colors duration-150 rounded-md px-3 py-2 ${active === 'search' ? 'bg-[#eff4ff] text-[#0f172a] font-semibold' : ''}`}
            onClick={() => {
              setActive('search');
              navigate('/');
            }}
          >
            Search Corpus
          </li>
          <li
            className={`cursor-pointer text-wrap hover:bg-[#f1f5f9] text-[#64748b] hover:text-[#1e293b] h-full flex items-center text-[18px] text-center transition-colors duration-150 rounded-md px-3 py-2 ${active === 'passage' ? 'bg-[#eff4ff] text-[#0f172a] font-semibold' : ''}`}
            onClick={() => setActive('passage')}
          >
            Passage Finder
          </li>
          <li
            className={`cursor-pointer text-wrap hover:bg-[#f1f5f9] text-[#64748b] hover:text-[#1e293b] h-full flex items-center text-[18px] text-center transition-colors duration-150 rounded-md px-3 py-2 ${active === 'workbench' ? 'bg-[#eff4ff] text-[#0f172a] font-semibold' : ''}`}
            onClick={() => setActive('workbench')}
          >
            Workbench
          </li>
        </ul>

        <div className="shrink-0">
          <ul className="flex items-center gap-2 sm:gap-4">
            <li>
              <button
                aria-label="Notifications"
                className="p-1 hover:bg-gray-100 rounded-full text-gray-600 transition-colors"
              >
                <IoIosNotifications className="w-7 h-7" />
              </button>
            </li>
            <li>
              {isAuthenticated && user ? (
                <Link
                  to="/profile"
                  className="flex items-center gap-2 group p-1 rounded-full hover:bg-gray-100 transition-all"
                  title={`Logged in as ${user.name} (@${user.username}) - Go to Profile`}
                >
                  <img
                    src={user.avatar || '/popup-bg.jpg'}
                    alt={user.name}
                    className="w-11 h-11 rounded-full border-2 border-gray-400 group-hover:border-[#000722] object-cover transition-colors"
                  />
                  <span className="hidden lg:inline text-sm font-semibold font-grotesk text-[#0f172a] pr-1">
                    {user.name}
                  </span>
                </Link>
              ) : (
                <Link
                  to="/signin"
                  className="py-2 md:px-4 px-2 bg-(--primary-color) text-white text-sm font-semibold font-grotesk rounded-md hover:bg-(--primary-color-hover) active:bg-(--primary-color-pressed) transition-colors"
                >
                  Sign In
                </Link>
              )}
            </li>
          </ul>
        </div>
      </nav>
      {children}
      <Footer />
    </div>
  );
}

export { Navbar };
