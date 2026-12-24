import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContextValue';
import api from '../utils/api';
import Button from '../components/Button';

const PostService = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    skills: '',
    startingPrice: '',
    deliveryDays: '7',
    status: 'draft'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user?.role !== 'freelancer') {
    return (
      <div className="app-muted min-h-screen flex items-center justify-center px-4">
        <div className="app-card max-w-md p-8 text-center">
          <h1 className="text-2xl font-extrabold">Freelancer access required</h1>
          <p className="mt-3 text-sm text-muted-market">Only freelancer accounts can publish service listings.</p>
        </div>
      </div>
    );
  }

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post('/services', {
        ...form,
        skills: form.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        startingPrice: Number(form.startingPrice),
        deliveryDays: Number(form.deliveryDays)
      });
      navigate(form.status === 'active' ? `/services/${response.data._id}` : '/dashboard');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to publish service');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-muted min-h-screen py-10">
      <div className="mx-auto max-w-3xl px-4">
        <div className="app-card p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Freelancer workspace</p>
          <h1 className="mt-2 text-3xl font-extrabold">Create a service</h1>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="service-title" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Title</label>
              <input id="service-title" required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="app-input mt-2" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="service-category" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Category</label>
                <select id="service-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="app-input mt-2">
                  <option>Web Development</option>
                  <option>Mobile App</option>
                  <option>Design</option>
                  <option>Writing</option>
                  <option>DevOps &amp; Cloud</option>
                  <option>AI &amp; Data Science</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="service-status" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Publishing status</label>
                <select id="service-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="app-input mt-2">
                  <option value="draft">Draft</option>
                  <option value="active">Publish immediately</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="service-description" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Description</label>
              <textarea id="service-description" required rows={6} maxLength={5000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="app-input mt-2 resize-y" />
            </div>
            <div>
              <label htmlFor="service-skills" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Skills, comma separated</label>
              <input id="service-skills" value={form.skills} onChange={(event) => setForm({ ...form, skills: event.target.value })} className="app-input mt-2" placeholder="React, Figma, APIs" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="service-price" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Starting price (INR)</label>
                <input id="service-price" type="number" required min="0" step="1" value={form.startingPrice} onChange={(event) => setForm({ ...form, startingPrice: event.target.value })} className="app-input mt-2" />
              </div>
              <div>
                <label htmlFor="service-days" className="text-xs font-bold uppercase tracking-[0.12em] text-muted-market">Delivery days</label>
                <input id="service-days" type="number" required min="1" max="365" value={form.deliveryDays} onChange={(event) => setForm({ ...form, deliveryDays: event.target.value })} className="app-input mt-2" />
              </div>
            </div>
            {error && <p className="text-sm text-[var(--color-danger)]" role="alert">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Saving…' : form.status === 'active' ? 'Publish service' : 'Save draft'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PostService;
