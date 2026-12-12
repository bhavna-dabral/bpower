"use client";

import React, { useEffect, useState } from "react";
import {
  Search, ShoppingCart, Store, ShieldCheck, Tag, Plus, Trash2,
  CheckCircle2, XCircle, ArrowUpDown, Sparkles, Package
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const DEMO_USERS = {
  customer: { id: "11111111-1111-1111-1111-111111111111", name: "Demo Customer", role: "customer" },
  vendor: {
    id: "22222222-2222-2222-2222-222222222222",
    vendorId: "aaaa1111-1111-1111-1111-111111111111",
    name: "FreshMart Owner",
    role: "vendor",
  },
  admin: { id: "44444444-4444-4444-4444-444444444444", name: "Platform Admin", role: "admin" },
};

export default function BPowerPlatform() {
  const [activeTab, setActiveTab] = useState<"compare" | "marketplace" | "vendor" | "admin">("compare");
  const [role, setRole] = useState<"customer" | "vendor" | "admin">("customer");

  // Quick-Commerce Compare State
  const [compareQuery, setCompareQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [comparisons, setComparisons] = useState<any[]>([]);

  // Marketplace & Cart State
  const [products, setProducts] = useState<any[]>([]);
  const [marketQuery, setMarketQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [cart, setCart] = useState<any[]>([]);
  const [checkoutResult, setCheckoutResult] = useState<any>(null);

  // Vendor & Admin State
  const [vendors, setVendors] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [newProduct, setNewProduct] = useState({
    name: "",
    description: "",
    price: "",
    category_id: "1",
    image_url: "https://placehold.co/200?text=Fresh+Item",
  });

  const fetchCompare = async () => {
    const res = await fetch(`${API}/api/compare?q=${encodeURIComponent(compareQuery)}&sort=${sortOrder}`);
    if (res.ok) setComparisons(await res.json());
  };

  const fetchProducts = async () => {
    const params = new URLSearchParams();
    if (marketQuery) params.append("q", marketQuery);
    if (selectedCategory) params.append("category_id", selectedCategory);
    const res = await fetch(`${API}/api/products?${params.toString()}`);
    if (res.ok) setProducts(await res.json());
  };

  const fetchVendorsAndOrders = async () => {
    const [vRes, oRes] = await Promise.all([
      fetch(`${API}/api/vendors`),
      fetch(`${API}/api/orders`),
    ]);
    if (vRes.ok) setVendors(await vRes.json());
    if (oRes.ok) setOrders(await oRes.json());
  };

  useEffect(() => {
    fetchCompare();
  }, [compareQuery, sortOrder]);

  useEffect(() => {
    fetchProducts();
  }, [marketQuery, selectedCategory]);

  useEffect(() => {
    fetchVendorsAndOrders();
  }, []);

  const addToCart = (product: any) => {
    setCheckoutResult(null);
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
          store_name: product.vendors?.store_name || "Vendor",
          qty: 1,
          unit_price: Number(product.price),
        },
      ];
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const res = await fetch(`${API}/api/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_id: DEMO_USERS.customer.id,
        items: cart.map(({ product_id, vendor_id, qty, unit_price }) => ({
          product_id,
          vendor_id,
          qty,
          unit_price,
        })),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setCheckoutResult(data);
      setCart([]);
      fetchVendorsAndOrders();
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) return;
    const res = await fetch(`${API}/api/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-User-Role": role,
      },
      body: JSON.stringify({
        vendor_id: DEMO_USERS.vendor.vendorId,
        category_id: Number(newProduct.category_id),
        name: newProduct.name,
        description: newProduct.description,
        price: Number(newProduct.price),
        image_url: newProduct.image_url,
      }),
    });
    if (res.ok) {
      setNewProduct({
        name: "",
        description: "",
        price: "",
        category_id: "1",
        image_url: "https://placehold.co/200?text=Fresh+Item",
      });
      fetchProducts();
    } else {
      alert("RBAC Blocked: Switch role to Vendor or Admin to add products.");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`${API}/api/products/${id}`, {
      method: "DELETE",
      headers: { "X-User-Role": role },
    });
    if (res.ok) fetchProducts();
    else alert("RBAC Blocked: Only Vendor or Admin can delete products.");
  };

  const handleVendorStatus = async (vendorId: string, status: string) => {
    const res = await fetch(`${API}/api/vendors/${vendorId}/status?status=${status}`, {
      method: "PATCH",
      headers: { "X-User-Role": role },
    });
    if (res.ok) fetchVendorsAndOrders();
    else alert("RBAC Blocked: Switch active role to Admin to approve/reject vendors.");
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.qty * item.unit_price, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600 text-white p-2 rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">B-Power Commerce</h1>
              <p className="text-xs text-slate-500">Quick-Commerce Intelligence & Multi-Vendor Hub</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex bg-slate-100 p-1 rounded-xl gap-1">
            {[
              { id: "compare", label: "Price Compare", icon: Tag },
              { id: "marketplace", label: "Marketplace", icon: ShoppingCart },
              { id: "vendor", label: "Vendor Portal", icon: Store },
              { id: "admin", label: "Admin & Splits", icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    activeTab === tab.id
                      ? "bg-white text-emerald-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Role Switcher for RBAC Testing */}
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
            <span className="text-xs font-semibold text-amber-800">Active Role:</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="text-xs font-bold bg-transparent text-amber-950 focus:outline-none cursor-pointer"
            >
              <option value="customer">Customer</option>
              <option value="vendor">Vendor (FreshMart)</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* TAB 1: QUICK-COMMERCE PRICE COMPARISON */}
        {activeTab === "compare" && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-4 items-center justify-between">
              <div className="relative flex-1 min-w-[260px]">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Compare Blinkit vs Zepto (e.g., Amul Milk, Tata Salt, Atta)..."
                  value={compareQuery}
                  onChange={(e) => setCompareQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
                className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50"
              >
                <ArrowUpDown className="w-4 h-4 text-emerald-600" />
                Lowest Price: {sortOrder === "asc" ? "Low → High" : "High → Low"}
              </button>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {comparisons.map((item) => (
                <div key={item.product_name} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <img
                        src={item.offers[0]?.image_url || "https://placehold.co/100"}
                        alt={item.product_name}
                        className="w-14 h-14 rounded-xl object-cover bg-slate-100"
                      />
                      <div>
                        <h3 className="font-bold text-base">{item.product_name}</h3>
                        <p className="text-xs text-emerald-600 font-semibold">Best Price: ₹{item.min_price}</p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {item.offers.map((offer: any) => (
                        <div
                          key={offer.platform}
                          className={`p-3 rounded-xl border flex items-center justify-between ${
                            offer.is_lowest
                              ? "border-emerald-500 bg-emerald-50/60"
                              : "border-slate-100 bg-slate-50"
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm">{offer.platform}</span>
                              {offer.is_lowest && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                                  Lowest Price
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {offer.discount} •{" "}
                              <span className={offer.in_stock ? "text-emerald-600 font-medium" : "text-rose-600 font-medium"}>
                                {offer.in_stock ? "In Stock" : "Out of Stock"}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-lg font-extrabold">₹{offer.price}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: MULTI-VENDOR MARKETPLACE & CART */}
        {activeTab === "marketplace" && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search vendor catalog..."
                    value={marketQuery}
                    onChange={(e) => setMarketQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="">All Categories</option>
                  <option value="1">Dairy</option>
                  <option value="2">Staples</option>
                  <option value="3">Snacks</option>
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {products.map((p) => (
                  <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between shadow-sm">
                    <div>
                      <img src={p.image_url} alt={p.name} className="w-full h-36 object-cover rounded-xl mb-3 bg-slate-100" />
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-emerald-700">{p.vendors?.store_name}</span>
                        <span className="bg-slate-100 px-2 py-0.5 rounded">{p.categories?.name}</span>
                      </div>
                      <h3 className="font-bold text-base">{p.name}</h3>
                      <p className="text-xs text-slate-500 mt-1">{p.description}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-lg font-extrabold">₹{p.price}</span>
                      <button
                        onClick={() => addToCart(p)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add to Cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cart & Multi-Vendor Split Checkout */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 h-fit sticky top-20 shadow-sm space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-emerald-600" /> Multi-Vendor Cart
              </h2>

              {cart.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">Add items from multiple vendors to test split order settlement.</p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.product_id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2">
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-xs text-slate-500">{item.store_name} • Qty: {item.qty}</p>
                      </div>
                      <span className="font-bold">₹{item.qty * item.unit_price}</span>
                    </div>
                  ))}
                  <div className="pt-2 flex justify-between font-extrabold text-base">
                    <span>Total Payable</span>
                    <span>₹{cartTotal}</span>
                  </div>
                  <button
                    onClick={handleCheckout}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm"
                  >
                    Checkout & Split Commissions
                  </button>
                </div>
              )}

              {checkoutResult && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                  <p className="font-bold text-emerald-800">✅ {checkoutResult.message}</p>
                  <p className="text-emerald-700">Order ID: {checkoutResult.order_id.slice(0, 8)}...</p>
                  <p className="text-emerald-700 font-medium">10% platform fee deducted per vendor automatically.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: VENDOR PORTAL (CRUD) */}
        {activeTab === "vendor" && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddProduct} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 h-fit">
              <h2 className="font-bold text-lg">Add New Product</h2>
              <p className="text-xs text-slate-500">Requires Role: <b>Vendor</b> or <b>Admin</b></p>
              <input
                type="text"
                placeholder="Product Name (e.g., Farm Honey 500g)"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                required
              />
              <input
                type="text"
                placeholder="Short Description"
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Price (₹)"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
                <select
                  value={newProduct.category_id}
                  onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="1">Dairy</option>
                  <option value="2">Staples</option>
                  <option value="3">Snacks</option>
                </select>
              </div>
              <button type="submit" className="w-full bg-emerald-600 text-white font-semibold py-2.5 rounded-xl text-sm">
                Publish Product
              </button>
            </form>

            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200">
              <h2 className="font-bold text-lg mb-4">Manage Catalog ({products.length})</h2>
              <div className="divide-y divide-slate-100">
                {products.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.vendors?.store_name} • ₹{p.price}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteProduct(p.id)}
                      className="text-rose-600 hover:bg-rose-50 p-2 rounded-lg"
                      title="Delete Product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ADMIN PANEL & COMMISSION LEDGER */}
        {activeTab === "admin" && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <h2 className="font-bold text-lg">Vendor Approvals (RBAC: Admin)</h2>
              {vendors.map((v) => (
                <div key={v.id} className="p-3.5 border border-slate-100 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm">{v.store_name}</p>
                    <p className="text-xs text-slate-500">
                      Commission: {v.commission_rate * 100}% • Status:{" "}
                      <span className="uppercase font-bold text-emerald-700">{v.status}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleVendorStatus(v.id, "approved")}
                      className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100"
                      title="Approve"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleVendorStatus(v.id, "rejected")}
                      className="p-1.5 bg-rose-50 text-rose-700 rounded-lg hover:bg-rose-100"
                      title="Reject"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-600" /> Order Splits & Commission Ledger
              </h2>
              {orders.length === 0 ? (
                <p className="text-sm text-slate-500">No orders placed yet. Checkout from the Marketplace tab to generate splits.</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div key={o.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                      <div className="flex justify-between font-bold text-sm">
                        <span>Order #{o.id.slice(0, 8)}</span>
                        <span>Total: ₹{o.total_amount}</span>
                      </div>
                      {o.commissions?.map((c: any) => (
                        <div key={c.id} className="flex justify-between text-slate-600 pt-1 border-t border-slate-200">
                          <span>Vendor {c.vendor_id.slice(0, 4)}... Gross: ₹{c.gross_amount}</span>
                          <span className="text-amber-700">Fee (10%): ₹{c.commission_fee}</span>
                          <span className="font-bold text-emerald-700">Net: ₹{c.net_payout}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}