import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router'
import {
  apiFetch,
  clearTokens,
  getAccessToken,
  getRefreshToken,
} from './api'
import Navbar from './components/Navbar'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Home from './pages/Home'
import Login from './pages/Login'
import MyOrders from './pages/MyOrders'
import NotFound from './pages/NotFound'
import OrderDetail from './pages/OrderDetail'
import ProductDetail from './pages/ProductDetail'
import Products from './pages/Products'
import Register from './pages/Register'
import SellerDashboard from './pages/SellerDashboard'
import SellerOrders from './pages/SellerOrders'
import SellerProductForm from './pages/SellerProductForm'
import SellerProducts from './pages/SellerProducts'

const EMPTY_CART = { id: null, items: [], totalItems: 0, totalPrice: 0 }

const formatCartItem = row => ({
  id: row.id,
  productId: row.product,
  title: row.product_title,
  brand: row.product_brand,
  weight: row.product_weight,
  price: Number(row.product_price),
  imageUrl: row.product_image_url,
  isEggless: Boolean(row.product_is_eggless),
  quantity: row.quantity,
})

function AppRoutes() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [cart, setCart] = useState(EMPTY_CART)
  const [cartLoading, setCartLoading] = useState(false)
  const [toast, setToast] = useState('')

  const showToast = message => {
    setToast(message)
    setTimeout(() => {
      setToast(prev => (prev === message ? '' : prev))
    }, 3000)
  }

  const getCart = useCallback(async () => {
    const token = getAccessToken()
    if (!token) {
      setCart(EMPTY_CART)
      return
    }
    setCartLoading(true)
    try {
      const res = await apiFetch('/api/cart/')
      if (!res.ok) {
        setCart(EMPTY_CART)
        return
      }
      const data = await res.json()
      setCart({
        id: data.id,
        items: (data.items || []).map(formatCartItem),
        totalItems: data.total_items || 0,
        totalPrice: Number(data.total_price || 0),
      })
    } catch {
      setCart(EMPTY_CART)
    } finally {
      setCartLoading(false)
    }
  }, [])

  const loadSession = useCallback(async () => {
    const token = getAccessToken()
    if (!token) {
      setUser(null)
      setCart(EMPTY_CART)
      setAuthLoading(false)
      return
    }
    setAuthLoading(true)
    try {
      const res = await apiFetch('/api/users/me/')
      if (!res.ok) {
        clearTokens()
        setUser(null)
        setCart(EMPTY_CART)
        return
      }
      const userData = await res.json()
      setUser(userData)
      await getCart()
    } catch {
      setUser(null)
      setCart(EMPTY_CART)
    } finally {
      setAuthLoading(false)
    }
  }, [getCart])

  useEffect(() => {
    loadSession()
  }, [loadSession])

  const handleLogout = async () => {
    const refresh = getRefreshToken()
    try {
      await apiFetch('/api/users/logout/', {
        method: 'POST',
        body: JSON.stringify({ refresh }),
      })
    } catch {
      // Clear local session even if server is unreachable
    } finally {
      clearTokens()
      setUser(null)
      setCart(EMPTY_CART)
      navigate('/login')
    }
  }

  const addToCart = async (productId, quantity = 1) => {
    if (!getAccessToken()) {
      navigate('/login')
      return
    }
    const res = await apiFetch('/api/cart/add/', {
      method: 'POST',
      body: JSON.stringify({ product: productId, quantity }),
    })
    if (res.status === 401) {
      navigate('/login')
      return
    }
    if (res.ok) {
      await getCart()
      showToast('Added to cart!')
    } else {
      const err = await res.json().catch(() => ({}))
      showToast(err.detail || 'Could not add item to cart.')
    }
  }

  const updateCartItem = async (cartItemId, quantity) => {
    const res = await apiFetch(`/api/cart/items/${cartItemId}/`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    })
    if (res.ok) {
      await getCart()
    }
  }

  const removeCartItem = async cartItemId => {
    const res = await apiFetch(`/api/cart/items/${cartItemId}/`, {
      method: 'DELETE',
    })
    if (res.status === 204 || res.ok) {
      await getCart()
    }
  }

  return (
    <div className="app-shell">
      <Navbar user={user} cartCount={cart.totalItems} onLogout={handleLogout} />

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            background: '#2a1d17',
            color: '#fff',
            padding: '0.7rem 1.1rem',
            borderRadius: 10,
            boxShadow: 'var(--shadow-md)',
            zIndex: 100,
            fontWeight: 600,
          }}
        >
          {toast}
        </div>
      )}

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home user={user} onAddToCart={addToCart} />} />
          <Route path="/login" element={<Login onLoginSuccess={loadSession} />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/products"
            element={<Products user={user} onAddToCart={addToCart} />}
          />
          <Route
            path="/products/:id"
            element={<ProductDetail user={user} onAddToCart={addToCart} />}
          />
          <Route
            path="/cart"
            element={
              <Cart
                user={user}
                authLoading={authLoading}
                cart={cart}
                cartLoading={cartLoading}
                onUpdateQuantity={updateCartItem}
                onRemoveItem={removeCartItem}
              />
            }
          />
          <Route
            path="/checkout"
            element={
              <Checkout
                user={user}
                authLoading={authLoading}
                cart={cart}
                refreshCart={getCart}
              />
            }
          />
          <Route
            path="/orders"
            element={<MyOrders user={user} authLoading={authLoading} />}
          />
          <Route
            path="/orders/:id"
            element={<OrderDetail user={user} authLoading={authLoading} />}
          />
          <Route
            path="/seller"
            element={<SellerDashboard user={user} authLoading={authLoading} />}
          />
          <Route
            path="/seller/products"
            element={<SellerProducts user={user} authLoading={authLoading} />}
          />
          <Route
            path="/seller/products/new"
            element={<SellerProductForm user={user} authLoading={authLoading} />}
          />
          <Route
            path="/seller/products/:id/edit"
            element={<SellerProductForm user={user} authLoading={authLoading} />}
          />
          <Route
            path="/seller/orders"
            element={<SellerOrders user={user} authLoading={authLoading} />}
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">
        SweetTreats Online Bakery · Freshly baked cakes, pastries, cookies & sourdough
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
