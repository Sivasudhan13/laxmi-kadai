import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Search, Package, Heart, ShoppingBag, X, ChevronRight } from 'lucide-react';
import { useStore } from '../store/useStore';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'New Arrivals', to: '/shop?isNewArrival=true' },
  { label: 'Collections', to: '/collections' },
  { label: 'Our Story', to: '/story' },
  { label: 'Contact', to: '/contact' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  const { cart, wishlistIds, setCartOpen, setSearchOpen } = useStore();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const isTransparent = isHome && !scrolled;

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-500 ${
          isTransparent
            ? 'bg-transparent text-white border-b border-white/15 -mb-[72px]'
            : 'bg-[#FAF8F3]/95 backdrop-blur-md text-[#24201E] border-b border-[#E8E4DE] shadow-sm'
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile Menu + Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="p-2 rounded-full transition-colors hover:bg-black/5 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="flex flex-col leading-none group">
              <span
                className={`font-serif-editorial text-2xl sm:text-3xl font-semibold tracking-[0.22em] transition-colors ${
                  isTransparent ? 'text-white' : 'text-[#671F32]'
                }`}
              >
                LAXMI
              </span>
              <span
                className={`text-[9px] uppercase tracking-[0.34em] mt-0.5 ${
                  isTransparent ? 'text-[#C5A46D]' : 'text-[#24201E]/60'
                }`}
              >
                Silks & Readymades
              </span>
            </Link>
          </div>

          {/* Center: Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname + location.search === item.to ||
                    (item.to === '/shop' && location.pathname === '/shop' && !location.search);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`relative text-[12px] uppercase tracking-[0.18em] font-medium transition-colors py-1 ${
                    isTransparent
                      ? 'text-white/90 hover:text-[#C5A46D]'
                      : active
                      ? 'text-[#671F32]'
                      : 'text-[#24201E]/80 hover:text-[#671F32]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#C5A46D]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="p-2 rounded-full transition-colors hover:bg-black/5"
            >
              <Search className="h-[19px] w-[19px]" />
            </button>

            <Link
              to="/track-order"
              aria-label="Track Order"
              title="Track Order"
              className="p-2 rounded-full transition-colors hover:bg-black/5"
            >
              <Package className="h-[19px] w-[19px]" />
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 rounded-full transition-colors hover:bg-black/5"
            >
              <Heart className="h-[19px] w-[19px]" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#671F32] px-1 text-[10px] font-semibold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              onClick={() => setCartOpen(true)}
              aria-label="Shopping bag"
              className="relative p-2 rounded-full transition-colors hover:bg-black/5"
            >
              <ShoppingBag className="h-[19px] w-[19px]" />
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  className="absolute top-1 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C5A46D] px-1 text-[10px] font-semibold text-[#24201E]"
                >
                  {cartCount}
                </motion.span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed top-0 left-0 bottom-0 z-50 w-80 max-w-[85vw] bg-[#FAF8F3] p-6 flex flex-col justify-between shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-[#E8E4DE]">
                  <div>
                    <div className="font-serif-editorial text-2xl tracking-[0.22em] text-[#671F32] font-semibold">
                      LAXMI
                    </div>
                    <div className="text-[9px] uppercase tracking-[0.3em] text-[#24201E]/60">
                      Silks & Readymades
                    </div>
                  </div>
                  <button
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close menu"
                    className="p-2 rounded-full hover:bg-[#F1ECE3]"
                  >
                    <X className="h-5 w-5 text-[#24201E]" />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-1">
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      className="flex items-center justify-between py-3 px-2 rounded-lg text-sm uppercase tracking-[0.16em] text-[#24201E] hover:bg-[#F1ECE3] hover:text-[#671F32] transition-colors"
                    >
                      <span>{item.label}</span>
                      <ChevronRight className="h-4 w-4 text-[#C5A46D]" />
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="pt-6 border-t border-[#E8E4DE] space-y-3">
                <Link
                  to="/track-order"
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-full bg-[#671F32] text-white text-xs uppercase tracking-[0.18em] font-medium"
                >
                  <Package className="h-4 w-4" />
                  <span>Track Your Order</span>
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
