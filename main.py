"""HASHWATCH - Main Application Entry Point.

Launches the basic CustomTkinter desktop window for the HASHWATCH
File Integrity Monitoring system.
"""

from __future__ import annotations

import sys
import tkinter as tk
from typing import Optional

try:
    import customtkinter as ctk
except ImportError:
    ctk = None  # Handled gracefully if dependencies are not yet installed


class HashwatchApp:
    """Minimal desktop application launcher for HASHWATCH using CustomTkinter."""

    def __init__(self) -> None:
        if ctk is None:
            raise ImportError(
                "CustomTkinter is not installed. Please run: pip install -r requirements.txt"
            )

        # Set standard visual appearance
        ctk.set_appearance_mode("System")  # Modes: "System", "Dark", "Light"
        ctk.set_default_color_theme("blue")  # Themes: "blue", "green", "dark-blue"

        # Initialize main application window
        self.root: ctk.CTk = ctk.CTk()
        self.root.title("HASHWATCH")
        self.root.geometry("640x420")
        self.root.minsize(500, 350)

        self._build_ui()

    def _build_ui(self) -> None:
        """Construct the foundational layout and welcome elements."""
        # Top Header Frame
        self.header_frame = ctk.CTkFrame(self.root, corner_radius=10)
        self.header_frame.pack(padx=20, pady=(20, 10), fill="x")

        self.title_label = ctk.CTkLabel(
            self.header_frame,
            text="HASHWATCH",
            font=ctk.CTkFont(size=26, weight="bold"),
        )
        self.title_label.pack(padx=15, pady=(15, 2))

        self.subtitle_label = ctk.CTkLabel(
            self.header_frame,
            text="File Integrity Monitoring System",
            font=ctk.CTkFont(size=14, slant="italic"),
        )
        self.subtitle_label.pack(padx=15, pady=(0, 5))

        self.tagline_label = ctk.CTkLabel(
            self.header_frame,
            text='"Every File. Every Change. Every Time."',
            font=ctk.CTkFont(size=12),
            text_color="gray",
        )
        self.tagline_label.pack(padx=15, pady=(0, 15))

        # Content / Status Placeholder Frame
        self.content_frame = ctk.CTkFrame(self.root, corner_radius=10)
        self.content_frame.pack(padx=20, pady=10, fill="both", expand=True)

        self.status_label = ctk.CTkLabel(
            self.content_frame,
            text="System Initialized: Foundation Ready",
            font=ctk.CTkFont(size=14, weight="bold"),
        )
        self.status_label.pack(pady=(40, 10))

        self.info_label = ctk.CTkLabel(
            self.content_frame,
            text="Modular architecture configured.\nCore hashing and monitoring modules ready to be integrated.",
            font=ctk.CTkFont(size=12),
            justify="center",
        )
        self.info_label.pack(pady=10)

        # Exit Button
        self.exit_button = ctk.CTkButton(
            self.content_frame,
            text="Close Window",
            command=self.root.destroy,
            width=140,
        )
        self.exit_button.pack(pady=(20, 20))

    def run(self) -> None:
        """Start the CustomTkinter main event loop."""
        self.root.mainloop()


def main() -> None:
    """Application entry point."""
    try:
        app = HashwatchApp()
        app.run()
    except ImportError as err:
        print(f"[HASHWATCH Error] {err}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
