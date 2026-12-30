from fastapi.testclient import TestClient
from app.main import app
from app.catalog import CABLES, DEMO_PARTS, PARTS

client = TestClient(app)

def reference_build(budget=2000000):
    r = client.get("/api/recommend", params={"budget":budget})
    assert r.status_code == 200, r.text
    b = r.json()
    assert len(b["parts"]) == 8
    assert all(x.startswith("ref-") for x in b["parts"].values())
    return b

def test_real_reference_and_legacy_ids():
    parts = client.get("/api/catalog").json()["parts"]
    for kind, rows in parts.items():
        ref = [p for p in rows if p.get("catalog_type") == "reference"]
        assert ref and all(p["source_url"].startswith("https://") and p["verified_fields"] and p["price_basis"]=="planning_assumption" for p in ref)
        for item in DEMO_PARTS[kind]:
            assert item in rows
    assert sum(p.get("catalog_type")=="reference" for items in PARTS.values() for p in items) == 11
    assert client.get("/api/recommend?budget=2000000&catalog_type=demo").json()["parts"]["cpu"] in ("c1","c2")

def test_reference_recommendations_respect_budget_and_gpu_minimum():
    b = reference_build()
    r = client.post("/api/check",json={**b,"budget":2000000}).json()
    assert r["hardware_compatible"] and r["price"] <= 2000000
    assert r["selected_parts"]["cpu"]["name"] == "AMD Ryzen 7 7700"
    assert r["selected_parts"]["gpu"]["name"] == "SAPPHIRE PULSE Radeon RX 7800 XT 16GB"
    assert r["required_watts"] == 700 and "계획용 가정값" in r["data_notice"]
    assert client.get("/api/recommend?budget=1").status_code == 404
    low = reference_build(1300000)
    assert low["parts"]["gpu"] == "ref-gpu-pulse-rx7600"

def test_reference_explicit_connections_and_save(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_PATH", str(tmp_path/"reference.db"))
    b=reference_build()
    def link(a,ap,z,zp,c):
        return dict(source=a,source_port=ap,target=z,target_port=zp,cable=c)
    b.update(peripherals={"screen":"monitor"},programs=["game"],budget=2000000,connections=[
        link("outlet","ac","psu","ac","ac"),link("psu","atx","board","atx","atx24"),
        link("psu","eps","board","eps","eps8"),link("psu","eps2","board","eps2","eps8"),
        link("psu","pcie1","gpu","pcie1","pcie8"),link("psu","pcie2","gpu","pcie2","pcie8"),
        link("gpu","hdmi","screen","hdmi","hdmi")])
    r=client.post("/api/check",json=b).json()
    assert r["boot"] and r["programs"][0]["runnable"],r
    missing={**b,"connections":[x for x in b["connections"] if x["target_port"]!="eps2"]}
    assert "cpu_power" in client.post("/api/check",json=missing).json()["missing_cables"]
    token=client.post("/api/builds",json=b).json()["id"]
    assert client.get("/api/builds/"+token).json()==b
    assert "AMD Ryzen 7 7700" in client.get("/api/builds/"+token+"/image").text

def test_mixed_models_are_not_validated():
    b=reference_build()
    b["parts"]["ram"]="r1"
    r=client.post("/api/check",json={**b,"cables":CABLES}).json()
    assert not r["boot"] and not r["hardware_compatible"]
    assert "mixed_catalog" in [i["code"] for i in r["hardware_issues"]]

def test_estimates_are_not_manufacturer_claims():
    b=reference_build()
    b["ai_claims"]=[dict(part="gpu",field="vram",expected=16),dict(part="cpu",field="score",expected=150),dict(part="cpu",field="price",expected=320000)]
    result=client.post("/api/compare-ai",json=b).json()["comparisons"]
    assert [x["evidence"] for x in result]==["manufacturer_catalog","demo_or_unverified","demo_or_unverified"]
    assert all(not x["official_verified"] for x in result)
