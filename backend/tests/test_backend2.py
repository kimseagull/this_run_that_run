"""백엔드 2의 경계값, 예외 및 기존 API 호환성 회귀 테스트."""
import json
import sqlite3
from xml.etree import ElementTree
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.catalog import CABLES

client=TestClient(app)

def base(**updates):
    b={"parts":{"cpu":"c1","board":"b1","ram":"r1","gpu":"g1","ssd":"s1",
                "psu":"p1","case":"k2","cooler":"f1"},
       "cables":list(CABLES),"programs":["game"]}
    b.update(updates)
    return b

def check(b):
    r=client.post("/api/check",json=b)
    assert r.status_code==200,r.text
    return r.json()

def link(s,sp,t,tp,c):
    return dict(source=s,source_port=sp,target=t,target_port=tp,cable=c)

def explicit():
    return base(peripherals={"screen":"monitor","keys":"keyboard"},connections=[
        link("outlet","ac","psu","ac","ac"),link("psu","atx","board","atx","atx24"),
        link("psu","eps","board","eps","eps8"),link("psu","pcie1","gpu","pcie1","pcie8"),
        link("gpu","hdmi","screen","hdmi","hdmi"),link("board","usb1","keys","usb","usb-a")
    ])

def test_full_check():
    r=check(base())
    assert r["status"]=="pass" and r["hardware_compatible"] and r["boot"]
    assert r["watts"]==275 and r["required_watts"]==344
    assert r["storage"]["projected_remaining_gb"]==372
    assert r["programs"][0]["minimum_met"] and not r["programs"][0]["recommended_met"]

@pytest.mark.parametrize("changes,code",[
    ({"board":"b2"},"cpu_socket"),({"ram":"r2"},"ram_type_slots"),
    ({"gpu":"g2","case":"k1"},"gpu_length"),({"case":"k1"},"board_form"),
    ({"cpu":"c2","board":"b2","ram":"r2","gpu":"g2"},"power_capacity"),
    ({"gpu":"g2"},"gpu_power_connectors"),
    ({"gpu":"nonexistent"},"invalid_part"),
])
def test_hardware_failures(changes,code):
    b=base();b["parts"].update(changes)
    result=check(b)
    assert not result["boot"] and code in {i["code"] for i in result["hardware_issues"]}

def test_missing_parts():
    r=check(base(parts={}))
    assert not r["boot"] and len(r["hardware_issues"])==8
    assert r["power"]["status"]=="unknown"

def test_storage_install_order_and_duplicate():
    r=check(base(existing_used_gb=200,programs=["game","edit"]))
    assert r["used"]==540 and r["remaining"]==-28
    assert r["programs"][0]["installed"] and not r["programs"][1]["installed"]
    assert r["storage"]["free_after_install_gb"]==172
    assert r["programs"][0]["runnable"] and not r["programs"][1]["runnable"]
    r=check(base(programs=["game","game"]))
    assert r["used"]==140 and len(r["programs"])==1

def test_storage_exact_boundary():
    r=check(base(existing_used_gb=372))
    assert r["remaining"]==0 and r["programs"][0]["installed"]
    r=check(base(existing_used_gb=373))
    assert r["remaining"]==-1 and not r["programs"][0]["installed"]
    assert not check(base(existing_used_gb=500))["boot"]

def test_minimum_vs_recommended():
    r=check(base(programs=["edit"]))
    p=r["programs"][0]
    assert not p["runnable"] and p["minimum_checks"]["cpu"]=={"actual":100,"required":150,"passed":False}
    assert set(p["shortages"])=={"vram","cpu","gpu"}

def test_explicit_port_check():
    r=check(explicit())
    assert r["boot"] and r["cable_validation"]["mode"]=="ports"
    assert all(x["valid"] for x in r["cable_validation"]["links"])
    assert "g1" in client.get("/api/ports").json()["parts"]

@pytest.mark.parametrize("change,code",[
    ({"cable":"dp"},"incompatible_port"),
    ({"target_port":"no_port"},"unknown_port"),
    ({"cable":"not-real"},"unknown_cable"),
    ({"source":"screen","source_port":"hdmi","target":"gpu","target_port":"hdmi"},"wrong_direction"),
])
def test_wrong_port_links(change,code):
    b=explicit();b["connections"][4].update(change)
    r=check(b)
    assert not r["boot"] and "display" in r["missing_cables"]
    assert code in {x["code"] for x in r["cable_validation"]["issues"]}

def test_port_reuse():
    b=explicit();b["peripherals"]["mouse"]="mouse"
    b["connections"].append(link("board","usb1","mouse","usb","usb-a"))
    r=check(b)
    assert r["boot"] and r["status"]=="fail"
    assert "port_already_used" in {x["code"] for x in r["cable_validation"]["issues"]}

def test_g2_two_power_connections():
    b=explicit();b["parts"].update(gpu="g2",psu="p2")
    assert "gpu_power" in check(b)["missing_cables"]
    b["connections"].append(link("psu","pcie2","gpu","pcie2","pcie8"))
    assert check(b)["boot"]

def test_hub_requires_upstream():
    b=explicit();b["peripherals"].update(hub="hub",mouse="mouse")
    b["connections"].append(link("hub","usb1","mouse","usb","usb-a"))
    assert "hub_not_connected" in {x["code"] for x in check(b)["cable_validation"]["issues"]}
    b["connections"].append(link("board","usbc","hub","upstream","usb-c-data"))
    assert check(b)["status"]=="pass"

def test_usb_c_data_and_charge_are_distinct():
    b=explicit();b["peripherals"].update(phone="phone",charger="charger")
    b["connections"].append(link("board","usbc","phone","usb","usb-c-data"))
    assert check(b)["cable_validation"]["issues"][-1]["code"]=="incompatible_port"
    b["connections"][-1]=link("charger","usb","phone","usb","usb-c-charge")
    assert check(b)["status"]=="pass"

def test_budget_boundary_and_alternative():
    price=check(base())["price"]
    assert check(base(budget=price))["budget"]["within_budget"]
    assert not check(base(budget=price-1))["budget"]["within_budget"]
    bad=base(programs=["game"],budget=2000000)
    bad["parts"].update(gpu="g2",case="k1",psu="p1")
    r=client.post("/api/alternatives?limit=3",json=bad)
    assert r.status_code==200 and r.json()["alternatives"]
    for row in r.json()["alternatives"]:
        candidate={**bad,"parts":row["parts"]}
        result=check(candidate)
        assert result["hardware_compatible"] and result["programs"][0]["runnable"]
        assert result["budget"]["within_budget"]
    assert client.get("/api/recommend?budget=0").status_code==404
    assert client.post("/api/alternatives",json=base()).json()["needs_replacement"] is False
    assert not client.post("/api/alternatives",json=base(budget=0)).json()["alternatives"]
    assert not client.post("/api/alternatives",json=base(programs=["edit"])).json()["alternatives"]

def test_ai_claims_match_mismatch_unknown():
    claims=[dict(part="gpu",field="vram",expected=8),
            dict(part="gpu",field="vram",operator="gte",expected=16),
            dict(part="gpu",field="nonexistent",expected=12),
            dict(part="gpu",part_id="g2",field="vram",expected=8)]
    b=base(ai_claims=claims)
    data=client.post("/api/compare-ai",json=b).json()["comparisons"]
    assert [x["matches"] for x in data]==[True,False,None,None]
    assert all(x["evidence"]=="demo_or_unverified" and not x["official_verified"] for x in data)
    assert check(b)["ai_verification_status"]=="mismatch"

@pytest.mark.parametrize("patch",[
    {"cables":["invented"]},{"programs":["invented"]},{"parts":{"invented":"1"}},
    {"existing_used_gb":-1},{"budget":-1},{"connections":[{"source":"gpu"}]},
    {"ai_claims":[{"part":"gpu","field":"vram","operator":"contains","expected":8}]},
])
def test_invalid_inputs(patch):
    assert client.post("/api/check",json=base(**patch)).status_code==422

def test_save_snapshot_and_svg(tmp_path,monkeypatch):
    monkeypatch.setenv("DATABASE_PATH",str(tmp_path/"builds.db"))
    b=base(budget=2000000,existing_used_gb=5)
    token=client.post("/api/builds",json=b).json()["id"]
    assert client.get("/api/builds/"+token).json()==b
    r=client.get("/api/builds/"+token+"/result").json()
    assert r["snapshot"] and r["result"]==check(b)
    img=client.get("/api/builds/"+token+"/image")
    assert img.status_code==200 and "image/svg+xml" in img.headers["content-type"]
    assert ElementTree.fromstring(img.content).tag.endswith("svg")
    assert client.get("/api/builds/unknown/result").status_code==404

def test_legacy_db(tmp_path,monkeypatch):
    db=tmp_path/"old.db";monkeypatch.setenv("DATABASE_PATH",str(db))
    with sqlite3.connect(db) as conn:
        conn.execute("CREATE TABLE builds (id TEXT PRIMARY KEY, body TEXT NOT NULL)")
        conn.execute("INSERT INTO builds VALUES (?,?)",("old",json.dumps(base())))
    assert client.get("/api/builds/old").json()==base()
    assert not client.get("/api/builds/old/result").json()["snapshot"]

def test_db_failure(tmp_path,monkeypatch):
    monkeypatch.setenv("DATABASE_PATH",str(tmp_path/"missing"/"bad.db"))
    assert client.post("/api/builds",json=base()).status_code==503
