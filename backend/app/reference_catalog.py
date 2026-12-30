"""Reference products with manufacturer links; price, score and power estimates
are planning assumptions, not retail quotes or performance measurements.
Old demo IDs deliberately remain unchanged in catalog.py.
"""
REFERENCE_NOTICE = (
    "실제 모델의 공개 규격 일부를 참고한 시뮬레이션입니다. "
    "가격·CPU/GPU 점수·일부 전력 및 냉각 한도는 계획용 가정값입니다. "
    "BIOS·RAM QVL·간섭·실측 성능·판매 여부는 확인하지 않았습니다."
)

def reference(id, name, source_url, verified_fields, **specs):
    return dict(id=id, name=name, catalog_type="reference", source_url=source_url,
                verified_fields=verified_fields, price_basis="planning_assumption", **specs)

REFERENCE_PARTS = {
    "cpu": [
        reference("ref-cpu-7600", "AMD Ryzen 5 7600", "https://www.amd.com/ko/products/processors/desktops/ryzen/7000-series/amd-ryzen-5-7600.html",
                  ["socket", "tdp", "cores"], socket="AM5", tdp=65, cores=6, watts=88, score=100, price=200000),
        reference("ref-cpu-7700", "AMD Ryzen 7 7700", "https://www.amd.com/ko/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7700.html",
                  ["socket", "tdp", "cores"], socket="AM5", tdp=65, cores=8, watts=88, score=150, price=320000),
    ],
    "board": [
        reference("ref-board-b650ma", "MSI PRO B650M-A WIFI", "https://kr.msi.com/Motherboard/PRO-B650M-A-WIFI/Specification",
                  ["socket", "memory", "slots", "form", "m2", "ssd_interfaces"], socket="AM5", memory="DDR5", slots=4,
                  form="mATX", m2=2, ssd_interfaces=["NVME"], watts=40, price=180000),
    ],
    "ram": [
        reference("ref-ram-kf556c36bbek2-32", "Kingston FURY Beast DDR5-5600 32GB (KF556C36BBEK2-32)", "https://www.kingston.com/datasheets/KF556C36BBEK2-32.pdf",
                  ["memory", "gb", "sticks"], memory="DDR5", gb=32, sticks=2, watts=10, price=140000),
    ],
    "gpu": [
        reference("ref-gpu-pulse-rx7600", "SAPPHIRE PULSE Radeon RX 7600 8GB", "https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-7600-8g-gddr6",
                  ["vram", "mm", "watts", "gpu_connectors", "min_psu_watts"], vram=8, mm=240, watts=185, gpu_connectors=1,
                  min_psu_watts=550, score=100, price=350000),
        reference("ref-gpu-pulse-rx7800xt", "SAPPHIRE PULSE Radeon RX 7800 XT 16GB", "https://www.sapphiretech.com/ko-kr/consumer/pulse-radeon-rx-7800-xt-16g-gddr6",
                  ["vram", "mm", "watts", "gpu_connectors", "min_psu_watts"], vram=16, mm=280, watts=266, gpu_connectors=2,
                  min_psu_watts=700, score=180, price=650000),
    ],
    "ssd": [
        reference("ref-ssd-990evoplus-1tb", "Samsung 990 EVO Plus 1TB", "https://download.semiconductor.samsung.com/resources/data-sheet/samsung_nvme_ssd_990_evo_plus_datasheet_rev.1.0_10139908980019.pdf",
                  ["gb", "interface"], gb=1000, interface="NVME", watts=7, price=110000),
        reference("ref-ssd-990evoplus-2tb", "Samsung 990 EVO Plus 2TB", "https://download.semiconductor.samsung.com/resources/data-sheet/samsung_nvme_ssd_990_evo_plus_datasheet_rev.1.0_10139908980019.pdf",
                  ["gb", "interface"], gb=2000, interface="NVME", watts=8, price=190000),
    ],
    "psu": [
        reference("ref-psu-rm750e-2023", "CORSAIR RM750e 750W (CP-9020262)", "https://www.corsair.com/us/en/p/psu/CP-9020262-NA/rme-series-rm750e-fully-modular-low-noise-atx-power-supply-cp-9020262-na",
                  ["capacity", "form", "gpu_connectors"], capacity=750, form="ATX", gpu_connectors=2, price=130000),
    ],
    "case": [
        reference("ref-case-4000d-airflow", "CORSAIR 4000D AIRFLOW (CC-9011200-WW)", "https://www.corsair.com/ww/en/p/pc-cases/CC-9011200-WW/4000d-airflow-tempered-glass-mid-tower-atx-case-black-cc-9011200-ww",
                  ["forms", "mm", "cooler_mm", "psu_forms"], forms=["ATX", "mATX"], mm=360, cooler_mm=170, psu_forms=["ATX"], price=100000),
    ],
    "cooler": [
        reference("ref-cooler-pa120se", "Thermalright Peerless Assassin 120 SE", "https://www.thermalright.com/product/peerless-assassin-120-se/",
                  ["sockets", "height_mm"], sockets=["AM5","LGA1700"], height_mm=155, capacity=150, watts=5, price=45000),
    ],
}

# Logical subset of the published interfaces, not a full motherboard wiring
# diagram. Additional USB/video ports and case fans are not modelled.
REFERENCE_PORTS = {
    "ref-board-b650ma": {"atx":("ATX24","in","ATX24"), "eps":("EPS8","in","EPS8"), "eps2":("EPS8","in","EPS8"),
                         "usb1":("USBA","out","USB_DATA"), "usb2":("USBA","out","USB_DATA")},
    "ref-psu-rm750e-2023": {"ac":("AC","in","AC"), "atx":("ATX24","out","ATX24"), "eps":("EPS8","out","EPS8"), "eps2":("EPS8","out","EPS8"),
                            "pcie1":("PCIE8","out","PCIE8"), "pcie2":("PCIE8","out","PCIE8")},
    "ref-gpu-pulse-rx7600": {"pcie1":("PCIE8","in","PCIE8"), "hdmi":("HDMI","out","VIDEO"), "dp":("DP","out","VIDEO")},
    "ref-gpu-pulse-rx7800xt": {"pcie1":("PCIE8","in","PCIE8"), "pcie2":("PCIE8","in","PCIE8"),
                               "hdmi":("HDMI","out","VIDEO"), "dp":("DP","out","VIDEO")},
}
