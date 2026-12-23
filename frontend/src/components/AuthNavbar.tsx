import { FaArrowLeft } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

const AuthNavbar = ({ children }: { children?: ReactNode }) => {
  return (
    <>
      <nav className="px-4 lg:px-12 py-2 flex justify-between items-center w-full border-b-[1.5px] border-gray-300">
        <div className="flex min-w-0 items-center space-x-4 h-20">
          <Link to="/" id="title-bar" className="flex items-center space-x-2">
            <img
              src="/popup-bg.jpg"
              className="w-10 h-10 rounded-md"
              alt="Refera Logo"
            />
            <h1 className="font-newsreader text-4xl py-0 pr-2 text-[#0f172a]">
              Refera
            </h1>
            <span className="hidden md:block font-jbmono text-[#64748b] text-center uppercase md:text-[14px] text-[12px]">
              Reference Finder
            </span>
          </Link>
        </div>
        <Link
          to="/"
          className="flex items-center gap-2 flex-wrap font-jbmono text-sm text-gray-700 hover:text-[#0f172a] transition-colors"
        >
          <FaArrowLeft />
          <span>Back to Search</span>
        </Link>
      </nav>
      {children}
    </>
  );
};

export { AuthNavbar };
