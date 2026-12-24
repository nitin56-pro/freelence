import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaArrowLeft, FaMapMarkerAlt, FaStar, FaUserCircle } from 'react-icons/fa';
import api from '../utils/api';

const FreelancerProfile = () => {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get(`/users/${id}`),
      api.get(`/reviews/user/${id}`)
    ]).then(([profileResponse, reviewsResponse]) => {
      if (!active) return;
      setProfile(profileResponse.data);
      setReviews(reviewsResponse.data);
    }).catch((requestError) => {
      if (active) {
        setError(requestError.response?.data?.message || 'Could not load this freelancer profile.');
      }
    });

    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <main className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Profile unavailable</h1>
        <p className="mt-2 text-gray-600">{error}</p>
        <Link to="/" className="mt-6 text-blue-600 font-semibold">Back to home</Link>
      </main>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center" role="status" aria-label="Loading profile">
        <div className="w-9 h-9 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 py-10 sm:py-14">
      <div className="container mx-auto max-w-4xl px-4">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-blue-600">
          <FaArrowLeft /> Back to FreelanceHub
        </Link>

        <section className="mt-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            {profile.avatar ? (
              <img src={profile.avatar} alt="" className="h-24 w-24 rounded-2xl object-cover" />
            ) : (
              <FaUserCircle className="h-24 w-24 text-blue-200" aria-hidden="true" />
            )}
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Freelancer profile</p>
              <h1 className="mt-1 text-3xl font-black text-gray-900">{profile.name}</h1>
              {profile.location && (
                <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                  <FaMapMarkerAlt /> {profile.location}
                </p>
              )}
              <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-amber-600">
                <FaStar />
                <span>{Number(profile.rating || 0).toFixed(1)} ({profile.totalReviews || 0} reviews)</span>
              </div>
            </div>
            {profile.hourlyRate > 0 && (
              <div className="rounded-2xl bg-blue-50 px-5 py-4">
                <p className="text-xs font-semibold uppercase text-blue-600">Hourly rate</p>
                <p className="mt-1 text-2xl font-black text-gray-900">${profile.hourlyRate}<span className="text-sm font-medium text-gray-500"> / hr</span></p>
              </div>
            )}
          </div>

          {profile.bio && (
            <div className="mt-8 border-t border-gray-100 pt-7">
              <h2 className="text-lg font-bold text-gray-900">About</h2>
              <p className="mt-3 whitespace-pre-line leading-7 text-gray-600">{profile.bio}</p>
            </div>
          )}

          {profile.skills?.length > 0 && (
            <div className="mt-8">
              <h2 className="text-lg font-bold text-gray-900">Skills</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <span key={skill} className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-bold text-gray-900">Client reviews</h2>
          {reviews.length ? (
            <div className="mt-4 space-y-4">
              {reviews.map((review) => (
                <article key={review._id} className="rounded-2xl border border-gray-200 bg-white p-5">
                  <div className="flex items-center justify-between gap-4">
                    <p className="font-semibold text-gray-900">{review.reviewer?.name || 'Client'}</p>
                    <p className="flex items-center gap-1 text-sm font-bold text-amber-600">
                      <FaStar /> {review.rating}/5
                    </p>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-gray-600">{review.comment}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-3 rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-sm text-gray-500">
              No client reviews yet.
            </p>
          )}
        </section>
      </div>
    </main>
  );
};

export default FreelancerProfile;
