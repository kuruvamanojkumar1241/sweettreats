import { Link, NavLink } from 'react-router'
import {
  FaBoxOpen,
  FaChartBar,
  FaSearch,
  FaShoppingCart,
  FaSignOutAlt,
  FaStore,
} from 'react-icons/fa'

export default function Navbar({ user, cartCount, onLogout }) {
  const isSeller = user?.user_type === 'seller'

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand-link">
          <div className="brand-logo-icon">
            <img
              src="/images/pastry-cupcake.jpg"
              alt="SweetTreats"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
          <div>
            <div className="brand-title">
              Sweet<span>Treats</span>
            </div>
            <div className="brand-tagline">Bake Happiness, Share Sweetness</div>
          </div>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className="nav-link">
            Home
          </NavLink>
          <NavLink to="/products" className="nav-link">
            Menu
          </NavLink>

          {user && (
            <>
              <NavLink to="/cart" className="nav-link">
                <FaShoppingCart size={14} />
                Cart
                {cartCount > 0 && <span className="nav-badge">{cartCount}</span>}
              </NavLink>
              <NavLink to="/orders" className="nav-link">
                <FaBoxOpen size={14} />
                My Orders
              </NavLink>
            </>
          )}

          {isSeller && (
            <>
              <NavLink to="/seller" end className="nav-link">
                <FaChartBar size={14} />
                Dashboard
              </NavLink>
              <NavLink to="/seller/products" className="nav-link">
                <FaStore size={14} />
                My Products
              </NavLink>
              <NavLink to="/seller/orders" className="nav-link">
                Seller Orders
              </NavLink>
            </>
          )}
        </nav>

        <div className="nav-links">
          <Link to="/products" className="nav-link" title="Search bakery menu" aria-label="Search menu">
            <FaSearch size={14} />
          </Link>

          {user ? (
            <>
              <span className="nav-user-pill">
                {user.username} · {user.user_type}
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
                <FaSignOutAlt size={13} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
