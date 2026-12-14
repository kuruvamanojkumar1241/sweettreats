import { Link } from 'react-router'
import { FaCrown, FaLeaf, FaShoppingCart, FaStar } from 'react-icons/fa'
import { FALLBACK_PRODUCT_IMAGE, formatPrice } from '../utils/errors'

export default function ProductCard({ product, onAddToCart, compact = false }) {
  const isOutOfStock = product.availability === 'Out of Stock'

  return (
    <div className="card product-card">
      <Link to={`/products/${product.id}`} className="product-img-wrap">
        {product.is_premium && (
          <span className="tag tag-premium product-floating-badge">
            <FaCrown size={10} /> Premium
          </span>
        )}
        <img
          src={product.imageUrl}
          alt={product.title}
          onError={e => {
            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE
          }}
        />
      </Link>

      <div className="product-body">
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {product.is_eggless && (
            <span className="tag tag-eggless">
              <FaLeaf size={10} /> Eggless
            </span>
          )}
          {isOutOfStock && <span className="tag tag-stock-out">Out of Stock</span>}
        </div>

        <Link to={`/products/${product.id}`} className="product-title">
          {product.title}
        </Link>

        <div className="product-meta">
          {product.weight} · {product.brand}
        </div>

        {!compact && (
          <div className="product-meta" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <FaStar color="#f59e0b" size={13} />
            <strong style={{ color: 'var(--text)' }}>{Number(product.rating).toFixed(1)}</strong>
            <span>({product.total_reviews})</span>
          </div>
        )}

        <div className="product-footer">
          <span className="price-text">{formatPrice(product.price)}</span>
          {onAddToCart && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ width: '100%' }}
              disabled={isOutOfStock}
              onClick={() => onAddToCart(product.id)}
            >
              <FaShoppingCart size={12} /> {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
