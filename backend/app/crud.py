from typing import Optional, List

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from . import models, schemas


# ---------- Suppliers ----------
def create_supplier(db: Session, supplier: schemas.SupplierCreate) -> models.Supplier:
    db_obj = models.Supplier(**supplier.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def get_suppliers(db: Session, skip: int = 0, limit: int = 100) -> List[models.Supplier]:
    return db.query(models.Supplier).offset(skip).limit(limit).all()


def get_supplier(db: Session, supplier_id: int) -> Optional[models.Supplier]:
    return db.query(models.Supplier).filter(models.Supplier.id == supplier_id).first()


def update_supplier(db: Session, supplier_id: int, patch: schemas.SupplierUpdate) -> Optional[models.Supplier]:
    db_obj = get_supplier(db, supplier_id)
    if not db_obj:
        return None
    for field, value in patch.model_dump(exclude_unset=True).items():
        setattr(db_obj, field, value)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def delete_supplier(db: Session, supplier_id: int) -> bool:
    db_obj = get_supplier(db, supplier_id)
    if not db_obj:
        return False
    db.delete(db_obj)
    db.commit()
    return True


# ---------- Products ----------
def create_product(db: Session, product: schemas.ProductCreate) -> models.Product:
    db_obj = models.Product(**product.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def get_products(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    category: Optional[str] = None,
    search: Optional[str] = None,
) -> List[models.Product]:
    q = db.query(models.Product)
    if category:
        q = q.filter(models.Product.category == category)
    if search:
        like = f"%{search}%"
        q = q.filter((models.Product.name.ilike(like)) | (models.Product.sku.ilike(like)))
    return q.order_by(models.Product.name).offset(skip).limit(limit).all()


def get_product(db: Session, product_id: int) -> Optional[models.Product]:
    return db.query(models.Product).filter(models.Product.id == product_id).first()


def update_product(db: Session, product_id: int, patch: schemas.ProductUpdate) -> Optional[models.Product]:
    db_obj = get_product(db, product_id)
    if not db_obj:
        return None
    for field, value in patch.model_dump(exclude_unset=True).items():
        setattr(db_obj, field, value)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def adjust_stock(db: Session, product_id: int, delta: int) -> Optional[models.Product]:
    db_obj = get_product(db, product_id)
    if not db_obj:
        return None
    new_qty = db_obj.quantity_on_hand + delta
    if new_qty < 0:
        raise ValueError("Insufficient stock for this adjustment")
    db_obj.quantity_on_hand = new_qty
    db.commit()
    db.refresh(db_obj)
    return db_obj


def delete_product(db: Session, product_id: int) -> bool:
    db_obj = get_product(db, product_id)
    if not db_obj:
        return False
    db.delete(db_obj)
    db.commit()
    return True


# ---------- Orders ----------
def create_order(db: Session, order: schemas.OrderCreate) -> models.Order:
    """
    v1: straightforward read-check-write stock decrement, no row locking.
    Acceptable for a single-writer / low-concurrency demo; documented as a
    known limitation to revisit with SELECT ... FOR UPDATE in v2.
    """
    products_by_id = {}
    for item in order.items:
        product = get_product(db, item.product_id)
        if not product:
            raise ValueError(f"Product {item.product_id} not found")
        if product.quantity_on_hand < item.quantity:
            raise ValueError(
                f"Insufficient stock for '{product.name}': "
                f"requested {item.quantity}, available {product.quantity_on_hand}"
            )
        products_by_id[item.product_id] = product

    db_order = models.Order(
        customer_name=order.customer_name,
        customer_email=order.customer_email,
        status=models.OrderStatus.pending,
    )
    db.add(db_order)
    db.flush()  # assigns db_order.id without committing

    for item in order.items:
        product = products_by_id[item.product_id]
        db_item = models.OrderItem(
            order_id=db_order.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price_at_order=product.unit_price,
        )
        product.quantity_on_hand -= item.quantity
        db.add(db_item)

    db.commit()
    db.refresh(db_order)
    return db_order


def get_orders(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    status: Optional[models.OrderStatus] = None,
) -> List[models.Order]:
    q = db.query(models.Order).options(joinedload(models.Order.items))
    if status:
        q = q.filter(models.Order.status == status)
    return q.order_by(models.Order.created_at.desc()).offset(skip).limit(limit).all()


def get_order(db: Session, order_id: int) -> Optional[models.Order]:
    return (
        db.query(models.Order)
        .options(joinedload(models.Order.items))
        .filter(models.Order.id == order_id)
        .first()
    )


def update_order_status(db: Session, order_id: int, status: models.OrderStatus) -> Optional[models.Order]:
    db_obj = get_order(db, order_id)
    if not db_obj:
        return None
    db_obj.status = status
    db.commit()
    db.refresh(db_obj)
    return db_obj


# ---------- Reports ----------
def get_low_stock(db: Session) -> List[models.Product]:
    return (
        db.query(models.Product)
        .filter(models.Product.quantity_on_hand <= models.Product.reorder_threshold)
        .order_by(models.Product.quantity_on_hand.asc())
        .all()
    )


def get_inventory_summary(db: Session) -> dict:
    total_products = db.query(func.count(models.Product.id)).scalar() or 0
    total_units = db.query(func.coalesce(func.sum(models.Product.quantity_on_hand), 0)).scalar() or 0
    total_value = (
        db.query(func.coalesce(func.sum(models.Product.quantity_on_hand * models.Product.unit_price), 0.0)).scalar()
        or 0.0
    )
    low_stock_count = (
        db.query(func.count(models.Product.id))
        .filter(models.Product.quantity_on_hand <= models.Product.reorder_threshold)
        .scalar()
        or 0
    )
    categories = db.query(func.count(func.distinct(models.Product.category))).scalar() or 0
    return {
        "total_products": total_products,
        "total_units_on_hand": total_units,
        "total_inventory_value": round(float(total_value), 2),
        "low_stock_count": low_stock_count,
        "categories": categories,
    }


def get_order_status_counts(db: Session) -> List[dict]:
    rows = (
        db.query(models.Order.status, func.count(models.Order.id))
        .group_by(models.Order.status)
        .all()
    )
    return [{"status": status, "count": count} for status, count in rows]
