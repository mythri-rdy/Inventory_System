from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db

router = APIRouter(prefix="/api/suppliers", tags=["suppliers"])


@router.post("", response_model=schemas.SupplierOut, status_code=201)
def create_supplier(supplier: schemas.SupplierCreate, db: Session = Depends(get_db)):
    return crud.create_supplier(db, supplier)


@router.get("", response_model=list[schemas.SupplierOut])
def list_suppliers(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_suppliers(db, skip, limit)


@router.get("/{supplier_id}", response_model=schemas.SupplierOut)
def get_supplier(supplier_id: int, db: Session = Depends(get_db)):
    obj = crud.get_supplier(db, supplier_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return obj


@router.patch("/{supplier_id}", response_model=schemas.SupplierOut)
def update_supplier(supplier_id: int, patch: schemas.SupplierUpdate, db: Session = Depends(get_db)):
    obj = crud.update_supplier(db, supplier_id, patch)
    if not obj:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return obj


@router.delete("/{supplier_id}", status_code=204)
def delete_supplier(supplier_id: int, db: Session = Depends(get_db)):
    ok = crud.delete_supplier(db, supplier_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Supplier not found")
