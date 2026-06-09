import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/** App shell: top navigation + routed page content. Nav links adapt to the
 * auth state and role. */
export function Layout() {
  const { user, isAuthenticated, isSeller, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="app">
      <header className="nav">
        <NavLink to="/" className="nav__brand">
          Marketplace
        </NavLink>
        <nav className="nav__links">
          <NavLink to="/" end>
            Catalog
          </NavLink>
          {isAuthenticated && <NavLink to="/cart">Cart</NavLink>}
          {isAuthenticated && <NavLink to="/orders">Orders</NavLink>}
          {isSeller && <NavLink to="/seller">Seller</NavLink>}
        </nav>
        <div className="nav__auth">
          {isAuthenticated ? (
            <>
              <span className="nav__user">
                {user?.name} <span className="badge">{user?.role}</span>
              </span>
              <button type="button" className="btn btn--ghost" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register" className="btn btn--primary">
                Register
              </NavLink>
            </>
          )}
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
