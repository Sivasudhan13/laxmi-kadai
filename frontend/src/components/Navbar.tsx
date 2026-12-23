import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  Search,
  Package,
  Heart,
  ShoppingBag,
  X,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { useStore } from '../store/useStore';

const SIZE_OPTIONS = ['S', 'M', 'L', 'XL', 'XXL'];

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  {
    label: 'New Year Offer',
    to: '/shop?category=new-year-offer-collections',
    categorySlug: 'new-year-offer-collections',
    hasSizes: true,
  },
  {
    label: 'Diwali Collections',
    to: '/shop?category=diwali-collections',
    categorySlug: 'diwali-collections',
    hasSizes: true,
  },
  { label: 'New Arrivals', to: '/shop?isNewArrival=true' },
  { label: 'Best Seller', to: '/shop?sort=popularity' },
  { label: 'Own Brand', to: '/shop?category=own-brand' },
  { label: 'Kurti with Pant & Dupatta', to: '/shop?category=kurti-with-pant-dupatta' },
  { label: 'Silk Sarees', to: '/shop?category=silk-sarees' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const location = useLocation();

  const { cart, wishlistIds, setCartOpen, setSearchOpen } = useStore();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
  }, [location.pathname, location.search]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white text-[#111111] border-b border-[#EAEAEA]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile Menu + Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="p-2 -ml-2 rounded-full transition-colors hover:bg-[#F6F6F6] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="flex flex-col leading-none">
              <span className="text-xl sm:text-2xl font-semibold tracking-[0.2em] text-[#111111]">
                LAXMI
              </span>
              <span className="text-[9px] uppercase tracking-[0.24em] text-[#671F32] font-medium mt-0.5">
                Silks &amp; Readymades
              </span>
            </Link>
          </div>

          {/* Center: Desktop Nav with Size Dropdowns */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-5">
            {NAV_LINKS.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname + location.search === item.to;
              return (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => item.hasSizes && setOpenDropdown(item.label)}
                  onMouseLeave={() => item.hasSizes && setOpenDropdown(null)}
                >
                  <Link
                    to={item.to}
                    className={`inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.1em] font-medium transition-colors py-2 border-b-2 whitespace-nowrap ${
                      active
                        ? 'text-[#671F32] border-[#671F32]'
                        : 'text-[#111111]/85 border-transparent hover:text-[#671F32]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.hasSizes && <ChevronDown className="h-3 w-3 opacity-65" />}
                  </Link>

                  {item.hasSizes && openDropdown === item.label && (
                    <div className="absolute left-0 top-full w-48 rounded-xl border border-[#EAEAEA] bg-white p-2 shadow-xl z-50">
                      <Link
                        to={item.to}
                        className="block rounded-lg px-3 py-2 text-xs font-semibold text-[#671F32] hover:bg-[#F6F6F6]"
                      >
                        View All {item.label}
                      </Link>
                      <div className="my-1 border-t border-[#EAEAEA]" />
                      <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-[#111111]/50">
                        Shop by Size
                      </div>
                      <div className="grid grid-cols-3 gap-1 p-1">
                        {SIZE_OPTIONS.map((sz) => (
                          <Link
                            key={sz}
                            to={`/shop?category=${item.categorySlug}&size=${sz}`}
                            className="rounded-lg border border-[#EAEAEA] py-1.5 text-center text-xs font-medium text-[#111111] hover:border-[#671F32] hover:bg-[#671F32] hover:text-white transition-colors"
                          >
                            {sz}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="p-2 rounded-full transition-colors hover:bg-[#F6F6F6]"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <Link
              to="/track-order"
              aria-label="Track Order"
              title="Track Order"
              className="p-2 rounded-full transition-colors hover:bg-[#F6F6F6]"
            >
              <Package className="h-[18px] w-[18px]" />
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 rounded-full transition-colors hover:bg-[#F6F6F6]"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#671F32] px-1 text-[10px] font-semibold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              onClick={() => setCartOpen(true)}
              aria-label="Shopping bag"
              className="relative p-2 rounded-full transition-colors hover:bg-[#F6F6F6]"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  className="absolute top-1 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#111111] px-1 text-[10px] font-semibold text-white"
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
              className="fixed top-0 left-0 bottom-0 z-50 w-80 max-w-[85vw] bg-white p-6 flex flex-col justify-between shadow-2xl overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#EAEAEA]">
                  <div>
                    <div className="text-xl tracking-[0.22em] text-[#111111] font-semibold">
                      LAXMI
                    </div>
                    <div className="text-[9px] uppercase tracking-[0.26em] text-[#671F32]">
                      Silks &amp; Readymades
                    </div>
                  </div>
                  <button
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close menu"
                    className="p-2 rounded-full hover:bg-[#F6F6F6]"
                  >
                    <X className="h-5 w-5 text-[#111111]" />
                  </button>
                </div>

                <nav className="mt-5 flex flex-col gap-1">
                  {NAV_LINKS.map((item) => (
                    <div key={item.label}>
                      <div className="flex items-center justify-between">
                        <Link
                          to={item.to}
                          className="flex-1 py-2.5 px-2 rounded-lg text-xs uppercase tracking-[0.12em] text-[#111111] hover:text-[#671F32]"
                        >
                          {item.label}
                        </Link>
                        {item.hasSizes && (
                          <button
                            onClick={() =>
                              setMobileExpanded((m) => (m === item.label ? null : item.label))
                            }
                            className="p-2"
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform ${
                                mobileExpanded === item.label ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}
                      </div>
                      {item.hasSizes && mobileExpanded === item.label && (
                        <div className="flex flex-wrap gap-1.5 px-2 pb-2">
                          {SIZE_OPTIONS.map((sz) => (
                            <Link
                              key={sz}
                              to={`/shop?category=${item.categorySlug}&size=${sz}`}
                              className="rounded-md border border-[#EAEAEA] px-2.5 py-1 text-xs font-medium hover:border-[#671F32]"
                            >
                              {sz}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <Link
                    to="/shop"
                    className="flex items-center justify-between py-2.5 px-2 rounded-lg text-xs uppercase tracking-[0.12em] text-[#111111] hover:text-[#671F32]"
                  >
                    <span>Shop All</span>
                    <ChevronRight className="h-4 w-4 text-[#111111]/40" />
                  </Link>
                </nav>
              </div>

              <div className="pt-5 border-t border-[#EAEAEA] space-y-2.5">
                <Link
                  to="/track-order"
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-[#111111] text-white text-xs uppercase tracking-[0.16em] font-medium"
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
