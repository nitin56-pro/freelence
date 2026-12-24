import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import api from '../utils/api';
import FreelancerCard from '../components/FreelancerCard';
import Button from '../components/Button';

const Freelancers = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [profiles, setProfiles] = useState([]);
  const [pageData, setPageData] = useState({ page: 1, pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const page = Number(searchParams.get('page')) || 1;
  const activeKeyword = searchParams.get('keyword') || '';

  useEffect(() => {
    let active = true;
    api.get('/users/freelancers', {
      params: { page, keyword: activeKeyword || undefined }
    }).then((response) => {
      if (!active) return;
      if (!Array.isArray(response.data?.freelancers) ||
          !Number.isFinite(response.data?.total) ||
          !Number.isFinite(response.data?.pages)) {
        throw new Error('Freelancer directory response format is invalid');
      }
      setProfiles(response.data.freelancers);
      setPageData(response.data);
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || 'Could not load freelancer profiles.');
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [page, activeKeyword]);

  const submitSearch = (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    const next = new URLSearchParams();
    if (keyword.trim()) next.set('keyword', keyword.trim());
    setSearchParams(next);
  };

  return (
    <main className="app-muted min-h-screen py-12">
      <div className="container mx-auto max-w-6xl px-4">
        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary)]">Talent directory</p>
          <h1 className="mt-2 text-3xl font-extrabold">Find independent professionals</h1>
          <p className="mt-2 text-muted-market">Search real freelancer profiles by skill, name, or experience.</p>
        </header>

        <form onSubmit={submitSearch} className="app-card mb-8 flex gap-2 p-2">
          <label htmlFor="freelancer-search" className="sr-only">Search freelancers</label>
          <div className="flex flex-1 items-center gap-3 px-3">
            <FaSearch className="text-gray-400" aria-hidden="true" />
            <input
              id="freelancer-search"
              type="search"
              maxLength={80}
              placeholder="Try React, design, or a freelancer name"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              className="w-full border-0 bg-transparent py-2 text-sm outline-none"
            />
          </div>
          <Button type="submit" size="lg">Search</Button>
        </form>

        <div className="mb-5 flex items-center justify-between text-sm text-gray-500">
          <span>{pageData.total} freelancer profiles</span>
          {activeKeyword && (
            <button type="button" onClick={() => { setKeyword(''); setLoading(true); setError(''); setSearchParams(new URLSearchParams()); }} className="font-semibold text-blue-600">
              Clear search
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-16 text-center" role="status">Loading freelancer profiles…</div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800" role="alert">{error}</div>
        ) : profiles.length ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {profiles.map((profile) => <FreelancerCard key={profile._id} profile={profile} />)}
            </div>
            {pageData.pages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Freelancer pages">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => { setLoading(true); setSearchParams((current) => { const next = new URLSearchParams(current); next.set('page', String(page - 1)); return next; }); }}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">Page {page} of {pageData.pages}</span>
                <button
                  type="button"
                  disabled={page >= pageData.pages}
                  onClick={() => { setLoading(true); setSearchParams((current) => { const next = new URLSearchParams(current); next.set('page', String(page + 1)); return next; }); }}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <h2 className="text-lg font-bold text-gray-900">No matching profiles yet</h2>
            <p className="mt-2 text-sm text-gray-600">Try another skill or search term.</p>
          </div>
        )}
      </div>
    </main>
  );
};

export default Freelancers;
