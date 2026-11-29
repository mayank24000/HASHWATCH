"""Basic unit tests verifying package imports and directory structure."""

import importlib


def test_hashwatch_import() -> None:
    """Verify that the primary hashwatch package can be imported."""
    package = importlib.import_module("hashwatch")
    assert package is not None
    assert hasattr(package, "__version__")
    assert package.__version__ == "0.1.0"


def test_core_package_import() -> None:
    """Verify that the hashwatch.core subpackage can be imported."""
    core = importlib.import_module("hashwatch.core")
    assert core is not None


def test_ui_package_import() -> None:
    """Verify that the hashwatch.ui subpackage can be imported."""
    ui = importlib.import_module("hashwatch.ui")
    assert ui is not None


def test_data_package_import() -> None:
    """Verify that the hashwatch.data subpackage and DATA_DIR can be imported."""
    data = importlib.import_module("hashwatch.data")
    assert data is not None
    assert hasattr(data, "DATA_DIR")
    assert data.DATA_DIR.exists()
