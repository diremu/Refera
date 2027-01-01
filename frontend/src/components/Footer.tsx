import { MdManageSearch } from 'react-icons/md';
import { BsBookshelf } from 'react-icons/bs';
import { useState } from 'react';

function Footer() {
  const [isActive, setIsActive] = useState<'search' | 'workbench'>('search');
  return (
    <footer className="w-full mt-8 border-t border-gray-200 px-2 md:p-8 flex justify-between font-grotesk min-h-[100px]">
      <div className="md:block hidden">
        <p>Refera</p>
        <ul className="flex gap-4 text-gray-500 text-sm">
          <li>Citation Standards</li>
          <li>Privacy Policy</li>
        </ul>
      </div>
      <div className="md:hidden flex flex-col items-center w-full">
        <ul className="flex gap-4 justify-evenly w-full items-center h-full">
          <li
            className={`flex flex-col items-center basis-[50%] justify-center h-full text-lg ${
              isActive === 'search'
                ? 'text-(--primary-color) font-bold'
                : 'text-(--neutral-color) hover:text-(--neutral-color-hover) active:text-(--neutral-color-pressed)'
            }`}
            onClick={() => setIsActive('search')}
          >
            <MdManageSearch /> Search
          </li>
          <li
            className={`flex flex-col items-center basis-[50%] justify-center h-full text-lg ${
              isActive === 'workbench'
                ? 'text-(--primary-color) font-bold'
                : 'text-(--neutral-color) hover:text-(--neutral-color-hover) active:text-(--neutral-color-pressed)'
            }`}
            onClick={() => setIsActive('workbench')}
          >
            <BsBookshelf /> Workbench
          </li>
        </ul>
      </div>
    </footer>
  );
}

export default Footer;
