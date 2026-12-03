import http.client
import unittest
from unittest.mock import MagicMock, patch

from smoke_gateway import SmokeFailure, get_json, wait_for_gateway


class TransportReadinessTests(unittest.TestCase):
    def test_readiness_retries_reset_before_serving_catalog(self):
        response = MagicMock()
        response.__enter__.return_value.read.return_value = b"[]"
        with (
            patch("urllib.request.urlopen", side_effect=[ConnectionResetError("reset"), response]) as request,
            patch("smoke_gateway.time.sleep"),
        ):
            wait_for_gateway("http://127.0.0.1:8081", timeout=10)

        self.assertEqual(request.call_count, 2)

    def test_readiness_reports_failure_when_the_deadline_expires(self):
        with (
            patch("urllib.request.urlopen", side_effect=ConnectionResetError("reset")),
            patch("smoke_gateway.time.monotonic", side_effect=[0, 0, 11]),
            patch("smoke_gateway.time.sleep"),
        ):
            with self.assertRaisesRegex(SmokeFailure, "gateway did not become ready.*reset"):
                wait_for_gateway("http://127.0.0.1:8081", timeout=10)

    def test_read_timeout_and_invalid_http_response_remain_failures(self):
        for failure in (TimeoutError("read timed out"), http.client.BadStatusLine("invalid status")):
            with self.subTest(failure=type(failure).__name__):
                with patch("urllib.request.urlopen", side_effect=failure):
                    with self.assertRaisesRegex(SmokeFailure, "/api/v1/challenges"):
                        get_json("http://127.0.0.1:8081", "/api/v1/challenges", timeout=1)
