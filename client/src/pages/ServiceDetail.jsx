import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContextValue';
import api from '../utils/api';
import toast from 'react-hot-toast';
import Button from '../components/Button';

const ServiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportDescription, setReportDescription] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/services/${id}`)
      .then((response) => {
        if (active) setService(response.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Service unavailable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <div className="app-muted min-h-[60vh] py-20 text-center text-muted-market">Loading service…</div>;
  if (error) return <div className="app-muted min-h-[60vh] py-20 text-center">{error}</div>;
  if (!service) return null;

  const submitReport = async (event) => {
    event.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await api.post('/moderation/reports', {
        reportedService: id,
        reason: 'other',
        description: reportDescription
      });
      setReportDescription('');
      toast.success('Report submitted for administrator review');
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Unable to submit report');
    }
  };

  return (
    <div className="app-muted min-h-screen py-10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[1fr_340px]">
        <article className="app-card p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">{service.category}</p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{service.title}</h1>
          <p className="mt-6 whitespace-pre-wrap leading-7 text-muted-market">{service.description}</p>
          {service.skills?.length > 0 && (
            <div className="mt-8 border-t border-[var(--color-border)] pt-6">
              <h2 className="text-sm font-bold">Skills</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {service.skills.map((skill) => (
                  <span key={skill} className="rounded-full border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </article>
        <aside className="app-card h-fit p-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-market">Starting at</p>
          <p className="mt-2 text-3xl font-extrabold">₹{Number(service.startingPrice).toLocaleString('en-IN')}</p>
          <p className="mt-2 text-sm text-muted-market">Delivery within {service.deliveryDays} days</p>
          {service.freelancer && (
            <div className="mt-6 border-t border-[var(--color-border)] pt-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-market">Freelancer</p>
              <Link to={`/freelancers/${service.freelancer._id}`} className="mt-3 flex items-center gap-3 font-bold hover:text-[var(--color-primary)]">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  {service.freelancer.name?.charAt(0)?.toUpperCase()}
                </span>
                {service.freelancer.name}
              </Link>
            </div>
          )}
          <Link to="/jobs" className="mt-6 block">
            <Button size="lg" className="w-full">Discuss a project</Button>
          </Link>
          {user && (
            <form onSubmit={submitReport} className="mt-6 border-t border-[var(--color-border)] pt-5">
              <h2 className="text-sm font-bold">Report this service</h2>
              <textarea required maxLength={2000} rows={3} value={reportDescription} onChange={(event) => setReportDescription(event.target.value)} className="app-input mt-3 resize-y" placeholder="Describe the concern" />
              <button type="submit" className="mt-3 w-full rounded-xl border border-[color:var(--color-danger)]/30 px-4 py-2 text-xs font-bold text-[var(--color-danger)]">Submit report</button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
};

export default ServiceDetail;
