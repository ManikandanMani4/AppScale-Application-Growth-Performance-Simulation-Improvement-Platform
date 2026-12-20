r"""
AppScale smoke & unit verification script (stdlib unittest, no extra installs).
Run with:
    backend\.venv\Scripts\python.exe -B -m unittest backend/tests/test_smoke.py -v
"""
import pathlib
import sys
import tempfile
import unittest
import zipfile

from fastapi import HTTPException

BACKEND_DIR = pathlib.Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.ai_engine.code_analyzer import analyze_project, extract_database_references
from app.ai_engine.comparison_engine import compare_application_features
from app.ai_engine.recommendation_engine import generate_improvement_recommendations
from app.auth.security import create_access_token, hash_password, validate_password_bytes, verify_password
from app.discovery.source_manager import discover_applications
from app.main import app
from app.monitoring.alert_manager import evaluate_metric_alerts
from app.services.report_service import build_markdown_report
from app.simulations.autoscaling import simulate_autoscaling
from app.simulations.capacity import simulate_capacity
from app.simulations.failure import simulate_failure
from app.simulations.growth import simulate_user_growth
from app.simulations.infrastructure_cost import simulate_infrastructure_cost
from app.simulations.performance import simulate_performance
from app.simulations.traffic import simulate_traffic
from app.utils.safe_extraction import safe_extract_zip


class AppScaleSmokeTests(unittest.TestCase):
    def test_openapi_registers_all_modules(self):
        paths = set(app.openapi()["paths"].keys())
        expected = {
            "/",
            "/health",
            "/api/auth/register",
            "/api/auth/login",
            "/api/auth/me",
            "/api/applications/",
            "/api/applications/{application_id}",
            "/api/analysis/upload",
            "/api/analysis/github",
            "/api/analysis/website",
            "/api/analysis/metadata",
            "/api/analysis/history",
            "/api/discovery/search",
            "/api/discovery/saved",
            "/api/comparison/compare",
            "/api/comparison/history",
            "/api/recommendations/",
            "/api/recommendations/generate",
            "/api/recommendations/{recommendation_id}/status",
            "/api/simulation/growth",
            "/api/simulation/traffic",
            "/api/simulation/capacity",
            "/api/simulation/performance",
            "/api/simulation/cost",
            "/api/simulation/autoscaling",
            "/api/simulation/failure",
            "/api/simulation/scenarios",
            "/api/simulation/history",
            "/api/monitoring/metrics",
            "/api/monitoring/metrics/{application_id}",
            "/api/reports/",
            "/api/reports/generate",
            "/api/reports/{report_id}/download",
        }
        missing = expected - paths
        self.assertEqual(missing, set(), f"Missing routes: {missing}")

    def test_auth_security_helpers(self):
        hashed = hash_password("SecurePass!123")
        self.assertTrue(verify_password("SecurePass!123", hashed))
        self.assertFalse(verify_password("WrongPass!123", hashed))
        token = create_access_token(42, "user@example.com", "Test User")
        self.assertIsInstance(token, str)
        self.assertGreater(len(token), 40)
        with self.assertRaises(ValueError):
            validate_password_bytes("é" * 40)

    def test_zip_security_blocks_traversal_and_absolute_paths(self):
        with tempfile.TemporaryDirectory() as td:
            out = pathlib.Path(td) / "out"
            for bad_name in ("../evil.txt", "/etc/passwd", "C:\\windows\\system32\\bad.dll", "a\\..\\..\\b"):
                zpath = pathlib.Path(td) / "bad.zip"
                with zipfile.ZipFile(zpath, "w") as zf:
                    zf.writestr(bad_name, "blocked")
                with self.assertRaises(HTTPException):
                    safe_extract_zip(zpath, out)

    def test_zip_extraction_allows_valid_archive(self):
        with tempfile.TemporaryDirectory() as td:
            zpath = pathlib.Path(td) / "good.zip"
            with zipfile.ZipFile(zpath, "w") as zf:
                zf.writestr("proj/app.py", "from fastapi import FastAPI\napp = FastAPI()\n@app.get('/ping')\ndef ping(): return {'ok': True}\n")
                zf.writestr("proj/requirements.txt", "fastapi==0.165.2\n")
            out = pathlib.Path(td) / "extracted"
            extracted_bytes = safe_extract_zip(zpath, out)
            self.assertGreater(extracted_bytes, 0)
            result = analyze_project(str(out / "proj"))
            self.assertIn("FastAPI", result["technologies"])
            self.assertEqual(result["code_execution"], False)
            self.assertEqual(result["total_source_files"], 1)

    def test_database_regex_avoids_pg_false_positive(self):
        dbs = extract_database_references("image = 'photo.jpg' # upgrade page")
        self.assertNotIn("PostgreSQL", dbs)

    def test_discovery_comparison_and_recommendations(self):
        disc = discover_applications(
            {"app_name": "MetricWatch", "description": "Analytics monitoring dashboard", "technologies": ["Python", "React"]},
            include_github=False,
            top_k=5,
        )
        self.assertEqual(len(disc["results"]), 5)
        self.assertGreater(disc["results"][0]["similarity"], 0)

        comp = compare_application_features("MyApp", ["Auth", "API"], "Other", ["API", "Alerts"])
        self.assertEqual(comp["summary"]["common_count"], 1)
        self.assertEqual(comp["summary"]["own_only_count"], 1)
        self.assertEqual(comp["summary"]["competitor_only_count"], 1)

        recs = generate_improvement_recommendations("MyApp", ["React"], ["Alerts"])
        self.assertGreaterEqual(len(recs), 3)

    def test_all_simulations_and_cost_plan_scaling(self):
        g = simulate_user_growth(1000, 100, 10, 12)
        self.assertEqual(len(g["series"]), 13)

        t = simulate_traffic(1000, 20, 5, 30, 2.0)
        self.assertGreater(t["summary"]["estimated_peak_rps"], 0)

        cap = simulate_capacity(5000, 10, 3.0, 0.02, 5.0, "medium")
        self.assertGreaterEqual(cap["required_servers"], 1)

        perf = simulate_performance(250, 80, 900, 1200, 12, 55, 62)
        self.assertTrue(0 <= perf["score"] <= 100)

        cost = simulate_infrastructure_cost(2, 60, 45, 100, 0.1, 200, 0.08, 25, 300, "standard")
        # Fixed cost items = 10 + 16 + 25 = 51; compute+db = 165
        # Basic: 165*0.8 + 51 = 183; Premium: 165*1.5 + 51 = 298.5
        plan_map = {p["plan"]: p["monthly_cost"] for p in cost["plan_comparison"]}
        self.assertAlmostEqual(plan_map["basic"], 183.0, places=2)
        self.assertAlmostEqual(plan_map["standard"], 216.0, places=2)
        self.assertAlmostEqual(plan_map["premium"], 298.5, places=2)

        auto = simulate_autoscaling(2, 8, 180, 100, 65, 75, 30)
        self.assertEqual(len(auto["timeline"]), 24)

        fail = simulate_failure("single_node_crash", 3, True, True, True, 250, 150)
        self.assertTrue(0 <= fail["resilience_score"] <= 100)

    def test_alerts_and_markdown_report(self):
        alerts = evaluate_metric_alerts({"cpu_percent": 90, "memory_percent": 88, "response_time_ms": 1200, "error_rate_percent": 6})
        self.assertEqual(len(alerts), 4)
        md = build_markdown_report("Test Report", {"application": {"app_name": "Demo"}, "analyses": [], "simulations": [], "recommendations": [], "comparisons": []})
        self.assertIn("# Test Report", md)
        self.assertIn("Demo", md)


if __name__ == "__main__":
    unittest.main()
