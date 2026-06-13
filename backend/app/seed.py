"""Idempotent demo-data seeder.

Run with ``python -m app.seed`` from the ``backend`` directory. Populates the
database with categories, products (including low- and out-of-stock variations)
and a spread of historical orders so the dashboard analytics have something
meaningful to chart. Running it again on a populated database is a no-op.

Note: orders are written as *historical* records and intentionally do NOT
decrement product stock — the seeded stock levels are treated as the current
on-hand quantities so the low-stock indicators stay deterministic.
"""

from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func, select

from app.core.database import Base, SessionLocal, engine
from app.models.category import Category
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.order_status_history import OrderStatusHistory
from app.models.product import Product
from app.schemas.enums import (
    FulfillmentStatus,
    OrderStatus,
    PaymentStatus,
    ProductStatus,
)

# Fixed seed keeps the generated orders reproducible across runs.
random.seed(1337)

_TAX_RATE = Decimal("0.08")
_CENTS = Decimal("0.01")
_SHIPPING_OPTIONS = [Decimal("0.00"), Decimal("5.00"), Decimal("9.99")]


CATEGORIES = [
    ("Electronics", "Audio, wearables, and desk peripherals."),
    ("Apparel", "Everyday and performance clothing."),
    ("Home & Kitchen", "Cookware, decor, and small homewares."),
]

# (category index, name, sku, price, cost, stock, low_stock_threshold, status)
PRODUCTS = [
    (0, "Aurora Wireless Headphones", "ELEC-AUR-001", "129.99", "70.00", 42, 10, ProductStatus.ACTIVE),
    (0, "Pulse Bluetooth Speaker", "ELEC-PLS-002", "59.99", "28.00", 8, 10, ProductStatus.ACTIVE),
    (0, "Nimbus Smartwatch", "ELEC-NMB-003", "199.99", "110.00", 25, 8, ProductStatus.ACTIVE),
    (0, "Vertex 4K Webcam", "ELEC-VTX-004", "89.99", "45.00", 3, 5, ProductStatus.ACTIVE),
    (0, "Quartz Mechanical Keyboard", "ELEC-QTZ-005", "119.99", "60.00", 60, 12, ProductStatus.ACTIVE),
    (0, "Helix USB-C Hub", "ELEC-HLX-006", "39.99", "18.00", 5, 5, ProductStatus.ACTIVE),
    (0, "Lumen Desk Lamp Pro", "ELEC-LMN-007", "49.99", "22.00", 30, 10, ProductStatus.DRAFT),
    (0, "Orbit Wireless Charger", "ELEC-ORB-008", "29.99", "12.00", 0, 5, ProductStatus.ACTIVE),
    (1, "Summit Merino Hoodie", "APP-SMT-009", "89.99", "40.00", 50, 15, ProductStatus.ACTIVE),
    (1, "Drift Relaxed Tee", "APP-DRF-010", "24.99", "9.00", 120, 20, ProductStatus.ACTIVE),
    (1, "Trailblazer Joggers", "APP-TRB-011", "64.99", "28.00", 12, 15, ProductStatus.ACTIVE),
    (1, "Cascade Rain Jacket", "APP-CSC-012", "139.99", "65.00", 18, 10, ProductStatus.ACTIVE),
    (1, "Atlas Leather Belt", "APP-ATL-013", "34.99", "14.00", 7, 10, ProductStatus.ACTIVE),
    (1, "Nomad Beanie", "APP-NMD-014", "19.99", "6.00", 90, 25, ProductStatus.ACTIVE),
    (1, "Vega Performance Socks", "APP-VEG-015", "14.99", "4.00", 200, 30, ProductStatus.ACTIVE),
    (1, "Echo Canvas Sneakers", "APP-ECH-016", "79.99", "35.00", 40, 12, ProductStatus.ARCHIVED),
    (2, "Ember Ceramic Mug Set", "HOME-EMB-017", "32.99", "12.00", 65, 15, ProductStatus.ACTIVE),
    (2, "Verdant Cast Iron Skillet", "HOME-VRD-018", "49.99", "22.00", 9, 10, ProductStatus.ACTIVE),
    (2, "Sift Pour-Over Coffee Maker", "HOME-SFT-019", "44.99", "18.00", 33, 10, ProductStatus.ACTIVE),
    (2, "Bloom Scented Candle Trio", "HOME-BLM-020", "27.99", "10.00", 4, 8, ProductStatus.ACTIVE),
    (2, "Slate Knife Block Set", "HOME-SLT-021", "119.99", "55.00", 22, 8, ProductStatus.ACTIVE),
    (2, "Haven Bamboo Cutting Board", "HOME-HVN-022", "29.99", "11.00", 70, 15, ProductStatus.ACTIVE),
    (2, "Glow Himalayan Salt Lamp", "HOME-GLW-023", "24.99", "9.00", 6, 10, ProductStatus.ACTIVE),
    (2, "Terra Stoneware Bowl Set", "HOME-TRA-024", "54.99", "24.00", 0, 6, ProductStatus.DRAFT),
]

CUSTOMERS = [
    ("Olivia Bennett", "olivia.bennett@example.com"),
    ("Liam Carter", "liam.carter@example.com"),
    ("Sophia Nguyen", "sophia.nguyen@example.com"),
    ("Noah Patel", "noah.patel@example.com"),
    ("Emma Rodriguez", "emma.rodriguez@example.com"),
    ("Mason Kim", "mason.kim@example.com"),
    ("Ava Thompson", "ava.thompson@example.com"),
    ("Lucas Silva", "lucas.silva@example.com"),
    ("Isabella Rossi", "isabella.rossi@example.com"),
    ("Ethan Walker", "ethan.walker@example.com"),
    ("Mia Andersson", "mia.andersson@example.com"),
    ("James O'Connor", "james.oconnor@example.com"),
]

# Target final status for each of the 40 orders. Weighted toward delivered so the
# distribution donut and revenue numbers read like a healthy store.
ORDER_STATUS_PLAN = (
    [OrderStatus.DELIVERED] * 14
    + [OrderStatus.SHIPPED] * 6
    + [OrderStatus.PROCESSING] * 5
    + [OrderStatus.CONFIRMED] * 4
    + [OrderStatus.PENDING] * 5
    + [OrderStatus.CANCELLED] * 4
    + [OrderStatus.RETURNED] * 2
)

# Canonical happy-path lifecycle used to synthesise each order's history trail.
_MAIN_CHAIN = [
    OrderStatus.PENDING,
    OrderStatus.CONFIRMED,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
]

# Final status → (payment_status, fulfillment_status).
_DERIVED_STATUS = {
    OrderStatus.PENDING: (PaymentStatus.PENDING, FulfillmentStatus.UNFULFILLED),
    OrderStatus.CONFIRMED: (PaymentStatus.PAID, FulfillmentStatus.UNFULFILLED),
    OrderStatus.PROCESSING: (PaymentStatus.PAID, FulfillmentStatus.UNFULFILLED),
    OrderStatus.SHIPPED: (PaymentStatus.PAID, FulfillmentStatus.PARTIAL),
    OrderStatus.DELIVERED: (PaymentStatus.PAID, FulfillmentStatus.FULFILLED),
    OrderStatus.CANCELLED: (PaymentStatus.FAILED, FulfillmentStatus.UNFULFILLED),
    OrderStatus.RETURNED: (PaymentStatus.REFUNDED, FulfillmentStatus.RETURNED),
}

_STATUS_NOTES = {
    OrderStatus.PENDING: "Order created",
    OrderStatus.CONFIRMED: "Payment confirmed",
    OrderStatus.PROCESSING: "Preparing for shipment",
    OrderStatus.SHIPPED: "Handed to carrier",
    OrderStatus.DELIVERED: "Delivered to customer",
    OrderStatus.CANCELLED: "Order cancelled",
    OrderStatus.RETURNED: "Item returned and refunded",
}


def _status_path(target: OrderStatus) -> list[OrderStatus]:
    if target is OrderStatus.CANCELLED:
        return [OrderStatus.PENDING, OrderStatus.CANCELLED]
    if target is OrderStatus.RETURNED:
        return [*_MAIN_CHAIN, OrderStatus.RETURNED]
    return _MAIN_CHAIN[: _MAIN_CHAIN.index(target) + 1]


def seed() -> None:
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        if db.execute(select(func.count()).select_from(Category)).scalar_one() > 0:
            print("Database already seeded — skipping.")
            return

        categories = _seed_categories(db)
        products = _seed_products(db, categories)
        db.flush()  # assign ids so order items can snapshot real product rows

        sellable = [p for p in products if p.status == ProductStatus.ACTIVE]
        order_count = _seed_orders(db, sellable)

        db.commit()
        print(
            f"Seeded {len(categories)} categories, {len(products)} products, "
            f"and {order_count} orders."
        )


def _seed_categories(db) -> list[Category]:
    categories = [
        Category(name=name, slug=_slug(name), description=description)
        for name, description in CATEGORIES
    ]
    db.add_all(categories)
    return categories


def _seed_products(db, categories: list[Category]) -> list[Product]:
    products = [
        Product(
            name=name,
            sku=sku,
            description=f"{name} — a customer favourite.",
            category=categories[category_index],
            price=Decimal(price),
            cost=Decimal(cost),
            currency="USD",
            stock_quantity=stock,
            low_stock_threshold=threshold,
            status=status,
        )
        for category_index, name, sku, price, cost, stock, threshold, status in PRODUCTS
    ]
    db.add_all(products)
    return products


def _seed_orders(db, sellable: list[Product]) -> int:
    now = datetime.now(timezone.utc)

    for sequence, target in enumerate(ORDER_STATUS_PLAN, start=1):
        placed_at = now - timedelta(
            days=random.randint(0, 59),
            hours=random.randint(0, 23),
            minutes=random.randint(0, 59),
        )
        customer_name, customer_email = random.choice(CUSTOMERS)

        order = Order(
            order_number=f"ORD-{placed_at:%Y%m%d}-{sequence:04d}",
            customer_name=customer_name,
            customer_email=customer_email,
            shipping_address=f"{random.randint(10, 9990)} Market St, Springfield",
            currency="USD",
            created_at=placed_at,
        )

        subtotal = _attach_items(order, sellable)
        tax = (subtotal * _TAX_RATE).quantize(_CENTS)
        shipping = random.choice(_SHIPPING_OPTIONS)
        order.subtotal = subtotal
        order.tax = tax
        order.shipping = shipping
        order.total = subtotal + tax + shipping

        last_changed = _attach_history(order, target, placed_at)
        order.status = target
        order.payment_status, order.fulfillment_status = _DERIVED_STATUS[target]
        order.updated_at = last_changed

        db.add(order)

    return len(ORDER_STATUS_PLAN)


def _attach_items(order: Order, sellable: list[Product]) -> Decimal:
    line_products = random.sample(sellable, k=random.randint(1, min(4, len(sellable))))
    subtotal = Decimal("0.00")

    for product in line_products:
        quantity = random.randint(1, 5)
        line_total = (product.price * quantity).quantize(_CENTS)
        subtotal += line_total
        order.items.append(
            OrderItem(
                product_id=product.id,
                product_name=product.name,
                sku=product.sku,
                unit_price=product.price,
                quantity=quantity,
                line_total=line_total,
            )
        )

    return subtotal


def _attach_history(
    order: Order, target: OrderStatus, placed_at: datetime
) -> datetime:
    path = _status_path(target)
    changed_at = placed_at

    for index, current in enumerate(path):
        changed_at = placed_at + timedelta(hours=8 * index)
        order.status_history.append(
            OrderStatusHistory(
                from_status=path[index - 1] if index > 0 else None,
                to_status=current,
                note=_STATUS_NOTES[current],
                created_at=changed_at,
            )
        )

    return changed_at


def _slug(value: str) -> str:
    return (
        value.lower()
        .replace("&", "and")
        .replace(" ", "-")
        .replace("--", "-")
        .strip("-")
    )


if __name__ == "__main__":
    seed()
