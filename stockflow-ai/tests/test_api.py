import unittest

from fastapi.testclient import TestClient

from app.main import MAX_BODY_BYTES, create_app
from test_forecast import product, request

TOKEN = "test-only-secret-0123456789-abcdef"
ROUTE = "/internal/v1/forecast"


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(create_app(TOKEN))
        self.body = request([product()], 7).model_dump(mode="json")
        self.headers = {"X-StockFlow-AI-Key": TOKEN}

    def tearDown(self):
        self.client.close()

    def test_health_does_not_expose_token(self):
        response = self.client.get("/healthz")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertNotIn(TOKEN, response.text)

    def test_no_token_or_bad_token_rejected(self):
        for headers in ({}, {"X-StockFlow-AI-Key": "wrong"}):
            response = self.client.post(ROUTE, json=self.body, headers=headers)
            self.assertEqual(response.status_code, 401)

    def test_authenticated_prediction(self):
        response = self.client.post(ROUTE, json=self.body, headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertEqual(data["warehouse_id"], 5)
        self.assertEqual(data["results"][0]["expected_demand"], 21)

    def test_validation_errors_do_not_echo_inputs(self):
        self.body["private_test_value"] = "do-not-echo-me"
        response = self.client.post(ROUTE, json=self.body, headers=self.headers)
        self.assertEqual(response.status_code, 422)
        self.assertNotIn("do-not-echo-me", response.text)

    def test_oversized_body_rejected(self):
        response = self.client.post(ROUTE, content=b"x" * (MAX_BODY_BYTES + 1), headers=self.headers)
        self.assertEqual(response.status_code, 413)

    def test_short_token_fails_closed(self):
        with self.assertRaises(RuntimeError):
            create_app("short")

    def test_no_public_openapi_or_docs(self):
        for path in ("/docs", "/openapi.json", "/redoc"):
            self.assertEqual(self.client.get(path).status_code, 404)


if __name__ == "__main__":
    unittest.main()
