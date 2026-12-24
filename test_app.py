from fastapi.testclient import TestClient
import vault, agents
from app import app


def test_flow(tmp_path, monkeypatch):
    monkeypatch.setattr(vault, "root", tmp_path)
    monkeypatch.setattr(agents, "key", None)
    monkeypatch.setenv("DEMO", "0")
    monkeypatch.delenv("AFTERBUY_PASSWORD", raising=False)
    with TestClient(app) as c:
        base = "/api/v1/"
        assert c.post(base + "products", json={}).status_code == 403
        c.headers.update({"X-AfterBuy": "1"})

        def post(path, **data):
            return c.post(base + path, json=data)

        r = post(
            "products",
            name="Test",
            price=900,
            store="Local",
            bought=vault.day(-12),
            returns=vault.day(2),
        )
        assert r.json()["id"] == 1
        vault.monitor()
        assert len(c.get(base + "state").json()["events"]) == 2
        assert "Test" in post("ask", issue="deadlines").json()["answer"]
        assert post("products/1/claims", issue="refund").is_success
        assert post("products/1/claims", issue="refund").status_code == 409
        assert post("claims/1", action="sent").status_code == 409
        assert post("claims/1", action="approve", body="Please help").is_success
        assert post("claims/1", action="sent").is_success
        assert vault.cases()[0]["due"] == vault.day(3)
        assert post("claims/1", action="close").is_success
        assert vault.cases()[0]["due"] is None
        assert post("products/1/claims", issue="broken").is_success
