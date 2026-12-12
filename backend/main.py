import os
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()
app = FastAPI(title="B-Power Quick-Commerce & Multi-Vendor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

supabase: Client = create_client(os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_KEY"))

class VendorCreate(BaseModel):
    store_name: str
    owner_email: Optional[str] = "vendor@bpower.local"

class ProductCreate(BaseModel):
    vendor_id: str
    category_id: int
    name: str
    description: Optional[str] = ""
    price: float
    stock: Optional[int] = 50
    image_url: Optional[str] = "https://placehold.co/200?text=Product"

class ProductUpdate(BaseModel):
    price: Optional[float] = None
    stock: Optional[int] = None

class CartItem(BaseModel):
    product_id: str
    vendor_id: str
    qty: int
    unit_price: float

class CheckoutRequest(BaseModel):
    customer_id: str
    items: List[CartItem]

def verify_role(role: str, allowed: List[str]):
    if role not in allowed:
        raise HTTPException(status_code=403, detail=f"Role '{role}' is not authorized.")

@app.get("/")
def root():
    return {"status": "ok", "service": "B-Power Quick-Commerce & Multi-Vendor API", "docs": "/docs"}

@app.get("/api/compare")
def compare_prices(q: str = "", sort: str = "asc"):
    query = supabase.table("product_prices").select("*, platforms(name)")
    if q:
        query = query.ilike("product_name", f"%{q}%")
    res = query.execute().data

    grouped = {}
    for row in res:
        name = row["product_name"]
        grouped.setdefault(name, []).append({
            "platform": row["platforms"]["name"],
            "price": row["price"],
            "discount": row["discount"],
            "in_stock": row["in_stock"],
            "image_url": row["image_url"],
            "last_updated": row["last_updated"]
        })

    output = []
    for name, offers in grouped.items():
        in_stock_prices = [o["price"] for o in offers if o["in_stock"]]
        min_price = min(in_stock_prices) if in_stock_prices else min(o["price"] for o in offers)
        max_price = max(o["price"] for o in offers)
        for o in offers:
            o["is_lowest"] = (o["price"] == min_price and o["in_stock"])
        output.append({
            "product_name": name,
            "min_price": min_price,
            "savings": round(max_price - min_price, 2),
            "offers": offers
        })

    output.sort(key=lambda x: x["min_price"], reverse=(sort == "desc"))
    return output

@app.get("/api/products")
def get_products(q: str = "", category_id: Optional[int] = None):
    query = supabase.table("products").select("*, vendors(store_name, status), categories(name)")
    if q:
        query = query.ilike("name", f"%{q}%")
    if category_id:
        query = query.eq("category_id", category_id)
    return query.execute().data

@app.post("/api/products")
def create_product(item: ProductCreate, x_user_role: str = Header("vendor")):
    verify_role(x_user_role, ["vendor", "admin"])
    payload = item.dict()
    stock = payload.pop("stock", 50)
    res = supabase.table("products").insert(payload).execute()
    product = res.data[0]
    try:
        supabase.table("inventory").insert({"product_id": product["id"], "stock_qty": stock}).execute()
    except Exception:
        pass
    return product

@app.patch("/api/products/{product_id}")
def update_product(product_id: str, item: ProductUpdate, x_user_role: str = Header("vendor")):
    verify_role(x_user_role, ["vendor", "admin"])
    if item.price is not None:
        supabase.table("products").update({"price": item.price}).eq("id", product_id).execute()
    if item.stock is not None:
        try:
            supabase.table("inventory").upsert({"product_id": product_id, "stock_qty": item.stock}).execute()
        except Exception:
            pass
    return {"status": "updated"}

@app.delete("/api/products/{product_id}")
def delete_product(product_id: str, x_user_role: str = Header("vendor")):
    verify_role(x_user_role, ["vendor", "admin"])
    supabase.table("order_items").delete().eq("product_id", product_id).execute()
    supabase.table("products").delete().eq("id", product_id).execute()
    return {"status": "deleted"}

@app.get("/api/vendors")
def get_vendors():
    return supabase.table("vendors").select("*").execute().data

@app.post("/api/vendors")
def register_vendor(vendor: VendorCreate):
    res = supabase.table("vendors").insert({
        "store_name": vendor.store_name,
        "status": "pending"
    }).execute()
    return res.data[0]

@app.patch("/api/vendors/{vendor_id}/status")
def update_vendor_status(vendor_id: str, status: str, x_user_role: str = Header("admin")):
    verify_role(x_user_role, ["admin"])
    return supabase.table("vendors").update({"status": status}).eq("id", vendor_id).execute().data

@app.get("/api/orders")
def get_orders():
    return supabase.table("orders").select("*, order_items(*), commissions(*)").order("created_at", desc=True).execute().data

@app.patch("/api/orders/{order_id}/status")
def update_order_status(order_id: str, status: str, x_user_role: str = Header("vendor")):
    verify_role(x_user_role, ["vendor", "admin"])
    return supabase.table("orders").update({"status": status}).eq("id", order_id).execute().data

@app.post("/api/checkout")
def checkout(payload: CheckoutRequest):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    total = sum(i.qty * i.unit_price for i in payload.items)
    order = supabase.table("orders").insert({
        "customer_id": payload.customer_id,
        "total_amount": total,
        "status": "confirmed"
    }).execute().data[0]

    vendor_totals = {}
    for item in payload.items:
        supabase.table("order_items").insert({
            "order_id": order["id"],
            "product_id": item.product_id,
            "vendor_id": item.vendor_id,
            "qty": item.qty,
            "unit_price": item.unit_price
        }).execute()
        vendor_totals[item.vendor_id] = vendor_totals.get(item.vendor_id, 0) + (item.qty * item.unit_price)

    for v_id, gross in vendor_totals.items():
        fee = round(gross * 0.10, 2)
        supabase.table("commissions").insert({
            "order_id": order["id"],
            "vendor_id": v_id,
            "gross_amount": gross,
            "commission_fee": fee,
            "net_payout": round(gross - fee, 2)
        }).execute()

    supabase.table("payments").insert({"order_id": order["id"], "amount": total, "status": "paid"}).execute()
    return {"message": "Order split & settled successfully", "order_id": order["id"], "vendor_breakdown": vendor_totals}