from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, EmailStr, Field, ConfigDict

from .models import OrderStatus


# ---------- Supplier ----------
class SupplierBase(BaseModel):
    name: str = Field(..., max_length=150)
    contact_email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=30)
    address: Optional[str] = None


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class SupplierOut(SupplierBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------- Product ----------
class ProductBase(BaseModel):
    sku: str = Field(..., max_length=50)
    name: str = Field(..., max_length=150)
    description: Optional[str] = None
    category: Optional[str] = Field(None, max_length=80)
    unit_price: float = Field(..., ge=0)
    quantity_on_hand: int = Field(0, ge=0)
    reorder_threshold: int = Field(10, ge=0)
    supplier_id: Optional[int] = None


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    sku: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    unit_price: Optional[float] = Field(None, ge=0)
    quantity_on_hand: Optional[int] = Field(None, ge=0)
    reorder_threshold: Optional[int] = Field(None, ge=0)
    supplier_id: Optional[int] = None


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime


class ProductAdjustStock(BaseModel):
    delta: int = Field(..., description="Positive to add stock, negative to remove")


# ---------- Order ----------
class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., gt=0)


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    quantity: int
    unit_price_at_order: float


class OrderCreate(BaseModel):
    customer_name: str = Field(..., max_length=150)
    customer_email: Optional[EmailStr] = None
    items: List[OrderItemCreate] = Field(..., min_length=1)


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    customer_name: str
    customer_email: Optional[str] = None
    status: OrderStatus
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemOut] = []


# ---------- Reports ----------
class LowStockItem(BaseModel):
    id: int
    sku: str
    name: str
    quantity_on_hand: int
    reorder_threshold: int
    supplier_name: Optional[str] = None


class InventorySummary(BaseModel):
    total_products: int
    total_units_on_hand: int
    total_inventory_value: float
    low_stock_count: int
    categories: int


class OrderStatusCount(BaseModel):
    status: OrderStatus
    count: int
