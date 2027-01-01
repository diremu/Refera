import { useParams } from 'react-router';
import { CiBookmark } from 'react-icons/ci';
import { IoBookmark } from 'react-icons/io5';
import { FaArrowLeft, FaGlobe } from 'react-icons/fa';
import { PiQuotesBold } from 'react-icons/pi';
import { type ResultObject } from '../components/Result';

const mock: ResultObject = {
  id: 'W4232533539',
  source: 'OpenAlex',
  title: 'Fake Ass Title: Machine Learning',
  url: 'https://doi.org/10.1007/978-981-15-1967-3',
  snippet:
    'A comprehensive introduction to machine learning methods, covering supervised and unsupervised learning, model evaluation, and practical applications.',
  authors: ['Zhi-Hua Zhou'],
  summary: 'Zhi-Hua Zhou - Springer eBooks, 2021',
  citedBy: 1815,
  doi: '10.1007/978-981-15-1967-3',
  date: {
    date: '2021-01-01',
    yearStart: 2021,
    yearEnd: 2021,
    approximate: false,
  },
};

const Works = (work: ResultObject) => {
  const { id, type } = useParams();
  //   if (!id || !type) {}
  // the id is sent from the server, the types will be articles, reviews, reports, books and others
  const authors = mock?.authors?.join(' ,');
  return (
    <div className="m-4 flex-1 lg:flex lg:flex-col lg:items-center">
      <div id="header">
        <h4 className="text-lg text-gray-600 font-semibold uppercase my-2">
          Works | {type ? type : 'Books'}
        </h4>
        <h2 className="text-2xl text-left text-[var(--primary-color)]">
          {mock.title}
        </h2>
        <p className="text-left text-gray-600">
          {authors} {mock.citedBy ? `· ${mock.citedBy} citations` : ''} ·{' '}
          {mock.source}
        </p>
        <p className="text-left text-gray-600">
          {mock.date.yearStart == mock.date.yearEnd
            ? `Published ${mock.date.yearEnd}`
            : `Published ${mock.date.yearStart} - ${mock.date.yearEnd}`}{' '}
          {mock.doi ? ` · DOI ${mock.doi}` : ''}
        </p>
        <div className="m-4 mt-6 flex justify-around max-w-[400px] flex-wrap gap-4 lg:justify-center lg:max-w-250">
          <button className="bg-[var(--primary-color)] text-white hover:bg-[var(--primary-color-hover)] active:bg-[var(--primary-color-pressed)] transition-colors duration-300 py-2 px-4 rounded-sm font-semibold flex items-center gap-2">
            <PiQuotesBold /> Cite Work
          </button>
          <button className="bg-white rounded-sm border border-gray-300 py-2 px-4 text-[var(--primary-color)] font-semibold flex items-center gap-2 font-grotesk hover:bg-[var(--white-bg-hover)] active:bg-[var(--white-bg-pressed)] transition-colors duration-300">
            <CiBookmark /> Add to Workbench
          </button>
        </div>
      </div>
      <div
        id="body"
        className="bg-white mx-4 my-6 px-4 py-2 border border-gray-300 rounded-sm flex flex-col items-center lg:max-w-[1000px]"
      >
        <div className="font-mono my-2 pb-2 border-b border-gray-300 ">
          {mock.summary}
        </div>
        <p className="text-left">
          {mock.snippet
            ? mock.snippet
            : 'The Work has no snippet currently available. You can still visit the link to read more on the work.'}
        </p>
      </div>
      <div className="m-4 flex justify-around max-w-[400px] flex-wrap gap-4 md:justify-center md:max-w-250">
        <button className="rounded-sm py-2 px-4 flex items-center gap-2 font-semibold bg-[var(--primary-color)] hover:bg-[var(--primary-color-hover)] active:bg-[var(--primary-color-pressed)] transition-colors duration-300 text-white">
          <FaGlobe />
          Visit Source
        </button>
        <button className="rounded-sm py-2 px-4 flex items-center gap-2 font-semibold transition-colors duration-300 bg-white border border-gray-300 text-[var(--primary-color)]">
          <FaArrowLeft />
          Back to Search
        </button>
      </div>
    </div>
  );
};

export default Works;
