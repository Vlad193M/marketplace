import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../api/cart';

/** Cart nav link with a live item-count chip. Rendered only for authenticated
 * users, so the cart query never runs for guests. */
function CartNavLink() {
  const cart = useCart();
  const count = cart.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  return (
    <NavLink to="/cart" className={navLinkClass}>
      Cart
      {count > 0 && <span className="nav__count">{count}</span>}
    </NavLink>
  );
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'nav__link active' : 'nav__link';

/** App shell: sticky header (wordmark + nav + cart count + user menu), routed
 * page content, and a quiet footer. Nav adapts to auth state and role. */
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
        <div className="nav__inner">
          <NavLink to="/" className="nav__brand">
            <span className="nav__brand-mark" aria-hidden="true" />
            Market Hall
          </NavLink>
          <nav className="nav__links" aria-label="Primary">
            <NavLink to="/" end className={navLinkClass}>
              Catalog
            </NavLink>
            {isAuthenticated && <CartNavLink />}
            {isAuthenticated && (
              <NavLink to="/orders" className={navLinkClass}>
                Orders
              </NavLink>
            )}
            {isSeller && (
              <NavLink to="/seller" className={navLinkClass}>
                Seller
              </NavLink>
            )}
          </nav>
          <div className="nav__auth">
            {isAuthenticated ? (
              <>
                <span className="nav__user">
                  <strong>{user?.name}</strong>
                  <span className="badge">{user?.role}</span>
                </span>
                <button type="button" className="btn btn--ghost" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navLinkClass}>
                  Log in
                </NavLink>
                <NavLink to="/register" className="btn btn--primary">
                  Register
                </NavLink>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer__inner">
          <span className="footer__brand">Market Hall</span>
          <span>Independent sellers, one trusted checkout.</span>
        </div>
      </footer>
    </div>
  );
}
