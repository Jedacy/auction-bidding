import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ListItemModal from '../ListItemModal';
import Logo from '../../assets/Logo.png';

export default function SiteHeader() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [listModalOpen, setListModalOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img src={Logo} alt="Gold Coast Auctions" className="h-10 w-auto" />
            <span className="font-display text-xl leading-none text-ink hidden sm:block">Gold Coast Auctions</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <NavLink to="/" className="nav-link">Home</NavLink>
            <NavLink to="/auctions" className="nav-link">Auctions</NavLink>
            {profile && (profile.role === 'host' || profile.role === 'admin') ? (
              <NavLink to="/dashboard" className="nav-link nav-link--accent">
                Host desk
              </NavLink>
            ) : null}
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="button button--ghost hidden md:inline-flex"
              onClick={() => setListModalOpen(true)}
            >
              List an item
            </button>
            {profile ? (
              <>
                <button type="button" className="button button--ghost hidden sm:inline-flex" onClick={() => navigate('/auctions')}>
                  {profile.publicAlias}
                </button>
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => { void signOut(); }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <button type="button" className="button button--primary" onClick={() => navigate('/auth')}>
                Enter marketplace
              </button>
            )}
          </div>
        </div>
      </header>

      {listModalOpen ? <ListItemModal onClose={() => setListModalOpen(false)} /> : null}
    </>
  );
}
