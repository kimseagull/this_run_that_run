"""DEMO 확장 자료. catalog.py(백엔드 1 소유)는 변경하지 않는다.
실제 제조사 자료가 연결되면 이 예시 데이터를 교체해야 한다.
포트 번호는 논리적 ID이며 실제 모델의 포트 수를 보증하지 않는다.
"""
DEMO_SPEC = {
    "b1": {"ssd_interfaces": ["NVME"], "psu_form": "ATX"},
    "b2": {"ssd_interfaces": ["NVME"], "psu_form": "ATX"},
    "s1": {"interface": "NVME"}, "s2": {"interface": "NVME"},
    "p1": {"form": "ATX", "gpu_connectors": 1},
    "p2": {"form": "ATX", "gpu_connectors": 2},
    "g1": {"gpu_connectors": 1}, "g2": {"gpu_connectors": 2},
    "k1": {"psu_forms": ["ATX"], "cooler_mm": 150},
    "k2": {"psu_forms": ["ATX"], "cooler_mm": 170},
    "f1": {"height_mm": 145},
}
RECOMMENDED = {
    "game": {"ram":32,"vram":12,"cpu":150,"gpu":150},
    "edit": {"ram":32,"vram":16,"cpu":150,"gpu":180},
}
# 각 포트 = (커넥터 형식, 역할, 전송 방식)
PART_PORTS = {
    "p1": {"ac":("AC","in","AC"),"atx":("ATX24","out","ATX24"),
           "eps":("EPS8","out","EPS8"),"pcie1":("PCIE8","out","PCIE8")},
    "p2": {"ac":("AC","in","AC"),"atx":("ATX24","out","ATX24"),
           "eps":("EPS8","out","EPS8"),"pcie1":("PCIE8","out","PCIE8"),
           "pcie2":("PCIE8","out","PCIE8")},
    "b1": {"atx":("ATX24","in","ATX24"),"eps":("EPS8","in","EPS8"),
           "usb1":("USBA","out","USB_DATA"),"usb2":("USBA","out","USB_DATA"),
           "usbc":("USBC","out","USB_DATA")},
    "b2": {"atx":("ATX24","in","ATX24"),"eps":("EPS8","in","EPS8"),
           "usb1":("USBA","out","USB_DATA"),"usb2":("USBA","out","USB_DATA")},
    "g1": {"pcie1":("PCIE8","in","PCIE8"),"hdmi":("HDMI","out","VIDEO"),
           "dp":("DP","out","VIDEO")},
    "g2": {"pcie1":("PCIE8","in","PCIE8"),"pcie2":("PCIE8","in","PCIE8"),
           "hdmi":("HDMI","out","VIDEO"),"dp":("DP","out","VIDEO")},
}
PERIPHERALS = {
    "monitor": {"hdmi":("HDMI","in","VIDEO"),"dp":("DP","in","VIDEO")},
    "keyboard": {"usb":("USBA","in","USB_DATA")},
    "mouse": {"usb":("USBA","in","USB_DATA")},
    "hub": {"upstream":("USBC","in","USB_DATA"),"usb1":("USBA","out","USB_DATA"),
            "usb2":("USBA","out","USB_DATA")},
    "charger": {"usb":("USBC","out","USB_POWER")},
    "phone": {"usb":("USBC","in","USB_POWER")},
}
# 출발 커넥터, 도착 커넥터, 프로토콜. 변환 어댑터는 명시하지 않으면 금지.
LINK_TYPES = {
    "ac":("AC","AC","AC"), "atx24":("ATX24","ATX24","ATX24"),
    "eps8":("EPS8","EPS8","EPS8"), "pcie8":("PCIE8","PCIE8","PCIE8"),
    "hdmi":("HDMI","HDMI","VIDEO"), "dp":("DP","DP","VIDEO"),
    "usb-a":("USBA","USBA","USB_DATA"), "usb-c-data":("USBC","USBC","USB_DATA"),
    "usb-c-charge":("USBC","USBC","USB_POWER"),
}

# Add separately sourced reference-model ports without repurposing legacy IDs.
from app.reference_catalog import REFERENCE_PORTS
PART_PORTS.update(REFERENCE_PORTS)
