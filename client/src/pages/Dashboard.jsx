import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaArrowRight,
  FaBriefcase,
  FaFileAlt,
  FaPaperPlane,
  FaPlus,
  FaStar,
  FaUsers
} from 'react-icons/fa';
import { AuthContext } from '../context/AuthContextValue';
import api from '../utils/api';
import Button from '../components/Button';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [items, setItems] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!user?.role) return () => {};

    const load = async () => {
      try {
        if (user.role === 'client') {
          const [jobsResponse, contractsResponse] = await Promise.all([
            api.get('/jobs/my-jobs'),
            api.get('/contracts/my-contracts')
          ]);
          if (active) {
            setItems(jobsResponse.data);
            setContracts(contractsResponse.data);
          }
        } else if (user.role === 'freelancer') {
          const [proposalsResponse, contractsResponse] = await Promise.all([
            api.get('/proposals/my-proposals'),
            api.get('/contracts/my-contracts')
          ]);
          if (active) {
            setItems(proposalsResponse.data);
            setContracts(contractsResponse.data);
          }
        } else if (user.role === 'admin') {
          const response = await api.get('/admin/stats');
          if (active) setAdminStats(response.data);
        }
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load dashboard data');
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [user?.role]);

  const openProjects = items.filter((job) => job.status === 'open').length;
  const activeProjects = items.filter((job) => job.status === 'in-progress').length;
  const receivedProposals = items.reduce((total, job) => total + (job.proposalsCount || 0), 0);
  const pendingProposals = items.filter((proposal) => proposal.status === 'pending').length;
  const acceptedProposals = items.filter((proposal) => proposal.status === 'accepted').length;

  const metrics = user?.role === 'client'
    ? [
        { label: 'Open projects', value: openProjects, icon: FaBriefcase },
        { label: 'Active projects', value: activeProjects, icon: FaFileAlt },
        { label: 'Received proposals', value: receivedProposals, icon: FaPaperPlane }
      ]
    : user?.role === 'freelancer'
      ? [
          { label: 'Pending proposals', value: pendingProposals, icon: FaPaperPlane },
          { label: 'Accepted proposals', value: acceptedProposals, icon: FaFileAlt },
          { label: 'Active contracts', value: contracts.filter((contract) => contract.status === 'active').length, icon: FaBriefcase }
        ]
      : [
          { label: 'Users', value: adminStats?.users || 0, icon: FaUsers },
          { label: 'Projects', value: adminStats?.jobs || 0, icon: FaBriefcase },
          { label: 'Proposals', value: adminStats?.proposals || 0, icon: FaPaperPlane },
          { label: 'Reviews', value: adminStats?.reviews || 0, icon: FaStar }
        ];

  return (
    <div className="app-muted min-h-screen py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="app-card flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">
              {user?.role || 'Member'} workspace
            </p>
            <h1 className="mt-2 text-3xl font-extrabold">Welcome back, {user?.name || 'member'}.</h1>
            <p className="mt-2 text-sm text-muted-market">
              Review your current marketplace activity and next actions.
            </p>
          </div>
          {user?.role === 'client' && (
            <Link to="/post-job">
              <Button size="lg">
                <FaPlus aria-hidden="true" />
                Post a project
              </Button>
            </Link>
          )}
          {user?.role === 'freelancer' && (
            <Link to="/jobs">
              <Button size="lg">
                Browse projects
                <FaArrowRight className="text-xs" aria-hidden="true" />
              </Button>
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin">
              <Button size="lg">Open admin console</Button>
            </Link>
          )}
        </header>

        {error && (
          <p className="mt-5 rounded-xl border border-[color:var(--color-danger)]/20 bg-[var(--color-surface)] p-4 text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        )}

        {!loading && (
          <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Workspace overview">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <article key={metric.label} className="app-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">{metric.label}</p>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                      <Icon aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-4 text-3xl font-extrabold">{metric.value}</p>
                </article>
              );
            })}
          </section>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-muted-market" role="status">Loading workspace…</div>
        ) : (
          <>
            {user?.role === 'client' && (
              <section className="mt-8">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Project management</p>
                    <h2 className="mt-2 text-2xl font-extrabold">Posted projects</h2>
                  </div>
                  <Link to="/post-job" className="hidden text-sm font-bold text-[var(--color-primary)] sm:block">Create another</Link>
                </div>
                {items.length === 0 ? (
                  <EmptyState
                    title="No projects posted yet"
                    message="Publish a clear brief to begin receiving proposals."
                    action="/post-job"
                    actionLabel="Post your first project"
                  />
                ) : (
                  <div className="mt-5 grid gap-5 md:grid-cols-2">
                    {items.map((job) => (
                      <article key={job._id} className="app-card p-5">
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-primary)]">{job.category}</p>
                        <h3 className="mt-2 text-lg font-bold">
                          <Link to={`/jobs/${job._id}`} className="hover:text-[var(--color-primary)]">{job.title}</Link>
                        </h3>
                        <p className="mt-3 text-sm text-muted-market">₹{Number(job.budgetMin).toLocaleString('en-IN')}–₹{Number(job.budgetMax).toLocaleString('en-IN')}</p>
                        <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border)] pt-4 text-xs">
                          <span className="font-bold capitalize">{job.status}</span>
                          <Link to={`/jobs/${job._id}`} className="font-bold text-[var(--color-primary)]">View project</Link>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {user?.role === 'freelancer' && (
              <section className="mt-8">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Proposal activity</p>
                  <h2 className="mt-2 text-2xl font-extrabold">Submitted proposals</h2>
                </div>
                {items.length === 0 ? (
                  <EmptyState
                    title="No proposals submitted"
                    message="Browse open projects and submit a focused proposal."
                    action="/jobs"
                    actionLabel="Browse projects"
                  />
                ) : (
                  <div className="mt-5 space-y-4">
                    {items.map((proposal) => (
                      <article key={proposal._id} className="app-card p-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-primary)]">
                              {proposal.job?.category || 'Project'}
                            </p>
                            <h3 className="mt-2 text-lg font-bold">
                              <Link to={`/jobs/${proposal.job?._id || proposal.job}`} className="hover:text-[var(--color-primary)]">
                                {proposal.job?.title || 'Project details'}
                              </Link>
                            </h3>
                          </div>
                          <span className="w-fit rounded-full border border-[var(--color-border)] px-3 py-1 text-xs font-bold capitalize">
                            {proposal.status}
                          </span>
                        </div>
                        <div className="mt-5 grid gap-3 border-t border-[var(--color-border)] pt-4 text-sm text-muted-market sm:grid-cols-2">
                          <p>Bid: <strong className="text-[var(--color-text)]">₹{Number(proposal.proposedBudget).toLocaleString('en-IN')}</strong></p>
                          <p>Delivery: <strong className="text-[var(--color-text)]">{proposal.deliveryDays} days</strong></p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {contracts.length > 0 && (
              <section className="mt-8">
                <h2 className="text-2xl font-extrabold">Contracts</h2>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {contracts.map((contract) => (
                    <article key={contract._id} className="app-card p-5">
                      <p className="font-bold">{contract.job?.title || 'Marketplace contract'}</p>
                      <p className="mt-2 text-sm text-muted-market">
                        ₹{Number(contract.amount).toLocaleString('en-IN')} · <span className="capitalize">{contract.status}</span>
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const EmptyState = ({ title, message, action, actionLabel }) => (
  <div className="app-card mt-5 p-10 text-center">
    <h3 className="text-lg font-bold">{title}</h3>
    <p className="mx-auto mt-2 max-w-md text-sm text-muted-market">{message}</p>
    <Link to={action}>
      <Button size="lg" className="mt-6">{actionLabel}</Button>
    </Link>
  </div>
);

export default Dashboard;
