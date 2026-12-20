import ast
import json
import os
import re
from pathlib import Path

from app.ai_engine.feature_extractor import extract_features

IGNORED_DIRECTORIES = {
    ".git",
    ".venv",
    "venv",
    "env",
    "node_modules",
    "__pycache__",
    "dist",
    "build",
    ".next",
    "coverage",
    ".idea",
    ".vscode",
    "vendor",
    "target",
}

SUPPORTED_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx",
    ".java", ".cpp", ".c", ".h", ".cs",
    ".go", ".php", ".rb", ".rs", ".kt",
    ".swift", ".sql",
}

EXTENSION_TO_LANGUAGE = {
    ".py": "Python",
    ".js": "JavaScript",
    ".jsx": "JavaScript (React)",
    ".ts": "TypeScript",
    ".tsx": "TypeScript (React)",
    ".java": "Java",
    ".cpp": "C++",
    ".c": "C",
    ".h": "C/C++ Header",
    ".cs": "C#",
    ".go": "Go",
    ".php": "PHP",
    ".rb": "Ruby",
    ".rs": "Rust",
    ".kt": "Kotlin",
    ".swift": "Swift",
    ".sql": "SQL",
}

MAX_FILE_SIZE = 1_000_000  # 1 MB per file

_API_LINE_RE = re.compile(
    r"(@(?:app|router)\.(get|post|put|patch|delete)\s*\([^)]{0,180}|"
    r"\b(?:app|router)\.(get|post|put|patch|delete)\s*\([^)]{0,180}|"
    r"\b(?:fetch|axios\.(?:get|post|put|patch|delete))\s*\([^)]{0,180})",
    re.IGNORECASE,
)

_DB_PATTERNS: dict[str, re.Pattern] = {
    "MySQL": re.compile(r"\b(mysql\.connector|pymysql|mysql2|mysqld|mysql)\b", re.IGNORECASE),
    "PostgreSQL": re.compile(r"\b(psycopg2?|asyncpg|postgresql|postgres|pg_connect|node-postgres)\b", re.IGNORECASE),
    "MongoDB": re.compile(r"\b(pymongo|mongoose|mongodb|mongoclient)\b", re.IGNORECASE),
    "SQLite": re.compile(r"\b(sqlite3|better-sqlite3|sqlite)\b", re.IGNORECASE),
    "Redis": re.compile(r"\b(redis|ioredis)\b", re.IGNORECASE),
    "SQLAlchemy": re.compile(r"\b(sqlalchemy)\b", re.IGNORECASE),
    "Prisma": re.compile(r"\b(prisma)\b", re.IGNORECASE),
}

_SECURITY_INDICATORS: list[tuple[str, re.Pattern, str]] = [
    ("Hardcoded secret pattern", re.compile(r"""(?:secret_key|api_key|password)\s*=\s*['"][^'"]{6,}['"]""", re.IGNORECASE), "warning"),
    ("eval() or exec() usage", re.compile(r"\b(eval|exec)\s*\("), "warning"),
    ("JWT authentication detected", re.compile(r"\b(jwt|jsonwebtoken|python-jose)\b", re.IGNORECASE), "positive"),
    ("Password hashing detected", re.compile(r"\b(bcrypt|argon2|passlib|pbkdf2)\b", re.IGNORECASE), "positive"),
    ("CORS middleware configured", re.compile(r"\b(CORSMiddleware|cors\s*\()\b"), "info"),
    ("Environment variable usage", re.compile(r"\b(os\.getenv|process\.env|load_dotenv)\b"), "positive"),
    ("Wildcard CORS origin", re.compile(r"""allow_origins\s*=\s*\[\s*['"]\*['"]\s*\]"""), "warning"),
    ("SQL string interpolation pattern", re.compile(r"""execute\s*\(\s*f['"].*\{""", re.IGNORECASE), "warning"),
]


def _walk_project(root: Path):
    """Walk directory tree safely while pruning ignored directories."""
    for current_path, directories, filenames in os.walk(root, followlinks=False):
        directories[:] = [
            d for d in sorted(directories) if d not in IGNORED_DIRECTORIES
        ]
        current = Path(current_path)
        for filename in sorted(filenames):
            file_path = current / filename
            if file_path.is_symlink():
                continue
            try:
                resolved = file_path.resolve()
                resolved.relative_to(root)
            except (OSError, ValueError):
                continue
            yield resolved


def detect_technologies(root: Path, all_files: list[Path] | None = None) -> list[str]:
    """Identify technologies using manifests while respecting IGNORED_DIRECTORIES."""
    detected: set[str] = set()
    files = all_files if all_files is not None else list(_walk_project(root))
    names = {p.name.lower() for p in files}

    filename_signals = {
        "package.json": "Node.js / JavaScript",
        "requirements.txt": "Python",
        "pyproject.toml": "Python",
        "pom.xml": "Java / Maven",
        "build.gradle": "Java / Gradle",
        "manage.py": "Django",
        "angular.json": "Angular",
        "vite.config.js": "Vite",
        "vite.config.ts": "Vite",
        "next.config.js": "Next.js",
        "next.config.ts": "Next.js",
        "pubspec.yaml": "Flutter / Dart",
        "cargo.toml": "Rust",
        "go.mod": "Go",
        "composer.json": "PHP / Composer",
        "gemfile": "Ruby",
        "dockerfile": "Docker",
        "docker-compose.yml": "Docker Compose",
    }
    for fname, tech in filename_signals.items():
        if fname in names:
            detected.add(tech)

    py_packages = {
        "fastapi": "FastAPI",
        "django": "Django",
        "flask": "Flask",
        "streamlit": "Streamlit",
        "tensorflow": "TensorFlow",
        "torch": "PyTorch",
        "pandas": "Pandas",
        "numpy": "NumPy",
        "sqlalchemy": "SQLAlchemy",
        "mysql-connector-python": "MySQL",
        "pymysql": "MySQL",
        "psycopg2": "PostgreSQL",
        "pymongo": "MongoDB",
        "redis": "Redis",
        "scikit-learn": "Scikit-Learn",
        "sentence-transformers": "Sentence Transformers",
    }

    js_packages = {
        "react": "React",
        "vue": "Vue.js",
        "@angular/core": "Angular",
        "express": "Express.js",
        "next": "Next.js",
        "mongoose": "MongoDB / Mongoose",
        "mysql2": "MySQL",
        "pg": "PostgreSQL",
        "firebase": "Firebase",
        "recharts": "Recharts",
        "framer-motion": "Framer Motion",
        "tailwindcss": "Tailwind CSS",
        "axios": "Axios",
        "typescript": "TypeScript",
    }

    for path in files:
        lower = path.name.lower()
        if lower == "requirements.txt":
            try:
                content = path.read_text(encoding="utf-8", errors="ignore").lower()
                for pkg, tech in py_packages.items():
                    if re.search(rf"(?<![a-z0-9_-]){re.escape(pkg)}(?![a-z0-9_-])", content):
                        detected.add(tech)
            except OSError:
                continue
        elif lower == "package.json":
            try:
                pkg_data = json.loads(path.read_text(encoding="utf-8", errors="ignore"))
                deps = {}
                deps.update(pkg_data.get("dependencies", {}) or {})
                deps.update(pkg_data.get("devDependencies", {}) or {})
                for pkg, tech in js_packages.items():
                    if pkg in deps:
                        detected.add(tech)
            except (OSError, json.JSONDecodeError):
                continue

    return sorted(detected)


def collect_project_files(root: Path, all_files: list[Path] | None = None) -> list[Path]:
    files = all_files if all_files is not None else list(_walk_project(root))
    collected: list[Path] = []
    for file_path in files:
        if file_path.suffix.lower() in SUPPORTED_EXTENSIONS:
            try:
                if file_path.stat().st_size <= MAX_FILE_SIZE:
                    collected.append(file_path)
            except OSError:
                continue
    return collected


def extract_python_modules(source: str) -> list[str]:
    """Extract Python imports via AST without executing code."""
    imports: set[str] = set()
    try:
        tree = ast.parse(source)
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    imports.add(alias.name.split(".")[0])
            elif isinstance(node, ast.ImportFrom) and node.module:
                imports.add(node.module.split(".")[0])
    except (SyntaxError, ValueError):
        pass
    return sorted(imports)


def extract_api_references(source: str) -> list[str]:
    results: set[str] = set()
    for line in source.splitlines():
        cleaned = line.strip()
        if cleaned.startswith(("#", "//", "/*", "*")):
            continue
        if _API_LINE_RE.search(cleaned):
            results.add(cleaned[:220])
    return sorted(results)


def extract_database_references(source: str) -> list[str]:
    return sorted(db for db, pattern in _DB_PATTERNS.items() if pattern.search(source))


def extract_security_indicators(source: str, relative_path: str) -> list[dict]:
    findings: list[dict] = []
    for label, pattern, severity in _SECURITY_INDICATORS:
        if pattern.search(source):
            findings.append({
                "indicator": label,
                "severity": severity,
                "file": relative_path,
            })
    return findings


def analyze_project(project_path: str) -> dict:
    """
    Perform static source code inspection on a directory.
    Never executes uploaded application code.
    """
    root = Path(project_path).resolve()
    if not root.exists() or not root.is_dir():
        raise ValueError("Invalid project directory")

    all_files = list(_walk_project(root))
    source_files = collect_project_files(root, all_files)
    technologies = detect_technologies(root, all_files)

    languages: dict[str, int] = {}
    folder_counts: dict[str, int] = {}
    modules: set[str] = set()
    api_references: set[str] = set()
    database_references: set[str] = set()
    security_map: dict[tuple[str, str], dict] = {}
    file_list: list[str] = []
    total_lines = 0

    for file_path in source_files:
        relative_path = file_path.relative_to(root).as_posix()
        file_list.append(relative_path)

        parts = relative_path.split("/")
        top_folder = parts[0] if len(parts) > 1 else "(root)"
        folder_counts[top_folder] = folder_counts.get(top_folder, 0) + 1

        suffix = file_path.suffix.lower()
        lang = EXTENSION_TO_LANGUAGE.get(suffix, suffix)
        languages[lang] = languages.get(lang, 0) + 1

        try:
            source = file_path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue

        total_lines += source.count("\n") + (1 if source else 0)

        if suffix == ".py":
            modules.update(extract_python_modules(source))

        api_references.update(extract_api_references(source))
        database_references.update(extract_database_references(source))

        for finding in extract_security_indicators(source, relative_path):
            key = (finding["indicator"], finding["severity"])
            if key not in security_map:
                security_map[key] = finding

    detected_features = extract_features(
        text_corpus=" ".join(list(api_references)[:120] + list(modules)),
        file_paths=file_list,
        technologies=technologies + list(database_references),
    )

    sorted_languages = [
        {"language": lang, "files": count}
        for lang, count in sorted(languages.items(), key=lambda x: x[1], reverse=True)
    ]

    return {
        "project_name": root.name,
        "total_source_files": len(source_files),
        "total_lines_of_code": total_lines,
        "languages": sorted_languages,
        "technologies": technologies,
        "modules": [f"{k} ({v} files)" for k, v in sorted(folder_counts.items())],
        "folder_summary": dict(sorted(folder_counts.items())),
        "project_files": sorted(file_list)[:300],
        "python_imports": sorted(modules)[:200],
        "api_references": sorted(api_references)[:120],
        "database_references": sorted(database_references),
        "features": detected_features,
        "security_indicators": list(security_map.values()),
        "analysis_type": "Static source code analysis",
        "code_execution": False,
    }
