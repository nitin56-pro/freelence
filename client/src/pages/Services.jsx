import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import api from '../utils/api';
import Button from '../components/Button';

const Services = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [services, setServices] = useState([]);
  const [pageData, setPageData] = useState({ page: 1, pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    let active = true;
    api.get('/services', {
      params: {
        page,
        keyword: searchParams.get('keyword') || undefined,
        category: searchParams.get('category') || undefined
      }
    })
      .then((response) => {
        if (!active) return;
        setServices(response.data.services);
        setPageData(response.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load services');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, searchParams]);

  const submitSearch = (event) => {
    event.preventDefault();
    const next = new URLSearchParams();
    if (keyword.trim()) next.set('keyword', keyword.trim());
    if (category.trim()) next.set('category', category.trim());
    setLoading(true);
    setError('');
    setSearchParams(next);
  };

  return (
    <main className="app-muted min-h-screen py-12">
      <div className="mx-auto max-w-6xl px-4">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Service marketplace</p>
          <h1 className="mt-2 text-3xl font-extrabold">Browse professional services</h1>
        </header>
        <form onSubmit={submitSearch} className="app-card mt-8 flex flex-col gap-2 p-2 sm:flex-row">
          <div className="flex flex-1 items-center px-3">
            <FaSearch className="mr-3 text-muted-market" aria-hidden="true" />
            <input value={keyword} maxLength={80} onChange={(event) => setKeyword(event.target.value)} className="w-full border-0 bg-transparent py-2 text-sm outline-none" placeholder="Search services or skills" />
          </div>
          <input value={category} maxLength={80} onChange={(event) => setCategory(event.target.value)} className="app-input sm:w-48" placeholder="Category" />
          <Button type="submit" size="lg">Search</Button>
        </form>
        {loading ? (
          <p className="py-16 text-center text-sm text-muted-market" role="status">Loading services…</p>
        ) : error ? (
          <p className="app-card mt-6 p-6 text-sm text-[var(--color-danger)]" role="alert">{error}</p>
        ) : services.length === 0 ? (
          <div className="app-card mt-6 p-10 text-center">
            <h2 className="font-bold">No active services found</h2>
            <p className="mt-2 text-sm text-muted-market">Try another keyword or category.</p>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <article key={service._id} className="app-card p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-primary)]">{service.category}</p>
                  <h2 className="mt-2 text-lg font-bold">
                    <Link to={`/services/${service._id}`} className="hover:text-[var(--color-primary)]">{service.title}</Link>
                  </h2>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-market">{service.description}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border)] pt-4">
                    <p className="text-sm font-bold">From ₹{Number(service.startingPrice).toLocaleString('en-IN')}</p>
                    <Link to={`/services/${service._id}`} className="text-sm font-bold text-[var(--color-primary)]">View</Link>
                  </div>
                </article>
              ))}
            </div>
            {pageData.pages > 1 && (
              <nav className="mt-8 flex justify-center gap-3" aria-label="Service pages">
                <Button variant="secondary" disabled={page <= 1} onClick={() => setSearchParams((current) => { const next = new URLSearchParams(current); next.set('page', String(page - 1)); return next; })}>Previous</Button>
                <span className="flex items-center text-sm text-muted-market">Page {page} of {pageData.pages}</span>
                <Button variant="secondary" disabled={page >= pageData.pages} onClick={() => setSearchParams((current) => { const next = new URLSearchParams(current); next.set('page', String(page + 1)); return next; })}>Next</Button>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
};

export default Services;
