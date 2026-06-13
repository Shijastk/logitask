"""Schema smoke test: every ORM model maps to a table that the metadata can
create on a clean database. Runs against a throwaway in-memory SQLite engine so
it never touches the app's real app.db file."""

from sqlalchemy import create_engine, inspect

# Importing the package registers every model on Base.metadata.
from app.models import Base

EXPECTED_TABLES = {
    "categories",
    "products",
    "product_images",
    "orders",
    "order_items",
    "order_status_history",
}


def test_metadata_creates_expected_tables() -> None:
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)

    created = set(inspect(engine).get_table_names())

    missing = EXPECTED_TABLES - created
    assert not missing, f"missing tables: {sorted(missing)}"
