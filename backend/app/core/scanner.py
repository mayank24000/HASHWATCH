"""Safe filesystem scanner for HASHWATCH.

Scans only user-selected files and folders. Never follows symbolic links by default
and excludes HASHWATCH's internal data/reports directories unless explicitly chosen.
"""

import logging
import os
from pathlib import Path
from typing import Iterable

from app.core.config import DATA_DIR, REPORTS_DIR

logger = logging.getLogger(__name__)


def normalize_path_key(path: Path) -> str:
    """Return a platform-normalized key for deduplicating paths (case-insensitive on Windows)."""
    return os.path.normcase(str(path.resolve()))


def contains_symlink(path: Path) -> bool:
    """Return True when the path or any existing parent component is a symlink."""
    absolute = path.absolute()
    return any(part.is_symlink() for part in (*reversed(absolute.parents), absolute))


def validate_user_path(raw_path: str) -> Path:
    """Validate and resolve a user-supplied path string.

    Rejects empty strings, null bytes, and non-existent paths.
    """
    cleaned = raw_path.strip()
    if not cleaned or "\x00" in cleaned:
        raise ValueError("Invalid path provided.")

    candidate = Path(cleaned).expanduser()
    if contains_symlink(candidate):
        raise ValueError(f"Symbolic links are not followed by default: {cleaned}")
    resolved = candidate.resolve()

    if not resolved.exists():
        raise FileNotFoundError(f"Path does not exist: {cleaned}")
    return resolved


def _is_excluded_internal_dir(path: Path, explicitly_selected: set[str]) -> bool:
    """Prevent accidental scanning of HASHWATCH's own data/reports directories."""
    key = normalize_path_key(path)
    if key in explicitly_selected:
        return False

    internal_dirs = {
        normalize_path_key(DATA_DIR),
        normalize_path_key(REPORTS_DIR),
    }
    return key in internal_dirs


def collect_monitored_files(
    selected_paths: Iterable[str],
) -> tuple[list[Path], list[dict[str, str]]]:
    """Expand user-selected files and folders into a deduplicated list of regular files.

    Returns:
        A tuple of (discovered_files, scan_errors).
    """
    discovered: dict[str, Path] = {}
    errors: list[dict[str, str]] = []

    resolved_targets: list[Path] = []
    explicit_keys: set[str] = set()

    for raw in selected_paths:
        try:
            target = validate_user_path(raw)
            resolved_targets.append(target)
            explicit_keys.add(normalize_path_key(target))
        except (ValueError, FileNotFoundError, OSError) as exc:
            logger.warning("Target path validation failed for %r: %s", raw, exc)
            errors.append({"path": raw, "error": str(exc)})

    for target in resolved_targets:
        if target.is_file():
            key = normalize_path_key(target)
            discovered[key] = target
            continue

        if target.is_dir():
            for root, dirnames, filenames in os.walk(target, followlinks=False):
                root_path = Path(root)

                # Prune symlinks and internal HASHWATCH storage directories in-place
                filtered_dirs: list[str] = []
                for dname in dirnames:
                    sub_dir = root_path / dname
                    if sub_dir.is_symlink():
                        continue
                    if _is_excluded_internal_dir(sub_dir, explicit_keys):
                        continue
                    filtered_dirs.append(dname)
                dirnames[:] = filtered_dirs

                for fname in filenames:
                    file_path = root_path / fname
                    try:
                        if file_path.is_symlink():
                            continue
                        key = normalize_path_key(file_path)
                        discovered[key] = file_path
                    except OSError as exc:
                        logger.warning("Skipping inaccessible entry %s: %s", file_path, exc)
                        errors.append({"path": str(file_path), "error": str(exc)})

    sorted_files = sorted(discovered.values(), key=lambda p: str(p).lower())
    return sorted_files, errors
