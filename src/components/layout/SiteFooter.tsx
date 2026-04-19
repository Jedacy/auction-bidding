import { useState } from 'react';
import { Link } from 'react-router-dom';
import ListItemModal from '../ListItemModal';
import Logo from '../../assets/Logo.png';

export default function SiteFooter() {
  const [listModalOpen, setListModalOpen] = useState(false);

  return (
    <>
      <footer className="border-t border-line bg-surface/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="space-y-4">
            <img src={Logo} alt="Gold Coast Auctions" className="h-10 w-auto" />
            <p className="max-w-lg text-sm leading-7 text-muted">
              A live-first marketplace for notable objects, hosted sales, and beautifully paced bidding rooms.
            </p>
            <p className="text-xs text-muted/70">© 2026 Gold Coast Auctions. Editorial live auctions.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
            <Link to="/" className="nav-link">Home</Link>
            <Link to="/auctions" className="nav-link">Auctions</Link>
            <Link to="/dashboard" className="nav-link">Host desk</Link>
            <Link to="/auth" className="nav-link">Access</Link>
            <button
              type="button"
              className="nav-link cursor-pointer border-0 bg-transparent p-0"
              onClick={() => setListModalOpen(true)}
            >
              List your item
            </button>
          </div>
        </div>
      </footer>

      {listModalOpen ? <ListItemModal onClose={() => setListModalOpen(false)} /> : null}
    </>
  );
}
