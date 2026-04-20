import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, BookOpen, BarChart2, Settings, Plus } from 'lucide-react';

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/ledger',    icon: BookOpen,        label: 'Ledger' },
  { to: '/add',       icon: Plus,            label: 'Add',   center: true },
  { to: '/insights',  icon: BarChart2,       label: 'Charts' },
  { to: '/settings',  icon: Settings,        label: 'Settings' },
];

export default function MobileNav() {
  const [hidden, setHidden] = useState(false);

  // Hide when software keyboard opens (visualViewport shrinks)
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    function onResize() {
      setHidden((window.innerHeight - (vv?.height ?? window.innerHeight)) > 120);
    }
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  if (hidden) return null;

  return (
    <nav className="mobile-nav" style={{
      position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 200,
      background: 'var(--bg-secondary)',
      borderTop: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      height: 64, paddingBottom: 'env(safe-area-inset-bottom)',
    }}>
      {NAV.map(({ to, icon: Icon, label, center }) => (
        <NavLink
          key={to}
          to={to}
          style={({ isActive }) =>
            center
              ? {
                  flex: 1, display: 'flex', justifyContent: 'center',
                  textDecoration: 'none',
                }
              : {
                  flex: 1, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', gap: 3,
                  textDecoration: 'none',
                  color: isActive ? 'var(--accent-green)' : 'var(--text-muted)',
                  fontSize: 10, paddingTop: 4,
                }
          }
        >
          {() =>
            center ? (
              <div style={{
                width: 48, height: 48, borderRadius: '50%',
                background: 'var(--accent-green)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 8,
                boxShadow: '0 2px 12px rgba(0,229,160,0.4)',
              }}>
                <Icon size={22} color="#000" />
              </div>
            ) : (
              <>
                <Icon size={20} />
                <span>{label}</span>
              </>
            )
          }
        </NavLink>
      ))}
    </nav>
  );
}
