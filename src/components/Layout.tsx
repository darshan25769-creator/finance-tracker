import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  BookOpen,
  BarChart2,
  Target,
  Settings,
} from 'lucide-react';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/add', icon: PlusCircle, label: 'Add Transaction' },
  { to: '/ledger', icon: BookOpen, label: 'Ledger' },
  { to: '/insights', icon: BarChart2, label: 'Insights' },
  { to: '/goals', icon: Target, label: 'Goals' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

function KeyboardShortcuts() { useKeyboardShortcuts(); return null; }

export default function Layout() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <KeyboardShortcuts />
      <nav className="desktop-nav" style={{
        width: 200,
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        position: 'fixed',
        top: 0,
        left: 0,
        bottom: 0,
        padding: '12px 8px',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        zIndex: 90,
        overflowY: 'auto',
      }}>
        <div style={{
          padding: '12px 12px 20px',
          fontFamily: 'IBM Plex Mono, monospace',
          fontWeight: 700,
          fontSize: 14,
          color: 'var(--accent-green)',
          letterSpacing: '0.08em',
          borderBottom: '1px solid var(--border)',
          marginBottom: 8,
        }}>
          FINANCE<br />TRACKER
        </div>

        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 8,
              cursor: 'pointer',
              color: isActive ? 'var(--accent-green)' : 'var(--text-secondary)',
              fontSize: 13,
              fontWeight: 500,
              borderLeft: `3px solid ${isActive ? 'var(--accent-green)' : 'transparent'}`,
              background: isActive ? 'rgba(0,229,160,0.06)' : 'transparent',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
              minHeight: 44,
            })}
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      <main className="main-content" style={{
        marginLeft: 200,
        flex: 1,
        padding: 24,
        minHeight: '100vh',
      }}>
        <div style={{ maxWidth: 900 }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
