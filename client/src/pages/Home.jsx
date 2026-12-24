import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FaArrowRight,
  FaCheck,
  FaCode,
  FaPenNib,
  FaPaintBrush,
  FaMobileAlt,
  FaSearch,
  FaStar,
  FaShieldAlt
} from 'react-icons/fa';
import api from '../utils/api';
import FreelancerCard from '../components/FreelancerCard';
import JobCard from '../components/JobCard';
import Button from '../components/Button';

const categories = [
  {
    name: 'Web Development',
    description: 'Websites, applications and APIs',
    icon: FaCode,
    image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85'
  },
  {
    name: 'Design',
    description: 'Products, brands and digital experiences',
    icon: FaPaintBrush,
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=85'
  },
  {
    name: 'Mobile App',
    description: 'Native and cross-platform products',
    icon: FaMobileAlt,
    image: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=900&q=85'
  },
  {
    name: 'Writing',
    description: 'Content, documentation and strategy',
    icon: FaPenNib,
    image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=85'
  }
];

const Home = () => {
  const [query, setQuery] = useState('');
  const [freelancers, setFreelancers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState('loading');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/users/freelancers?page=1'),
      api.get('/jobs'),
      api.get('/reviews/recent')
    ])
      .then(([freelancerResponse, jobResponse, reviewResponse]) => {
        if (!active) return;
        setFreelancers(
          Array.isArray(freelancerResponse.data?.freelancers)
            ? freelancerResponse.data.freelancers
            : []
        );
        setProjects(Array.isArray(jobResponse.data) ? jobResponse.data.slice(0, 4) : []);
        setReviews(Array.isArray(reviewResponse.data) ? reviewResponse.data.slice(0, 3) : []);
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/jobs?keyword=${encodeURIComponent(trimmed)}` : '/jobs');
  };

  return (
    <div className="overflow-hidden">
      <section className="border-b border-[var(--color-border)] app-muted">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:px-8 lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-bold text-[var(--color-primary)]">
              <FaShieldAlt aria-hidden="true" />
              Independent talent, professional outcomes
            </div>
            <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-[64px]">
              Build the right team for work that matters.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-muted-market sm:text-lg">
              Find experienced specialists, compare clear proposals and manage projects with an accountable, role-based workflow.
            </p>

            <form onSubmit={submitSearch} className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-card)] sm:flex-row">
              <label htmlFor="marketplace-search" className="sr-only">Search projects</label>
              <div className="flex min-h-11 flex-1 items-center px-3">
                <FaSearch className="mr-3 text-muted-market" aria-hidden="true" />
                <input
                  id="marketplace-search"
                  type="search"
                  value={query}
                  maxLength={80}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search projects, skills or categories"
                  className="w-full border-0 bg-transparent text-sm outline-none"
                />
              </div>
              <Button type="submit" size="lg" className="sm:w-auto">
                Search projects
                <FaArrowRight className="text-xs" aria-hidden="true" />
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap gap-2">
              {['React', 'UI/UX', 'Mobile apps', 'Technical writing'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/jobs?keyword=${encodeURIComponent(term)}`)}
                  className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-muted-market hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <aside className="relative hidden min-h-[480px] lg:block" aria-label="Marketplace workspace preview">
            <div className="absolute inset-y-0 right-0 w-[88%] overflow-hidden rounded-[28px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-float)]">
              <img
                src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=85"
                alt="A professional team collaborating around a laptop"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101512]/55 via-transparent to-transparent" />
            </div>
            <div className="absolute bottom-7 left-0 w-[66%] app-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Project workspace</p>
                  <p className="mt-1 font-bold">A clear path to delivery</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  <FaCheck aria-hidden="true" />
                </span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                <div className="h-full w-3/4 rounded-full bg-[var(--color-primary)]" />
              </div>
              <p className="mt-2 text-xs text-muted-market">Scope, proposals and project status in one place</p>
            </div>
          </aside>
        </div>
      </section>

      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)] py-16">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Popular expertise</p>
              <h2 className="mt-2 text-3xl font-extrabold">Explore services and project categories</h2>
            </div>
            <Link to="/jobs" className="hidden items-center gap-2 text-sm font-bold text-[var(--color-primary)] sm:flex">
              View all projects <FaArrowRight className="text-xs" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.name}
                  to={`/jobs?category=${encodeURIComponent(category.name)}`}
                  className="group overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] transition hover:-translate-y-1 hover:border-[var(--color-primary)] hover:shadow-[var(--shadow-card)]"
                >
                  <div className="h-36 overflow-hidden">
                    <img
                      src={category.image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                        <Icon aria-hidden="true" />
                      </span>
                      <h3 className="font-bold">{category.name}</h3>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-muted-market">{category.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {freelancers.length > 0 && (
        <section className="bg-[var(--color-bg)] py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Talent directory</p>
                <h2 className="mt-2 text-3xl font-extrabold">Featured independent professionals</h2>
              </div>
              <Link to="/freelancers" className="hidden text-sm font-bold text-[var(--color-primary)] sm:block">
                Browse all freelancers
              </Link>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {freelancers.slice(0, 4).map((profile) => (
                <FreelancerCard key={profile._id} profile={profile} />
              ))}
            </div>
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Open opportunities</p>
              <h2 className="mt-2 text-3xl font-extrabold">Current project briefs</h2>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {projects.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
          </div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="bg-[var(--color-surface-muted)] py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Published feedback</p>
              <h2 className="mt-2 text-3xl font-extrabold">Recent project reviews</h2>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.map((review) => (
                <article key={review._id} className="app-card p-6">
                  <div className="flex items-center gap-1 text-[var(--color-accent)]" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }, (_, index) => (
                      <FaStar key={index} className={index < review.rating ? '' : 'opacity-20'} />
                    ))}
                  </div>
                  <p className="mt-5 min-h-20 text-sm leading-6">{review.comment}</p>
                  <p className="mt-5 text-sm font-bold">{review.reviewer?.name || 'Marketplace member'}</p>
                  {review.job?.title && <p className="mt-1 text-xs text-muted-market">{review.job.title}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-[var(--color-primary)] py-16 text-white">
        <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">Start a project</p>
            <h2 className="mt-2 max-w-2xl text-3xl font-extrabold">Turn a clear brief into meaningful work.</h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/post-job" className="inline-flex h-12 items-center justify-center rounded-xl bg-white px-5 text-sm font-bold text-[var(--color-primary)]">
              Post a project
            </Link>
            <Link to="/freelancers" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/30 px-5 text-sm font-bold text-white">
              Explore talent
            </Link>
          </div>
        </div>
      </section>

      {status === 'error' && (
        <p className="mx-auto max-w-[1240px] px-4 py-4 text-sm text-muted-market" role="status">
          Some marketplace content is temporarily unavailable.
        </p>
      )}
    </div>
  );
};

export default Home;
