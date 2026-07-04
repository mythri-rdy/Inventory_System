from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/low-stock", response_model=list[schemas.LowStockItem])
def low_stock(db: Session = Depends(get_db)):
    products = crud.get_low_stock(db)
    return [
        schemas.LowStockItem(
            id=p.id,
            sku=p.sku,
            name=p.name,
            quantity_on_hand=p.quantity_on_hand,
            reorder_threshold=p.reorder_threshold,
            supplier_name=p.supplier.name if p.supplier else None,
        )
        for p in products
    ]


@router.get("/inventory-summary", response_model=schemas.InventorySummary)
def inventory_summary(db: Session = Depends(get_db)):
    return crud.get_inventory_summary(db)


@router.get("/order-status-counts", response_model=list[schemas.OrderStatusCount])
def order_status_counts(db: Session = Depends(get_db)):
    return crud.get_order_status_counts(db)
