import { useLocation } from 'react-router-dom';

const STANDALONE = ['/login', '/register'];

export default function Footer() {
  const location = useLocation();
  if (STANDALONE.includes(location.pathname)) return null;

  return (
    <footer style={{ background: '#14305f' }} className="mt-auto">
      <div className="max-w-screen-xl mx-auto px-6 py-3 flex items-center justify-between">
        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>
          FDR Portal — Security Deposit Management System
        </p>
        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
          Prototype — not an official government website
        </p>
      </div>
    </footer>
  );
}
