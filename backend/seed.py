"""
Populate the database with demo suppliers, products, and orders so the
dashboard and reports have something meaningful to show.

Run with:  python seed.py   (from the backend/ directory, inside the venv
or the running container: docker compose exec backend python seed.py)
"""
from app.database import Base, engine, SessionLocal
from app import models, crud, schemas

Base.metadata.create_all(bind=engine)
db = SessionLocal()

if db.query(models.Supplier).count() > 0:
    print("Database already has data — skipping seed.")
else:
    suppliers = [
        crud.create_supplier(db, schemas.SupplierCreate(
            name="Northwind Distributors", contact_email="sales@northwind.example", phone="555-0101")),
        crud.create_supplier(db, schemas.SupplierCreate(
            name="Great Lakes Hardware Co.", contact_email="orders@greatlakes.example", phone="555-0142")),
        crud.create_supplier(db, schemas.SupplierCreate(
            name="Pacific Coast Textiles", contact_email="hello@pacifictex.example", phone="555-0198")),
    ]

    products_data = [
        ("SKU-1001", "Cordless Drill 18V", "Power Tools", 89.99, 42, 10, 0),
        ("SKU-1002", "Steel Hex Bolts (100pk)", "Fasteners", 14.50, 8, 15, 1),
        ("SKU-1003", "Safety Goggles", "Safety Equipment", 6.25, 120, 20, 1),
        ("SKU-1004", "Cotton Work Gloves (12pk)", "Safety Equipment", 22.00, 5, 10, 2),
        ("SKU-1005", "Aluminum Ladder 6ft", "Tools", 129.00, 18, 5, 1),
        ("SKU-1006", "LED Work Light", "Electrical", 34.99, 3, 8, 0),
        ("SKU-1007", "PVC Pipe 1in (10ft)", "Plumbing", 9.75, 60, 20, 0),
        ("SKU-1008", "Canvas Tarp 10x12", "Outdoor", 27.50, 2, 6, 2),
        ("SKU-1009", "Digital Caliper", "Measuring Tools", 45.00, 25, 5, 1),
        ("SKU-1010", "Extension Cord 50ft", "Electrical", 31.20, 14, 10, 0),
    ]

    products = []
    for sku, name, category, price, qty, threshold, supplier_idx in products_data:
        p = crud.create_product(db, schemas.ProductCreate(
            sku=sku, name=name, category=category, unit_price=price,
            quantity_on_hand=qty, reorder_threshold=threshold,
            supplier_id=suppliers[supplier_idx].id,
        ))
        products.append(p)

    order1 = crud.create_order(db, schemas.OrderCreate(
        customer_name="Ada Lovelace", customer_email="ada@example.com",
        items=[
            schemas.OrderItemCreate(product_id=products[0].id, quantity=2),
            schemas.OrderItemCreate(product_id=products[2].id, quantity=5),
        ],
    ))
    crud.update_order_status(db, order1.id, models.OrderStatus.shipped)

    order2 = crud.create_order(db, schemas.OrderCreate(
        customer_name="Grace Hopper", customer_email="grace@example.com",
        items=[schemas.OrderItemCreate(product_id=products[4].id, quantity=1)],
    ))
    crud.update_order_status(db, order2.id, models.OrderStatus.processing)

    order3 = crud.create_order(db, schemas.OrderCreate(
        customer_name="Alan Turing", customer_email="alan@example.com",
        items=[
            schemas.OrderItemCreate(product_id=products[6].id, quantity=10),
            schemas.OrderItemCreate(product_id=products[9].id, quantity=3),
        ],
    ))

    print(f"Seeded {len(suppliers)} suppliers, {len(products)} products, 3 orders.")

db.close()
