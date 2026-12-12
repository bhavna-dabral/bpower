"use client";
import React, { useState, useEffect, useRef } from "react";
import {
  ShoppingCart,
  Search,
  Store,
  ShieldCheck,
  TrendingDown,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  XCircle,
  Edit3,
  PackageCheck,
  Clock,
  Sparkles,
  Eye,
  X,
  ArrowUpDown,
} from "lucide-react";
import { PlatformLogo, ProductThumbnail } from "./components/BrandArtwork";

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const PLATFORM_ETAS: Record<string, string> = {
  Blinkit: "12 mins",
  Zepto: "10 mins",
  Instamart: "18 mins",
  BigBasket: "15 mins",
};

export default function BPowerApp() {
  const [tab, setTab] = useState<"compare" | "marketplace" | "vendor" | "admin">("compare");
  const [role, setRole] = useState<"customer" | "vendor" | "admin">("customer");
  const cartRef = useRef<HTMLDivElement | null>(null);

  // Task 1: Price Comparison State
  const [compareQuery, setCompareQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [comparisons, setComparisons] = useState<any[]>([]);
  const [loadingCompare, setLoadingCompare] = useState(true);

  // Task 2: Marketplace State
  const [products, setProducts] = useState<any[]>([]);
  const [marketQuery, setMarketQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [checkoutMsg, setCheckoutMsg] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  // Vendor & Admin State
  const [vendors, setVendors] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [newStoreName, setNewStoreName] = useState("");
  const [newProd, setNewProd] = useState({
    vendor_id: "aaaa1111-1111-1111-1111-111111111111",
    category_id: 1,
    name: "",
    price: "",
    stock: "50",
    description: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2200);
  };

  const handleRoleChange = (newRole: "customer" | "vendor" | "admin") => {
    setRole(newRole);
    if (newRole === "customer") setTab("marketplace");
    if (newRole === "vendor") setTab("vendor");
    if (newRole === "admin") setTab("admin");
  };

  const fetchComparisons = async () => {
    setLoadingCompare(true);
    try {
      const res = await fetch(`${API}/api/compare?q=${encodeURIComponent(compareQuery)}&sort=${sortOrder}`);
      setComparisons(await res.json());
    } finally {
      setLoadingCompare(false);
    }
  };

  const fetchProducts = async () => {
    const catParam = selectedCategory ? `&category_id=${selectedCategory}` : "";
    const res = await fetch(`${API}/api/products?q=${encodeURIComponent(marketQuery)}${catParam}`);
    setProducts(await res.json());
  };

  const fetchVendorsAndOrders = async () => {
    const [vRes, oRes] = await Promise.all([fetch(`${API}/api/vendors`), fetch(`${API}/api/orders`)]);
    setVendors(await vRes.json());
    setOrders(await oRes.json());
  };

  useEffect(() => {
    fetchComparisons();
  }, [compareQuery, sortOrder]);

  useEffect(() => {
    fetchProducts();
  }, [marketQuery, selectedCategory]);

  useEffect(() => {
    fetchVendorsAndOrders();
  }, []);

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) => (i.product_id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          product_id: product.id,
          vendor_id: product.vendor_id,
          name: product.name,
          vendor_name: product.vendors?.store_name || "Verified Store",
          unit_price: product.price,
          qty: 1,
        },
      ];
    });
    showToast(`Added ${product.name} to cart`);
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.product_id === productId ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleCheckout = async () => {
    if (!cart.length) return;
    const res = await fetch(`${API}/api/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_id: "33333333-3333-3333-3333-333333333333",
        items: cart.map(({ product_id, vendor_id, qty, unit_price }) => ({
          product_id,
          vendor_id,
          qty,
          unit_price,
        })),
      }),
    });
    const data = await res.json();
    setCheckoutMsg(
      `Order #${data.order_id.slice(0, 8)} settled! Automatically split across ${Object.keys(data.vendor_breakdown).length} vendor(s) with 10% fee.`
    );
    setCart([]);
    fetchVendorsAndOrders();
    showToast("Order placed & split across vendors!");
  };

  const handleRegisterVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoreName.trim()) return;
    const res = await fetch(`${API}/api/vendors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ store_name: newStoreName.trim() }),
    });
    if (res.ok) {
      setNewStoreName("");
      fetchVendorsAndOrders();
      showToast("Vendor registered! Switch role to Admin to approve.");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-User-Role": role },
      body: JSON.stringify({
        ...newProd,
        price: parseFloat(newProd.price),
        stock: parseInt(newProd.stock || "50", 10),
      }),
    });
    if (res.status === 403) {
      alert("403 Forbidden: Switch Role to 'Vendor' or 'Admin' to publish products.");
      return;
    }
    setNewProd({ ...newProd, name: "", price: "", stock: "50", description: "" });
    fetchProducts();
    showToast("Product published to marketplace!");
  };

  const handleSaveEdit = async (id: string) => {
    const res = await fetch(`${API}/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-User-Role": role },
      body: JSON.stringify({
        price: editPrice ? parseFloat(editPrice) : undefined,
        stock: editStock ? parseInt(editStock, 10) : undefined,
      }),
    });
    if (res.status === 403) {
      alert("403 Forbidden: Switch Role to 'Vendor' or 'Admin' to edit products.");
      return;
    }
    setEditingId(null);
    fetchProducts();
    showToast("Catalog updated");
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`${API}/api/products/${id}`, {
      method: "DELETE",
      headers: { "X-User-Role": role },
    });
    if (res.status === 403) {
      alert("403 Forbidden: Only Vendors or Admins can delete products.");
      return;
    }
    fetchProducts();
    showToast("Product removed");
  };

  const handleVendorStatus = async (vendorId: string, status: string) => {
    const res = await fetch(`${API}/api/vendors/${vendorId}/status?status=${status}`, {
      method: "PATCH",
      headers: { "X-User-Role": role },
    });
    if (res.status === 403) {
      alert("403 Forbidden: Switch Role to 'Admin' to approve or reject vendors.");
      return;
    }
    fetchVendorsAndOrders();
    showToast(`Vendor ${status}`);
  };

  const handleOrderStatus = async (orderId: string, status: string) => {
    const res = await fetch(`${API}/api/orders/${orderId}/status?status=${status}`, {
      method: "PATCH",
      headers: { "X-User-Role": role },
    });
    if (res.status === 403) {
      alert("403 Forbidden: Switch Role to 'Vendor' or 'Admin' to update order status.");
      return;
    }
    fetchVendorsAndOrders();
    showToast(`Order marked ${status}`);
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalCartAmount = cart.reduce((sum, item) => sum + item.unit_price * item.qty, 0);
  const filteredComparisons = inStockOnly
    ? comparisons.filter((c) => c.offers.some((o: any) => o.in_stock))
    : comparisons;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100/80 text-slate-900 font-sans pb-20 lg:pb-8 overflow-x-hidden">
      {/* Live Floating Toast Notification */}
      {toastMsg && (
        <div className="fixed top-16 right-4 z-50 animate-modal-pop bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-slate-700">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Mobile-First Sticky Glass Header */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 transition-shadow">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* Top Row: Brand + Compact Role Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div
              onClick={() => setTab("compare")}
              className="flex items-center gap-2 min-w-0 cursor-pointer group"
            >
              <img
                src="/images/logo.png"
                alt="B-Power Commerce"
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl object-contain bg-white p-0.5 border border-slate-200 shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="font-extrabold text-sm sm:text-lg tracking-tight text-slate-900 truncate">
                    B-Power Commerce
                  </h1>
                  <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                    <Sparkles className="w-3 h-3 animate-pulse" /> Live
                  </span>
                </div>
                <p className="text-xs text-slate-500 hidden lg:block">
                  Quick-Commerce Price Intelligence & Multi-Vendor Marketplace
                </p>
              </div>
            </div>

            {/* Compact RBAC Role Switcher */}
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs bg-amber-50 border border-amber-200 px-2 py-1 rounded-xl shrink-0 transition-colors hover:border-amber-300">
              <span className="font-bold text-amber-900 hidden xs:inline">Role:</span>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as "customer" | "vendor" | "admin")}
                aria-label="Active Role"
                className="bg-white border border-amber-300 rounded-lg px-1.5 py-0.5 font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="customer">Customer</option>
                <option value="vendor">Vendor</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          {/* 4-Column Responsive Navigation */}
          <nav className="grid grid-cols-4 lg:flex gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/60">
            {[
              { id: "compare", mobileLabel: "Compare", desktopLabel: "Price Compare", icon: TrendingDown },
              {
                id: "marketplace",
                mobileLabel: totalCartItems ? `Shop (${totalCartItems})` : "Shop",
                desktopLabel: `Marketplace${totalCartItems ? ` (${totalCartItems})` : ""}`,
                icon: ShoppingCart,
              },
              { id: "vendor", mobileLabel: "Vendor", desktopLabel: "Vendor Portal", icon: Store },
              { id: "admin", mobileLabel: "Admin", desktopLabel: "Admin & Splits", icon: ShieldCheck },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as any)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-all duration-200 active:scale-95 ${
                    isActive
                      ? "bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200/60"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform ${isActive ? "scale-110 text-emerald-600" : ""}`} />
                  <span className="sm:hidden truncate max-w-full">{item.mobileLabel}</span>
                  <span className="hidden sm:inline whitespace-nowrap">{item.desktopLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {/* TAB 1: QUICK-COMMERCE PRICE COMPARISON */}
        {tab === "compare" && (
          <div className="space-y-4 sm:space-y-6 animate-fade-up">
            <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-md relative overflow-hidden">
              <div className="max-w-2xl space-y-2.5 sm:space-y-3 relative z-10">
                <div className="inline-flex items-center gap-1.5 bg-white/15 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5 text-emerald-300 shrink-0" /> Live 10-minute delivery price sync
                </div>
                <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                  Shop Smarter, Save More on Every Grocery Run
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100">
                  Compare real-time SKU prices, discounts, stock status, and delivery ETAs across Blinkit, Zepto, and Instamart.
                </p>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-1">
                  {Object.entries(PLATFORM_ETAS).map(([name, eta]) => (
                    <div
                      key={name}
                      className="flex items-center justify-between sm:justify-start gap-1.5 bg-white/10 hover:bg-white/15 border border-white/15 px-2 py-1.5 rounded-xl text-[11px] sm:text-xs transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <PlatformLogo platform={name} />
                      <span className="text-emerald-100 font-semibold">{eta}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Search & Filter Controls */}
            <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-2.5 sm:gap-3 items-stretch md:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search SKU (Amul Milk, Tata Salt, Atta)..."
                  value={compareQuery}
                  onChange={(e) => setCompareQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 sm:flex items-center gap-2 text-xs sm:text-sm">
                <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer select-none font-medium text-slate-700 transition-colors">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="accent-emerald-600 rounded"
                  />
                  In Stock
                </label>
                <button
                  onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:scale-95 font-semibold text-slate-800 transition-all"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{sortOrder === "asc" ? "Low → High" : "High → Low"}</span>
                </button>
              </div>
            </div>

            {/* Comparison Cards Grid with Staggered Entrance */}
            {loadingCompare ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-60 bg-white rounded-2xl border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {filteredComparisons.map((item, index) => (
                  <div
                    key={item.product_name}
                    style={{ animationDelay: `${index * 65}ms` }}
                    className="animate-fade-up group bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-3.5">
                        <div className="transition-transform duration-300 group-hover:scale-105">
                          <ProductThumbnail
                            name={item.product_name}
                            imageUrl={item.offers[0]?.image_url}
                            size="md"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                            {item.product_name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="text-xs text-emerald-700 font-extrabold">Best: ₹{item.min_price}</span>
                            {item.savings > 0 && (
                              <span className="text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                                Save ₹{item.savings}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {item.offers.map((offer: any, idx: number) => (
                          <div
                            key={idx}
                            className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between gap-2 transition-all duration-200 ${
                              offer.is_lowest
                                ? "border-emerald-500 bg-emerald-50/75 ring-1 ring-emerald-500/20"
                                : "border-slate-200 bg-slate-50/60 hover:bg-slate-100/70"
                            }`}
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <PlatformLogo platform={offer.platform} />
                                <span className="text-[11px] text-slate-500 font-medium">
                                  {PLATFORM_ETAS[offer.platform] || "15 mins"}
                                </span>
                                {offer.is_lowest && (
                                  <span className="text-[10px] uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full font-bold">
                                    Lowest
                                  </span>
                                )}
                                {!offer.in_stock && (
                                  <span className="text-[10px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-bold">
                                    Out of Stock
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">
                                {offer.discount ? `${offer.discount} • ` : ""}
                                Updated{" "}
                                {new Date(offer.last_updated).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                            <div className="text-base sm:text-lg font-extrabold text-slate-900 shrink-0">
                              ₹{offer.price}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MULTI-VENDOR MARKETPLACE */}
        {tab === "marketplace" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 animate-fade-up">
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search multi-vendor catalog..."
                    value={marketQuery}
                    onChange={(e) => setMarketQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white font-medium text-slate-700"
                >
                  <option value="">All Categories</option>
                  <option value="1">Dairy & Bakery</option>
                  <option value="2">Staples & Grains</option>
                  <option value="3">Snacks & Instant Food</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {products.map((p, index) => (
                  <div
                    key={p.id}
                    style={{ animationDelay: `${index * 60}ms` }}
                    className="animate-fade-up group bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="overflow-hidden rounded-2xl">
                        <div className="transition-transform duration-300 group-hover:scale-105">
                          <ProductThumbnail name={p.name} imageUrl={p.image_url} size="lg" />
                        </div>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full truncate">
                          {p.vendors?.store_name || "Verified Store"}
                        </span>
                        <span className="text-xs font-medium text-slate-400 shrink-0">{p.categories?.name}</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-slate-900">{p.name}</h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <span className="text-lg sm:text-xl font-extrabold text-slate-900">₹{p.price}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedProduct(p)}
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-90 transition-all"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => addToCart(p)}
                          className="bg-slate-900 hover:bg-emerald-600 active:scale-95 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all flex items-center gap-1 shadow-2xs"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Sidebar: Cart & Order History */}
            <div ref={cartRef} className="space-y-5 scroll-mt-24">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-3.5">
                  <h2 className="font-bold text-base flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4 text-emerald-600" /> Multi-Vendor Cart
                  </h2>
                  {totalCartItems > 0 && (
                    <span
                      key={totalCartItems}
                      className="animate-badge-pop text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full"
                    >
                      {totalCartItems} item(s)
                    </span>
                  )}
                </div>

                {cart.length === 0 ? (
                  <p className="text-sm text-slate-400 py-6 text-center border border-dashed border-slate-200 rounded-xl px-3">
                    Your cart is empty. Add items from multiple vendors to test automated order splitting!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.product_id}
                        className="animate-fade-up flex justify-between items-center text-sm border-b border-slate-100 pb-2.5 gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold truncate">{item.name}</p>
                          <p className="text-xs text-slate-500 truncate">{item.vendor_name}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => updateCartQty(item.product_id, -1)}
                            className="p-1 rounded-lg border border-slate-200 hover:bg-slate-100 active:scale-90 transition"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-bold w-4 text-center text-xs">{item.qty}</span>
                          <button
                            onClick={() => updateCartQty(item.product_id, 1)}
                            className="p-1 rounded-lg border border-slate-200 hover:bg-slate-100 active:scale-90 transition"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="font-bold w-12 text-right">₹{item.unit_price * item.qty}</span>
                        </div>
                      </div>
                    ))}
                    <div className="pt-1 flex justify-between font-extrabold text-base">
                      <span>Total Payable</span>
                      <span>₹{totalCartAmount}</span>
                    </div>
                    <button
                      onClick={handleCheckout}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-semibold py-2.5 rounded-xl text-sm transition-all shadow-xs"
                    >
                      Checkout & Split Commissions
                    </button>
                  </div>
                )}
                {checkoutMsg && (
                  <div className="animate-fade-up mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium">
                    {checkoutMsg}
                  </div>
                )}
              </div>

              {/* Customer Order History */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <h3 className="font-bold text-sm flex items-center gap-2 mb-3">
                  <PackageCheck className="w-4 h-4 text-indigo-600" /> Customer Order History
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {orders.slice(0, 6).map((o) => (
                    <div
                      key={o.id}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs flex justify-between items-center gap-2 transition-colors hover:bg-slate-100/70"
                    >
                      <div>
                        <p className="font-bold text-slate-800">Order #{o.id.slice(0, 8)}</p>
                        <p className="text-slate-500 mt-0.5">
                          ₹{o.total_amount} • {o.order_items?.length || 0} item(s)
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold capitalize shrink-0">
                        {o.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: VENDOR PORTAL */}
        {tab === "vendor" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 animate-fade-up">
            <div className="space-y-5">
              <form
                onSubmit={handleRegisterVendor}
                className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
              >
                <h2 className="font-bold text-base">Register New Vendor Store</h2>
                <p className="text-xs text-slate-500">Onboard a seller account (requires Admin approval).</p>
                <input
                  required
                  type="text"
                  placeholder="Store Name (e.g., FreshMart Agra)"
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-semibold py-2.5 rounded-xl text-sm transition-all"
                >
                  Submit Vendor Application
                </button>
              </form>

              <form
                onSubmit={handleCreateProduct}
                className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
              >
                <h2 className="font-bold text-base">Add Marketplace Product</h2>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Select Vendor</label>
                  <select
                    value={newProd.vendor_id}
                    onChange={(e) => setNewProd({ ...newProd, vendor_id: e.target.value })}
                    className="w-full mt-1 border border-slate-300 rounded-xl p-2.5 text-sm bg-white"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.store_name} ({v.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Product Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g., Organic Honey 500g"
                    value={newProd.name}
                    onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                    className="w-full mt-1 border border-slate-300 rounded-xl p-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Price (₹)</label>
                    <input
                      required
                      type="number"
                      placeholder="199"
                      value={newProd.price}
                      onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                      className="w-full mt-1 border border-slate-300 rounded-xl p-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Stock Qty</label>
                    <input
                      required
                      type="number"
                      placeholder="50"
                      value={newProd.stock}
                      onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })}
                      className="w-full mt-1 border border-slate-300 rounded-xl p-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Description</label>
                  <input
                    type="text"
                    placeholder="Short product details"
                    value={newProd.description}
                    onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                    className="w-full mt-1 border border-slate-300 rounded-xl p-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-emerald-600 active:scale-98 text-white font-semibold py-2.5 rounded-xl text-sm transition-all"
                >
                  Publish Product
                </button>
              </form>
            </div>

            {/* Right 2 Columns: Product CRUD + Order Status */}
            <div className="lg:col-span-2 space-y-5">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <h2 className="font-bold text-base mb-3.5">Manage Catalog (Edit Price/Stock & Delete)</h2>
                <div className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <div key={p.id} className="py-3 flex flex-wrap justify-between items-center gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ProductThumbnail name={p.name} imageUrl={p.image_url} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 truncate">{p.name}</p>
                          <p className="text-xs text-slate-500">
                            {p.vendors?.store_name} • <b>₹{p.price}</b>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 ml-auto">
                        {editingId === p.id ? (
                          <>
                            <input
                              type="number"
                              placeholder="Price"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-16 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                            />
                            <input
                              type="number"
                              placeholder="Qty"
                              value={editStock}
                              onChange={(e) => setEditStock(e.target.value)}
                              className="w-14 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                            />
                            <button
                              onClick={() => handleSaveEdit(p.id)}
                              className="bg-emerald-600 text-white text-xs px-2.5 py-1 rounded-lg font-semibold active:scale-95 transition"
                            >
                              Save
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingId(p.id);
                              setEditPrice(String(p.price));
                              setEditStock("50");
                            }}
                            className="text-slate-600 hover:bg-slate-100 p-2 rounded-lg active:scale-90 transition"
                            title="Edit price & stock"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-rose-600 hover:bg-rose-50 p-2 rounded-lg active:scale-90 transition"
                          title="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <h2 className="font-bold text-base mb-3.5">Customer Orders & Fulfillment Updates</h2>
                <div className="space-y-2.5">
                  {orders.map((o) => (
                    <div
                      key={o.id}
                      className="p-3 border border-slate-200 rounded-xl flex justify-between items-center gap-2 text-sm hover:border-slate-300 transition-colors"
                    >
                      <div>
                        <p className="font-bold">
                          #{o.id.slice(0, 8)} — ₹{o.total_amount}
                        </p>
                        <p className="text-xs text-slate-500">{o.order_items?.length || 0} item(s)</p>
                      </div>
                      <select
                        value={o.status}
                        onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                        className="border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold bg-white cursor-pointer"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="packed">Packed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ADMIN & COMMISSION SPLITS */}
        {tab === "admin" && (
          <div className="space-y-5 sm:space-y-6 animate-fade-up">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
              <h2 className="font-bold text-base mb-3.5">Vendor Registration Approvals (RBAC: Admin Only)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {vendors.map((v) => (
                  <div
                    key={v.id}
                    className="p-3.5 border border-slate-200 rounded-xl flex justify-between items-center gap-2 hover:shadow-xs transition-shadow"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{v.store_name}</p>
                      <span
                        className={`inline-block mt-1 text-xs font-bold px-2.5 py-0.5 rounded-full capitalize ${
                          v.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : v.status === "rejected"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {v.status}
                      </span>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        onClick={() => handleVendorStatus(v.id, "approved")}
                        className="p-2 bg-emerald-50 text-emerald-700 rounded-xl hover:bg-emerald-100 active:scale-90 transition"
                        title="Approve Vendor"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleVendorStatus(v.id, "rejected")}
                        className="p-2 bg-rose-50 text-rose-700 rounded-xl hover:bg-rose-100 active:scale-90 transition"
                        title="Reject Vendor"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
              <h2 className="font-bold text-base mb-3.5">Automated Order Splits & Commission Ledger (10% Fee)</h2>
              <div className="space-y-3.5">
                {orders.map((o) => (
                  <div key={o.id} className="p-3.5 border border-slate-200 rounded-xl bg-slate-50/70">
                    <div className="flex flex-wrap justify-between text-xs sm:text-sm font-bold mb-2 gap-2">
                      <span>
                        Order #{o.id.slice(0, 8)} • <span className="capitalize text-emerald-700">{o.status}</span>
                      </span>
                      <span>Total: ₹{o.total_amount}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                      {o.commissions?.map((c: any) => (
                        <div
                          key={c.id}
                          className="bg-white p-2.5 rounded-xl border border-slate-200 text-xs flex flex-wrap justify-between gap-1"
                        >
                          <span className="font-medium text-slate-600">Vendor: {c.vendor_id.slice(0, 6)}...</span>
                          <span>
                            Gross: <b>₹{c.gross_amount}</b> | Fee: <b className="text-rose-600">-₹{c.commission_fee}</b> | Net:{" "}
                            <b className="text-emerald-700">₹{c.net_payout}</b>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Mobile Cart Bar */}
      {tab === "marketplace" && totalCartItems > 0 && (
        <div className="fixed bottom-3 inset-x-3 lg:hidden z-30 animate-fade-up">
          <button
            onClick={() => cartRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between font-bold text-sm transition-all"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              {totalCartItems} item(s) in cart
            </span>
            <span>View Cart • ₹{totalCartAmount} →</span>
          </button>
        </div>
      )}

      {/* Animated Product Quick-View Modal */}
      {selectedProduct && (
        <div
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 flex items-center justify-center p-4 transition-opacity"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4"
          >
            <div className="flex justify-between items-start gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ProductThumbnail name={selectedProduct.name} imageUrl={selectedProduct.image_url} size="md" />
                <div className="min-w-0">
                  <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">
                    {selectedProduct.vendors?.store_name}
                  </span>
                  <h3 className="font-extrabold text-base sm:text-lg mt-1 truncate">{selectedProduct.name}</h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 active:scale-90 transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">{selectedProduct.description || "Freshly stocked marketplace item."}</p>
            <div className="flex items-center justify-between pt-3 border-t">
              <span className="text-2xl font-extrabold">₹{selectedProduct.price}</span>
              <button
                onClick={() => {
                  addToCart(selectedProduct);
                  setSelectedProduct(null);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-all"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}