"""Data module for HASHWATCH.

Provides paths and utility helpers for baseline schemas and scan records.
Note: Generated baseline and scan history JSON files are kept out of version control.
"""

from pathlib import Path

# Base data directory where user-generated baselines and scan histories are saved
DATA_DIR: Path = Path(__file__).resolve().parent

__all__: list[str] = ["DATA_DIR"]
