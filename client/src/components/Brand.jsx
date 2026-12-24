import { Link } from 'react-router-dom';

const Brand = ({ inverse = false, linkTo = '/', className = '' }) => (
  <Link
    to={linkTo}
    className={`inline-flex items-center gap-2.5 ${className}`}
    aria-label="FreelanceHub home"
  >
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#155D4A" />
      <path d="M10 10.5H26V14.5H14.5V17.5H24V21.5H14.5V27H10V10.5Z" fill="white" />
      <circle cx="25.5" cy="25.5" r="3.5" fill="#D4A64A" />
    </svg>
    <span className={`text-[19px] font-extrabold tracking-[-0.035em] ${inverse ? 'text-white' : 'text-[var(--color-text)]'}`}>
      Freelance<span className="text-[var(--color-primary)]">Hub</span>
    </span>
  </Link>
);

export default Brand;
