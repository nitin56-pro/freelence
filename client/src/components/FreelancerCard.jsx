import { Link } from 'react-router-dom';
import { FaStar } from 'react-icons/fa';

const FreelancerCard = ({ profile }) => (
  <Link
    to={`/freelancers/${profile._id}`}
    className="app-card group p-5 transition hover:-translate-y-1"
  >
    <div className="flex items-center gap-3">
      {profile.avatar ? (
        <img src={profile.avatar} alt="" loading="lazy" className="h-12 w-12 rounded-xl object-cover" />
      ) : (
        <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold" aria-hidden="true">
          {profile.name?.charAt(0)?.toUpperCase() || 'F'}
        </div>
      )}
      <div className="min-w-0">
        <h3 className="truncate font-bold text-gray-900 group-hover:text-blue-600">{profile.name}</h3>
        <p className="text-xs text-gray-500">{profile.location || 'Freelancer'}</p>
      </div>
    </div>
    <p className="mt-4 min-h-10 text-sm text-gray-600 line-clamp-2">
      {profile.bio || 'Open profile to see skills and experience.'}
    </p>
    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
      <span className="flex items-center gap-1 text-sm font-bold text-amber-600">
        <FaStar aria-hidden="true" /> {Number(profile.rating || 0).toFixed(1)}
        <span className="font-normal text-gray-500">({profile.totalReviews || 0})</span>
      </span>
      {profile.hourlyRate > 0 && (
        <span className="text-sm font-bold text-gray-800">${profile.hourlyRate}/hr</span>
      )}
    </div>
    {profile.skills?.length > 0 && (
      <div className="mt-3 flex flex-wrap gap-1.5">
        {profile.skills.slice(0, 3).map((skill) => (
          <span key={skill} className="rounded-md bg-gray-100 px-2 py-1 text-[11px] font-semibold text-gray-600">
            {skill}
          </span>
        ))}
      </div>
    )}
  </Link>
);

export default FreelancerCard;
