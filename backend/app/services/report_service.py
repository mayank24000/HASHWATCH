"""PDF report generation service for HASHWATCH.

Produces a professional security assessment report using ReportLab.
Reports are saved to backend/reports/ and never modify monitored files.
"""

import logging
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    LongTable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.pdfgen.canvas import Canvas

from app.core.config import REPORTS_DIR
from app.storage.json_store import JsonStore

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# HASHWATCH Tactical Modern palette
# ---------------------------------------------------------------------------
HW_BG = colors.HexColor("#142B2B")
HW_PANEL = colors.HexColor("#1A3333")
HW_ELEVATED = colors.HexColor("#203D3D")
HW_ACCENT = colors.HexColor("#FFB547")
HW_SECONDARY = colors.HexColor("#ADBDAD")
HW_SUCCESS = colors.HexColor("#ADBDAD")
HW_WARNING = colors.HexColor("#FFB547")
HW_DANGER = colors.HexColor("#D5DDD5")
HW_TEXT = colors.HexColor("#E8F1E8")
HW_TEXT_SECONDARY = colors.HexColor("#ADBDAD")
HW_BORDER = colors.HexColor("#345151")

# Status → colour mapping
STATUS_COLORS: dict[str, Any] = {
    "UNCHANGED": HW_SUCCESS,
    "MODIFIED":  HW_WARNING,
    "DELETED":   HW_DANGER,
    "NEW":       HW_ACCENT,
    "ERROR":     HW_SECONDARY,
    "PENDING":   HW_TEXT_SECONDARY,
}


def _build_styles() -> dict[str, ParagraphStyle]:
    """Create the custom paragraph styles used throughout the report."""
    base = getSampleStyleSheet()

    def _style(name: str, **kwargs) -> ParagraphStyle:
        return ParagraphStyle(name, parent=base["Normal"], **kwargs)

    return {
        "title": _style(
            "HW_Title",
            fontSize=24,
            textColor=HW_TEXT,
            spaceAfter=4,
            fontName="Helvetica-Bold",
            alignment=TA_LEFT,
        ),
        "tagline": _style(
            "HW_Tagline",
            fontSize=9,
            textColor=HW_ACCENT,
            spaceAfter=2,
            fontName="Helvetica",
            alignment=TA_LEFT,
        ),
        "section_heading": _style(
            "HW_SectionHeading",
            fontSize=11,
            textColor=HW_ACCENT,
            spaceBefore=14,
            spaceAfter=6,
            fontName="Helvetica-Bold",
            alignment=TA_LEFT,
        ),
        "body": _style(
            "HW_Body",
            fontSize=8.5,
            textColor=HW_TEXT,
            spaceAfter=4,
            fontName="Helvetica",
            leading=13,
            alignment=TA_LEFT,
        ),
        "mono": _style(
            "HW_Mono",
            fontSize=7.5,
            textColor=HW_TEXT_SECONDARY,
            fontName="Courier",
            leading=11,
            alignment=TA_LEFT,
            wordWrap="CJK",
            splitLongWords=1,
        ),
        "mono_accent": _style(
            "HW_MonoAccent",
            fontSize=7.5,
            textColor=HW_ACCENT,
            fontName="Courier",
            leading=11,
            alignment=TA_LEFT,
            wordWrap="CJK",
            splitLongWords=1,
        ),
        "label": _style(
            "HW_Label",
            fontSize=7,
            textColor=HW_TEXT_SECONDARY,
            fontName="Helvetica-Bold",
            alignment=TA_LEFT,
        ),
        "value": _style(
            "HW_Value",
            fontSize=8.5,
            textColor=HW_TEXT,
            fontName="Helvetica",
            alignment=TA_LEFT,
        ),
        "footer": _style(
            "HW_Footer",
            fontSize=7,
            textColor=HW_TEXT_SECONDARY,
            fontName="Helvetica",
            alignment=TA_CENTER,
        ),
        "status_ok": _style(
            "HW_StatusOK",
            fontSize=9,
            textColor=HW_SUCCESS,
            fontName="Helvetica-Bold",
            alignment=TA_CENTER,
        ),
        "status_bad": _style(
            "HW_StatusBad",
            fontSize=9,
            textColor=HW_DANGER,
            fontName="Helvetica-Bold",
            alignment=TA_CENTER,
        ),
        "status_warn": _style(
            "HW_StatusWarn",
            fontSize=9,
            textColor=HW_WARNING,
            fontName="Helvetica-Bold",
            alignment=TA_CENTER,
        ),
        "table_header": _style(
            "HW_TableHeader",
            fontSize=7.5,
            textColor=HW_ACCENT,
            fontName="Helvetica-Bold",
            alignment=TA_LEFT,
        ),
        "table_cell": _style(
            "HW_TableCell",
            fontSize=7,
            textColor=HW_TEXT,
            fontName="Helvetica",
            leading=10,
            alignment=TA_LEFT,
        ),
        "table_cell_mono": _style(
            "HW_TableCellMono",
            fontSize=6.5,
            textColor=HW_TEXT_SECONDARY,
            fontName="Courier",
            leading=10,
            alignment=TA_LEFT,
            wordWrap="CJK",
            splitLongWords=1,
        ),
        "right": _style(
            "HW_Right",
            fontSize=8,
            textColor=HW_TEXT_SECONDARY,
            fontName="Helvetica",
            alignment=TA_RIGHT,
        ),
    }


def _hr(color: Any = HW_BORDER) -> HRFlowable:
    """Return a styled horizontal rule."""
    return HRFlowable(width="100%", thickness=0.5, color=color, spaceAfter=6)


def _status_color(status: str) -> Any:
    return STATUS_COLORS.get(status.upper(), HW_TEXT_SECONDARY)


def _short_hash(h: str | None) -> str:
    return h or "—"


def _safe(value: Any) -> str:
    """Escape stored/user-controlled values before inserting them into Paragraph markup."""
    return escape(str(value if value is not None else "—"))


def _fmt_ts(iso: str | None) -> str:
    if not iso:
        return "—"
    try:
        dt = datetime.fromisoformat(iso.replace("Z", "+00:00"))
        return dt.strftime("%Y-%m-%d %H:%M:%S UTC")
    except ValueError:
        return iso


def _fmt_size(size: int | None) -> str:
    if size is None:
        return "—"
    if size < 1024:
        return f"{size} B"
    if size < 1024 * 1024:
        return f"{size / 1024:.1f} KB"
    return f"{size / (1024 * 1024):.2f} MB"


def _overall_verdict_style(status: str, styles: dict) -> ParagraphStyle:
    s = status.upper()
    if s in ("SECURE", "CLEAN", "UNCHANGED"):
        return styles["status_ok"]
    if s in ("ALERT", "MODIFIED", "NEW", "WARNING"):
        return styles["status_warn"]
    return styles["status_bad"]


class ReportService:
    """Generates PDF security assessment reports from stored HASHWATCH data."""

    def __init__(self, store: JsonStore | None = None) -> None:
        self.store = store or JsonStore()
        REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def generate_report(self, scan_id: str | None = None) -> dict[str, Any]:
        """Generate a PDF report for the given scan_id (or the latest scan).

        Returns metadata about the generated file, including its filename and path.
        """
        # --- gather data ----------------------------------------------------
        history = self.store.get_scan_history()
        if not history:
            raise ValueError("No integrity scans found. Run a scan before generating a report.")

        if scan_id:
            scan = next((s for s in history if str(s.get("scan_id")) == str(scan_id)), None)
            if not scan:
                raise ValueError(f"Scan ID '{scan_id}' not found in scan history.")
        else:
            scan = history[0]  # most recent

        baseline_info = self.store.get_baseline()
        has_target_snapshot = "targets" in scan
        targets = list(scan.get("targets", []) if has_target_snapshot else self.store.get_targets())
        events = self._events_since_scan(self.store.get_events(), scan)
        generated_at = datetime.now(timezone.utc).isoformat()

        # --- output filename ------------------------------------------------
        ts_slug = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        report_id = str(uuid.uuid4())
        filename = f"hashwatch_report_{ts_slug}_{report_id}.pdf"
        output_path = REPORTS_DIR / filename

        # --- build PDF -------------------------------------------------------
        self._build_pdf(output_path, scan, baseline_info, targets, events, generated_at)

        logger.info("PDF report generated: %s", output_path)
        return {
            "report_id": report_id,
            "filename": filename,
            "scan_id": scan.get("scan_id"),
            "generated_at": generated_at,
            "file_path": str(output_path),
            "file_size_bytes": output_path.stat().st_size,
        }

    @staticmethod
    def _events_since_scan(events: list[dict], scan: dict) -> list[dict]:
        """Include recorded events from the scan timestamp through report generation."""
        scanned_at = scan.get("scanned_at")
        if not scanned_at:
            return []
        try:
            lower_bound = datetime.fromisoformat(str(scanned_at).replace("Z", "+00:00"))
        except ValueError:
            return []
        if lower_bound.tzinfo is None:
            lower_bound = lower_bound.replace(tzinfo=timezone.utc)

        relevant = []
        for event in events:
            try:
                event_at = datetime.fromisoformat(str(event.get("timestamp", "")).replace("Z", "+00:00"))
                if event_at.tzinfo is None:
                    event_at = event_at.replace(tzinfo=timezone.utc)
                if event_at >= lower_bound:
                    relevant.append(event)
            except ValueError:
                continue
        return relevant

    def list_reports(self) -> list[dict[str, Any]]:
        """Return a list of previously generated PDF reports."""
        reports = []
        for pdf_file in sorted(REPORTS_DIR.glob("*.pdf"), key=lambda f: f.stat().st_mtime, reverse=True):
            stat = pdf_file.stat()
            reports.append({
                "filename": pdf_file.name,
                "file_size_bytes": stat.st_size,
                "generated_at": datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat(),
            })
        return reports

    # ------------------------------------------------------------------
    # PDF builder
    # ------------------------------------------------------------------

    def _build_pdf(
        self,
        output_path: Path,
        scan: dict[str, Any],
        baseline_info: dict[str, Any] | None,
        targets: list[str],
        events: list[dict[str, Any]],
        generated_at: str,
    ) -> None:
        """Compose the full PDF document and write it to output_path."""
        styles = _build_styles()
        page_w, page_h = A4
        margin = 18 * mm

        doc = SimpleDocTemplate(
            str(output_path),
            pagesize=A4,
            leftMargin=margin,
            rightMargin=margin,
            topMargin=margin,
            bottomMargin=margin,
            title="HASHWATCH Security Assessment Report",
            author="HASHWATCH File Integrity Monitoring System",
            subject="File Integrity Security Assessment",
        )

        story = []

        # ---- header -------------------------------------------------------
        story += self._build_header(styles, scan, generated_at)

        # ---- executive summary / verdict -----------------------------------
        story += self._build_verdict(styles, scan)

        # ---- scan summary stats -------------------------------------------
        story += self._build_stats_table(styles, scan, page_w, margin)

        # ---- baseline info ------------------------------------------------
        story += self._build_baseline_section(styles, baseline_info, targets, scan)

        # ---- monitored targets --------------------------------------------
        story += self._build_targets_section(styles, targets, page_w, margin, "targets" in scan)

        # ---- scan results table -------------------------------------------
        story += self._build_results_table(styles, scan, page_w, margin)

        # ---- security events (last 20) ------------------------------------
        story += self._build_events_section(styles, events, page_w, margin)

        # ---- recommendations / footer ------------------------------------
        story += self._build_conclusion(styles, scan)

        doc.build(story, onFirstPage=self._draw_page, onLaterPages=self._draw_page)

    # ------------------------------------------------------------------
    # Section builders
    # ------------------------------------------------------------------

    @staticmethod
    def _draw_page(canvas: Canvas, doc: SimpleDocTemplate) -> None:
        """Paint the Tactical Modern page surface and a consistent page footer."""
        page_w, page_h = doc.pagesize
        canvas.saveState()
        canvas.setFillColor(HW_BG)
        canvas.rect(0, 0, page_w, page_h, fill=1, stroke=0)
        canvas.setStrokeColor(HW_BORDER)
        canvas.setLineWidth(0.5)
        canvas.line(doc.leftMargin, 12 * mm, page_w - doc.rightMargin, 12 * mm)
        canvas.setFillColor(HW_TEXT_SECONDARY)
        canvas.setFont("Helvetica", 7)
        canvas.drawString(doc.leftMargin, 8 * mm, "HASHWATCH  ·  Every File. Every Change. Every Time.")
        canvas.drawRightString(page_w - doc.rightMargin, 8 * mm, f"Page {canvas.getPageNumber()}")
        canvas.restoreState()

    def _build_header(self, styles: dict, scan: dict, generated_at: str) -> list:
        return [
            Paragraph("HASHWATCH", styles["title"]),
            Paragraph("Every File. Every Change. Every Time.", styles["tagline"]),
            Spacer(1, 2 * mm),
            Paragraph(
                f"SECURITY REPORT  ·  Scan ID: {_safe(scan.get('scan_id', '—'))}<br/>"
                f"Scan timestamp: {_safe(_fmt_ts(scan.get('scanned_at')))}  ·  "
                f"Generated: {_safe(_fmt_ts(generated_at))}",
                styles["right"],
            ),
            _hr(HW_ACCENT),
            Spacer(1, 2 * mm),
        ]

    def _build_verdict(self, styles: dict, scan: dict) -> list:
        status = scan.get("overall_status", "UNKNOWN")
        verdict_map = {
            "SECURE": ("NO DIFFERENCES OBSERVED IN SCANNED FILES", styles["status_ok"]),
            "CLEAN": ("NO DIFFERENCES OBSERVED IN SCANNED FILES", styles["status_ok"]),
            "ALERT": ("BASELINE DIFFERENCES DETECTED — REVIEW RESULTS", styles["status_bad"]),
            "WARNING": ("SCAN INCOMPLETE — REVIEW FILE ERRORS", styles["status_warn"]),
            "UNVERIFIED": ("UNVERIFIED — NO BASELINE COMPARISON MADE", styles["status_warn"]),
        }
        label, vstyle = verdict_map.get(
            status.upper(),
            (f"SCAN STATUS: {_safe(status)}", styles["status_warn"]),
        )

        return [
            Paragraph("INTEGRITY VERDICT", styles["section_heading"]),
            Paragraph(label, vstyle),
            Spacer(1, 3 * mm),
        ]

    def _build_stats_table(self, styles: dict, scan: dict, page_w: float, margin: float) -> list:
        usable_w = page_w - 2 * margin
        col_w = usable_w / 6

        def _stat_cell(label: str, value: Any, color: Any = HW_TEXT) -> Paragraph:
            # Returns a 2-line cell as a single Paragraph
            return Paragraph(
                f'<font size="7" color="#{self._hex(HW_TEXT_SECONDARY)}">{label}</font>'
                f"<br/>"
                f'<font size="16" color="#{self._hex(color)}">{value}</font>',
                styles["body"],
            )

        # Simple approach: use a table with two rows (labels + values)
        labels = ["Files Scanned", "Unchanged", "Modified", "Deleted", "New", "Errors"]
        values = [
            str(scan.get("files_scanned", max(0, scan.get("total_files", 0) - scan.get("deleted", 0)))),
            str(scan.get("unchanged", 0)),
            str(scan.get("modified", 0)),
            str(scan.get("deleted", 0)),
            str(scan.get("new", 0)),
            str(scan.get("errors", 0)),
        ]
        value_colors = [HW_TEXT, HW_SUCCESS, HW_WARNING, HW_DANGER, HW_ACCENT, HW_SECONDARY]

        # Row 1: coloured large numbers
        num_cells = []
        for val, col in zip(values, value_colors):
            num_cells.append(
                Paragraph(
                    f'<font size="20">{val}</font>',
                    ParagraphStyle(
                        "stat_num",
                        parent=styles["body"],
                        textColor=col,
                        fontName="Helvetica-Bold",
                        alignment=TA_CENTER,
                    ),
                )
            )
        # Row 2: label
        label_cells = [
            Paragraph(lbl, ParagraphStyle("stat_lbl", parent=styles["label"], alignment=TA_CENTER))
            for lbl in labels
        ]

        tbl = Table(
            [num_cells, label_cells],
            colWidths=[col_w] * 6,
            rowHeights=[28, 14],
        )
        tbl.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), HW_ELEVATED),
                ("BOX", (0, 0), (-1, -1), 0.5, HW_BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.3, HW_BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
            ])
        )
        output = [
            Paragraph("SCAN SUMMARY", styles["section_heading"]),
            tbl,
        ]
        duration = scan.get("duration_seconds")
        if duration is not None:
            output.append(Paragraph(f"Scan duration: {_safe(f'{duration:.3f} seconds')}", styles["mono"]))
        output.append(Spacer(1, 3 * mm))
        return output

    def _build_baseline_section(
        self,
        styles: dict,
        baseline_info: dict | None,
        targets: list[str],
        scan: dict,
    ) -> list:
        story = [Paragraph("BASELINE INFORMATION", styles["section_heading"])]

        same_baseline = bool(
            baseline_info
            and baseline_info.get("created_at") == scan.get("baseline_created_at")
        )
        if not baseline_info and not scan.get("baseline_created_at"):
            story.append(Paragraph("No trusted baseline on record.", styles["body"]))
        else:
            rows = [
                ("Created At", _fmt_ts(scan.get("baseline_created_at") or (baseline_info or {}).get("created_at"))),
                ("Schema Version", str(scan.get("baseline_schema_version", 1))),
                ("Total Baselined Files", str(scan.get("baseline_file_count", len((baseline_info or {}).get("files", {}))))),
                ("Monitored Targets", str(len(targets))),
            ]
            for lbl, val in rows:
                story.append(
                    Paragraph(
                        f'<b><font color="#{self._hex(HW_TEXT_SECONDARY)}">{_safe(lbl)}:</font></b>  {_safe(val)}',
                        styles["body"],
                    )
                )
            if baseline_info and not same_baseline:
                story.append(Paragraph("Baseline file details are unavailable because the current baseline differs from the one used for this scan.", styles["mono"]))

        story.append(Spacer(1, 3 * mm))
        return story

    def _build_targets_section(
        self, styles: dict, targets: list[str], page_w: float, margin: float,
        scan_snapshot_available: bool,
    ) -> list:
        story = [Paragraph("MONITORED TARGETS", styles["section_heading"])]
        if not scan_snapshot_available:
            story.append(Paragraph("Scan-time target snapshot unavailable; listing current configuration.", styles["mono"]))
        if not targets:
            story.append(Paragraph("No targets configured.", styles["body"]))
        else:
            for t in targets:
                story.append(Paragraph(_safe(t), styles["mono"]))
        story.append(Spacer(1, 3 * mm))
        return story

    def _build_results_table(
        self, styles: dict, scan: dict, page_w: float, margin: float
    ) -> list:
        results: list[dict] = scan.get("results", [])
        story = [Paragraph("FILE INTEGRITY RESULTS", styles["section_heading"])]

        if not results:
            story.append(Paragraph("No file results recorded in this scan.", styles["body"]))
            story.append(Spacer(1, 3 * mm))
            return story

        usable_w = page_w - 2 * margin
        col_widths = [18 * mm, usable_w * 0.40, usable_w * 0.20, usable_w * 0.20, 15 * mm]
        headers = ["Status", "File path", "Baseline SHA-256", "Current SHA-256", "Size"]
        groups = [
            ("MODIFIED FILES", "MODIFIED"),
            ("DELETED FILES", "DELETED"),
            ("NEW FILES", "NEW"),
            ("FILES THAT COULD NOT BE SCANNED", "ERROR"),
            ("UNCHANGED FILES", "UNCHANGED"),
        ]

        for title, status_filter in groups:
            group = [r for r in results if str(r.get("status", "")).upper() == status_filter]
            if not group:
                continue
            story.append(Paragraph(f"{title} ({len(group)})", styles["section_heading"]))
            table_data = [[Paragraph(_safe(label), styles["table_header"]) for label in headers]]
            row_colors = []
            for idx, result in enumerate(group):
                row_index = idx + 1
                shade = HW_PANEL if idx % 2 == 0 else HW_ELEVATED
                row_colors.append(("BACKGROUND", (0, row_index), (-1, row_index), shade))
                status = str(result.get("status", "—")).upper()
                path = _safe(result.get("path", "—"))
                if result.get("error"):
                    path += f'<br/><font color="#{self._hex(HW_WARNING)}">Error: {_safe(result["error"])}</font>'
                table_data.append([
                    Paragraph(f'<font color="#{self._hex(_status_color(status))}">{_safe(status)}</font>', styles["table_cell"]),
                    Paragraph(path, styles["table_cell_mono"]),
                    Paragraph(_safe(_short_hash(result.get("baseline_sha256"))), styles["table_cell_mono"]),
                    Paragraph(_safe(_short_hash(result.get("current_sha256"))), styles["table_cell_mono"]),
                    Paragraph(_safe(_fmt_size(result.get("size"))), styles["table_cell"]),
                ])

            table = LongTable(table_data, colWidths=col_widths, repeatRows=1)
            table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), HW_BG),
                ("BOX", (0, 0), (-1, -1), 0.5, HW_BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.3, HW_BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
            ] + row_colors))
            story.extend([table, Spacer(1, 2 * mm)])

        other_results = [r for r in results if str(r.get("status", "")).upper() not in {s for _, s in groups}]
        if other_results:
            story.append(Paragraph(f"OTHER RESULTS ({len(other_results)})", styles["section_heading"]))
            for result in other_results:
                story.append(Paragraph(f'{_safe(result.get("status"))}: {_safe(result.get("path"))}', styles["mono"]))
        story.append(Spacer(1, 3 * mm))
        return story

    def _build_events_section(
        self, styles: dict, events: list[dict], page_w: float, margin: float
    ) -> list:
        story = [Paragraph("RELEVANT SECURITY EVENTS SINCE THIS SCAN", styles["section_heading"])]

        if not events:
            story.append(Paragraph("No matching security events were recorded after this scan timestamp.", styles["body"]))
            story.append(Spacer(1, 3 * mm))
            return story

        usable_w = page_w - 2 * margin
        col_widths = [20 * mm, 18 * mm, usable_w * 0.54, usable_w * 0.24]
        header = [
            Paragraph("Type", styles["table_header"]),
            Paragraph("Severity", styles["table_header"]),
            Paragraph("Event details", styles["table_header"]),
            Paragraph("Timestamp", styles["table_header"]),
        ]
        table_data = [header]

        row_colors = []
        for idx, ev in enumerate(events):
            row_idx = idx + 1
            ev_type = ev.get("event_type", "—")
            severity = ev.get("severity", "—")
            path = ev.get("file_path")
            details = _safe(ev.get("description", "No description recorded."))
            if path:
                details += f'<br/><font color="#{self._hex(HW_TEXT_SECONDARY)}">{_safe(path)}</font>'
            if ev.get("event_id"):
                details += f'<br/><font color="#{self._hex(HW_TEXT_SECONDARY)}">Event ID: {_safe(ev["event_id"])}</font>'
            ts = _fmt_ts(ev.get("timestamp"))

            row_colors.append(("BACKGROUND", (0, row_idx), (-1, row_idx), HW_PANEL if idx % 2 == 0 else HW_ELEVATED))
            table_data.append([
                Paragraph(f'<font color="#{self._hex(_status_color(str(ev_type)))}">{_safe(ev_type)}</font>', styles["table_cell"]),
                Paragraph(_safe(severity), styles["table_cell"]),
                Paragraph(details, styles["table_cell_mono"]),
                Paragraph(_safe(ts), styles["table_cell_mono"]),
            ])

        tbl = LongTable(table_data, colWidths=col_widths, repeatRows=1)
        tbl.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), HW_BG),
                ("BOX", (0, 0), (-1, -1), 0.5, HW_BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.3, HW_BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
            ] + row_colors))
        story.append(tbl)
        story.append(Spacer(1, 3 * mm))
        return story

    def _build_conclusion(self, styles: dict, scan: dict) -> list:
        """State only what the recorded scan establishes, with scope limitations."""
        status = str(scan.get("overall_status", "UNVERIFIED")).upper()
        changed = sum(int(scan.get(key, 0) or 0) for key in ("modified", "deleted", "new"))
        if status in {"SECURE", "CLEAN"}:
            conclusion = (
                "No differences were observed among the files scanned at the recorded time. "
                "This result applies only to the selected paths that HASHWATCH could read; "
                "it does not establish system-wide security."
            )
        elif status == "ALERT" or changed:
            conclusion = (
                f"The scan recorded {scan.get('modified', 0)} modified, {scan.get('deleted', 0)} deleted, "
                f"and {scan.get('new', 0)} new file(s). Review the corresponding result sections "
                "and determine whether each change was authorized."
            )
        elif status == "WARNING" or int(scan.get("errors", 0) or 0) > 0:
            conclusion = (
                f"The scan could not verify {scan.get('errors', 0)} file or target entry/entries. "
                "The result is incomplete until those access errors are reviewed."
            )
        else:
            conclusion = "No integrity conclusion is available because this scan was not compared against a trusted baseline."

        return [
            Paragraph("CONCLUSION", styles["section_heading"]),
            Paragraph(_safe(conclusion), styles["body"]),
            Spacer(1, 3 * mm),
            _hr(),
        ]

    # ------------------------------------------------------------------
    # Utilities
    # ------------------------------------------------------------------

    @staticmethod
    def _hex(color: Any) -> str:
        """Extract a 6-character hex string from a ReportLab Color.

        ReportLab's Color.__hash__ / hexval approach varies by version.
        We compute it safely from the r/g/b float components (0.0–1.0).
        """
        try:
            r = int(round(color.red * 255))
            g = int(round(color.green * 255))
            b = int(round(color.blue * 255))
            return f"{r:02X}{g:02X}{b:02X}"
        except Exception:
            return "F0F5FF"
