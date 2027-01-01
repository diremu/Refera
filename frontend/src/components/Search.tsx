import { IoSearchOutline } from 'react-icons/io5';
import { FaArrowRight } from 'react-icons/fa';
import { FaSpinner } from 'react-icons/fa6';
import { TbLoader4 } from 'react-icons/tb';
import RangeYearSlider from './RangeYearSlider';
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Result, type ResultObject } from './Result';
import { useDismiss } from '../hooks/useDismiss';

const currentYear = new Date().getFullYear();
const minYear = 1500;

function apiBaseUrl() {
  const base = import.meta.env.PROD
    ? import.meta.env.VITE_API_PROD_URL
    : import.meta.env.VITE_API_URL;
  if (!base) throw new Error('The Refera API URL is not configured.');
  return base.replace(/\/+$/, '');
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}${path}`, init);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') throw err;
    throw new Error('Cannot reach the Refera API. Check your connection.');
  }

  const text = await res.text();
  const contentType = res.headers.get('content-type') ?? '';
  let data: unknown = null;
  if (contentType.includes('json') || /^\s*[[{]/.test(text)) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const message =
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof data.error === 'string'
        ? data.error
        : `Request failed with a status code of ${res.status}`;
    throw new Error(message);
  }

  if (data === null) {
    throw new Error(
      'The Refera API returned an unexpected response. Please try again later.'
    );
  }

  return data as T;
}

function Search() {
  const [searchStr, setSearchStr] = useState<string>('');
  const [lastQuery, setLastQuery] = useState<string>('');
  const [arOnly, setArOnly] = useState<boolean>(false);
  const [discipline, setDiscipline] = useState<string>('All');
  const [source, setSource] = useState<string>('All');
  const [error, setError] = useState<string>('');
  const [sortBy, setSortBy] = useState<'relevance' | 'citations' | 'recency'>(
    'relevance'
  );
  const [searchResults, setSearchResults] = useState<ResultObject[]>([]);
  const [searches, setSearches] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [range, setRange] = useState<[number, number]>([minYear, currentYear]);
  const [allEras, setAllEras] = useState<boolean>(true);
  const [eraOpen, setEraOpen] = useState<boolean>(false);
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [singleYear, setSingleYear] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const eraRef = useRef<HTMLDivElement>(null);
  const closeEra = useCallback(() => setEraOpen(false), []);
  const RETRY_DELAYS = [1000, 30000, 60000];
  const MAX_ATTEMPTS = RETRY_DELAYS.length + 1;
  useDismiss(eraRef, eraOpen, closeEra);

  const sorted = useMemo(() => {
    const list = [...searchResults];
    if (sortBy === 'citations')
      list.sort((a, b) => (b.citedBy ?? 0) - (a.citedBy ?? 0));
    if (sortBy === 'recency')
      list.sort((a, b) => (b.date.yearStart ?? 0) - (a.date.yearStart ?? 0));
    return list;
  }, [searchResults, sortBy]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');
    if (searchStr == lastQuery) {
      setLoading(false);
      return;
    }
    if (searchStr.trim() === '') {
      setError('Please enter a search query');
      setLoading(false);
      return;
    }
    const eraObject = {
      yearStart: allEras ? null : range[0],
      yearEnd: allEras
        ? null
        : range[1] >= currentYear
          ? currentYear
          : range[1],
    };
    const params = new URLSearchParams({
      searchStr,
      arOnly: String(arOnly),
      discipline,
      source,
      page: String(page),
    });
    if (eraObject.yearStart !== null)
      params.set('yearStart', String(eraObject.yearStart));
    if (eraObject.yearEnd !== null)
      params.set('yearEnd', String(eraObject.yearEnd));
    try {
      const data = await fetchJson<{
        results?: ResultObject[];
        errors?: { source: string; message: string }[];
      }>(`/search?${params.toString()}`);

      const list = data.results ?? [];
      setSearchResults(list);
      setSearches((s) => s + 1);
      const messages: string[] = (data.errors ?? []).map(
        (er) => `${er.source}: ${er.message}`
      );
      if (list.length === 0) messages.unshift('No results. Try another query.');
      setError(messages.join('\n'));
    } catch (err) {
      setSearchResults([]);
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
      setLastQuery(searchStr);
    }
  }

  const resultsList = useMemo(
    () => sorted.map((re) => <Result key={`${re.source}-${re.id}`} {...re} />),
    [sorted]
  );

  function sleep(ms: number, signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
      const id = setTimeout(resolve, ms);
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(id);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true }
      );
    });
  }

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        try {
          const health = await fetchJson<{ ok?: boolean }>('/health', {
            signal: controller.signal,
          });
          if (!health?.ok) throw new Error('The Refera API is not healthy.');
          break;
        } catch (err) {
          if (controller.signal.aborted) return;

          const isLastAttempt = attempt === MAX_ATTEMPTS - 1;
          if (isLastAttempt) {
            setError(
              err instanceof Error ? err.message : 'Something went wrong'
            );
            setDisciplines([]);
            return;
          }

          try {
            await sleep(RETRY_DELAYS[attempt], controller.signal);
          } catch {
            return;
          }
        }
      }

      try {
        const list = await fetchJson<string[]>('/disciplines', {
          signal: controller.signal,
        });
        if (!controller.signal.aborted && Array.isArray(list)) {
          setDisciplines(list);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Something went wrong');
      }
    })();

    return () => controller.abort();
  }, []);

  return (
    <div>
      <form
        className="border-b-[1.5px] border-solid pb-10 border-b-gray-200 "
        onSubmit={onSubmit}
      >
        <div className="px-2 py-2 m-4 shadow-md md:rounded-md rounded-xl  md:w-[70vw] w-[90vw] mx-auto flex justify-start bg-white align-items-center border-[0.8px] border-gray-200">
          <IoSearchOutline className="my-auto mx-2" />
          <input
            placeholder="A Study of ..."
            className="px-4 py-3 w-[80%] focus:outline-none"
            value={searchStr}
            onChange={(e) => setSearchStr(e.target.value)}
          />

          <button
            className="rounded-md text-white bg-[var(--primary-color)] flex items-center py-3 px-4 font-grotesk ml-auto hover:bg-[var(--primary-color-hover)] active:bg-[var(--primary-color-pressed)] transition-colors"
            type="submit"
            disabled={loading}
          >
            {!loading ? (
              <>
                Search <FaArrowRight className="mx-2" />
              </>
            ) : (
              <>
                Searching... <TbLoader4 className="animate-spin mx-2" />
              </>
            )}
          </button>
        </div>
        <div className="flex justify-around w-[80vw] md:max-w-200 max-w-175 flex-wrap gap-4 md:gap-0 mx-auto font-grotesk">
          <div ref={eraRef} className="relative mt-4">
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={eraOpen}
              onClick={() => setEraOpen((o) => !o)}
              className="bg-white px-4 py-2 rounded-3xl border-gray-300 border flex items-center justify-between gap-2 w-44 shrink-0"
            >
              <span className="text-gray-400">Era:</span>
              <span className="whitespace-nowrap tabular-nums text-right">
                {allEras
                  ? 'All eras'
                  : singleYear
                    ? range[0]
                    : `${range[0]} - ${range[1] === currentYear ? 'Now' : range[1]}`}
              </span>
            </button>

            {eraOpen && (
              <div className="absolute left-1/2 top-11 z-20 w-64 -translate-x-1/2 rounded-xl border border-gray-200 bg-white shadow-md">
                <RangeYearSlider
                  min={minYear}
                  max={currentYear}
                  singleYear={singleYear}
                  value={range}
                  onChange={(v) => {
                    setRange(v);
                    setAllEras(false);
                  }}
                />
                <div className="mt-3 flex gap-2 min-h-10 items-center justify-center rounded-b-xl bg-[#f8f9ff]">
                  <div className="flex justify-center gap-2">
                    <input
                      type="checkbox"
                      id="allEra"
                      checked={allEras}
                      onChange={(e) => {
                        setAllEras(e.target.checked);
                        setRange([minYear, currentYear]);
                        setSingleYear(false);
                      }}
                      className="checkbox relative peer shrink-0"
                    />
                    <label htmlFor="allEra" className="">
                      All Eras
                    </label>
                    <svg
                      className="
                        absolute 
                        w-4 h-1 mt-1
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

                  <div className="flex gap-2 justify-center">
                    <input
                      type="checkbox"
                      id="singleYear"
                      className="pl-2 checkbox"
                      checked={singleYear}
                      onClick={() => {
                        setSingleYear(!singleYear);
                        setAllEras(false);
                      }}
                    />
                    <label htmlFor="singleYear">Single Year</label>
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
                </div>
              </div>
            )}
          </div>
          <div className="bg-white px-4 py-1 rounded-3xl border-gray-300 border gap-2 mt-4 flex items-center">
            <input
              type="checkbox"
              id="peer-review"
              className="text-black bg-(--primary-color) checkbox shrink-0 relative peer"
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setArOnly(e.target.checked);
              }}
              checked={arOnly}
            />
            <label htmlFor="peer-review">Articles Only</label>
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
          <div className="bg-white px-4 py-1 rounded-3xl border-gray-300 border mt-4 flex items-center">
            <label htmlFor="discipline" className="text-gray-400 mr-4">
              Discipline:
            </label>
            <select
              id="discipline"
              value={discipline}
              className="focus:border-none options"
              onChange={(e) => setDiscipline(e.target.value)}
            >
              {disciplines.length == 0 ? (
                <p className="w-55 p-2 text-red-500">
                  You've been disconnected from the server. Check your
                  connection and reload the page
                </p>
              ) : (
                disciplines?.map((d) => (
                  <option key={d.toLowerCase()}>{d}</option>
                ))
              )}
            </select>
          </div>
          <div className="bg-white px-4 py-1 rounded-3xl border-gray-300 border mt-4 flex items-center">
            <label htmlFor="source" className="text-gray-400 mr-4">
              Source:
            </label>
            <select
              id="source"
              value={source}
              className="focus:border-none options"
              onChange={(e) => setSource(e.target.value)}
            >
              <option>All</option>
              <option>Google Scholar</option>
              <option>Bodleian Library</option>
              <option>OpenAlex</option>
            </select>
          </div>
        </div>
      </form>
      <div>
        <div
          id="controls"
          className="flex justify-between md:w-200 md:max-w-[70vw] w-[90vw] mx-auto font-grotesk mt-6 mb-4 border-b border-b-gray-200"
        >
          <p className="text-wrap">
            {searches > 0
              ? `${searchResults.length} materials found across ${source == 'All' ? 'All sources' : `${source} adapter`}`
              : 'Make a search!'}
          </p>
          <span>
            <label htmlFor="sortBy" className=" text-gray-400 text-sm mr-4">
              Sort by:
            </label>
            <select
              id="sortBy"
              value={sortBy}
              className="text-sm focus:border-none options"
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'relevance' | 'citations' | 'recency'
                )
              }
            >
              <option value="relevance">Relevance</option>
              <option value="citations">Most Cited</option>
              <option value="recency">Most Recent</option>
            </select>
          </span>
        </div>
        <div id="results" className="flex flex-col gap-4 mb-4 items-center">
          {loading ? <FaSpinner className="text-2xl animate-spin" /> : null}
          {error && <p className="text-red-500">{error}</p>}
          {resultsList ?? null}
        </div>
        <div
          id="pagination"
          className={
            searches && resultsList.length
              ? 'flex justify-between align-center md:w-200 md:max-w-[70vw] w-[90vw] mx-auto font-grotesk text-gray-500 text-xs mt-2 mb-6'
              : 'hidden'
          }
        >
          <p className="text-wrap text-xs">
            {searchResults.length == 0
              ? searches === 0
                ? ''
                : 'No results found'
              : `Page ${page} of ${searchResults.length % 20} pages`}
          </p>
          <div className="flex gap-2">
            <button
              disabled
              className="min-w-10 p-2 border text-gray-300 border-gray-200 rounded-md"
            >
              Prev
            </button>
            <button className="min-w-10 p-2 border border-gray-200 rounded-md bg-black text-white">
              1
            </button>
            {/* just a simple use for now before actual implementation */}
            <button
              className="min-w-10 p-2 border border-gray-200 rounded-md"
              onClick={() => setPage(page + 1)}
            >
              2
            </button>
            <button className="min-w-10 p-2 border border-gray-200 rounded-md">
              3
            </button>
            <span className="p-2">...</span>
            <button className="min-w-10 p-2 border border-gray-200 rounded-md">
              10
            </button>
            <button className="min-w-10 p-2 border border-gray-200 rounded-md">
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Search;
