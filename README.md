# HASHWATCH – File Integrity Monitoring System

> *"Every File. Every Change. Every Time."*

**HASHWATCH** is a beginner-friendly ethical hacking and cybersecurity desktop application built in Python. It detects file modifications, unauthorized additions, and unexpected deletions within user-designated directories by comparing cryptographic **SHA-256** checksums against a trusted baseline.

---

## 🛡️ Project Objective

In cybersecurity and digital forensics, **File Integrity Monitoring (FIM)** is a foundational defense mechanism. Attackers, backdoors, and malware often tamper with critical system configurations, script files, or system binaries. 

HASHWATCH provides:
- **Cryptographic Hashing:** Calculates unique SHA-256 digests for target files.
- **Baseline Snapshotting:** Captures and stores reference states of selected directories.
- **Discrepancy Detection:** Flags:
  - 🟡 **Modified Files** (hash mismatch indicating content modification)
  - 🔴 **Deleted Files** (files present in baseline but missing on disk)
  - 🟢 **Added/New Files** (untracked files introduced after the baseline snapshot)
- **Safe & Non-Destructive Design:** HASHWATCH operates strictly as an auditing tool. It **never** alters, encrypts, or automatically deletes monitored files.
- **Scoped Monitoring:** Scans are strictly confined to user-selected folders—never system-wide scans by default.

---

## ⚠️ Important Security Notice: Baseline Trust

A File Integrity Monitor relies fundamentally on the **integrity of its baseline**. 
If an attacker obtains write privileges to the storage location where baseline JSON files are saved, they can tamper with the baseline hashes to conceal malicious modifications.

In production environments, baselines must be:
1. Generated on known-clean systems.
2. Stored on read-only media, cryptographically signed, or forwarded to write-once remote logging endpoints.

---

## 📁 Project Directory Structure

```text
HASHWATCH/
├── .gitignore              # Ignores virtual envs, caches, baselines, and reports
├── requirements.txt        # Python package dependencies
├── README.md               # Project documentation and setup guide
├── main.py                 # Application entry point (CustomTkinter GUI launcher)
├── hashwatch/              # Main application package
│   ├── __init__.py         # Package metadata
│   ├── core/               # Core business logic (hashing, baseline, scanner, etc.)
│   │   └── __init__.py
│   ├── ui/                 # CustomTkinter user interface components
│   │   └── __init__.py
│   └── data/               # Local data storage for baselines & scan history (untracked)
│       ├── __init__.py
│       └── .gitkeep
└── tests/                  # Automated test suite (pytest)
    ├── __init__.py
    └── test_imports.py     # Verification tests for package architecture
```

---

## 🛠️ Technology Stack

- **Language:** Python 3.11+
- **GUI:** [CustomTkinter](https://github.com/TomSchimansky/CustomTkinter) (Modern desktop UI)
- **Cryptography:** Python Standard Library `hashlib` (SHA-256)
- **Path Operations:** Python Standard Library `pathlib` and `os`
- **Data Serialization:** Python Standard Library `json`
- **Real-Time Monitoring:** `watchdog` (filesystem events)
- **Report Generation:** `ReportLab` (PDF summary reports)
- **Testing:** `pytest`

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have Python 3.11 or newer installed on your system.

### 2. Set Up a Virtual Environment (Recommended)

In PowerShell / Terminal:
```powershell
# Navigate to the project root
cd d:\VsCode\Hashwatch\HASHWATCH

# Create a virtual environment named 'venv'
python -m venv venv

# Activate the virtual environment (Windows PowerShell)
.\venv\Scripts\Activate.ps1
```

### 3. Install Dependencies
```powershell
pip install -r requirements.txt
```

### 4. Run the Application
```powershell
python main.py
```

### 5. Run the Test Suite
```powershell
pytest -v
```
