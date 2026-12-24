import { Link } from 'react-router-dom';
import Brand from './Brand';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#111713] text-white py-12 border-t border-white/10">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 pb-8 border-b border-gray-800">
          <div className="md:col-span-2">
            <Brand inverse className="mb-3" />
            <p className="text-gray-400 text-sm max-w-sm leading-relaxed">
              A focused marketplace for independent professionals and the teams that hire them.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/jobs" className="hover:text-white transition">Browse Jobs</Link></li>
              <li><Link to="/freelancers" className="hover:text-white transition">Find Freelancers</Link></li>
              <li><Link to="/post-job" className="hover:text-white transition">Post a Project</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Create Account</Link></li>
              <li><Link to="/login" className="hover:text-white transition">User Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">For everyone</h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              Explore public profiles and project listings. Accounts unlock proposals, project management, and role-based workspaces.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-400">
              <Link to="/privacy" className="hover:text-white">Privacy</Link>
              <Link to="/terms" className="hover:text-white">Terms</Link>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-center text-xs text-gray-500 gap-4">
          <p>&copy; {year} FreelanceHub. All rights reserved.</p>
          <p className="text-gray-400">Built for independent work.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
