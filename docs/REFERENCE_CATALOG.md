# 실제 모델 참고 카탈로그 v1

- 예산 추천 기본값은 실제 모델명 11종(8개 부품 종류)입니다. 각 행은 제조사 사양 링크와 확인한 필드 목록을 갖습니다.
- `GET /api/recommend?budget=2000000`은 참고 모델만 추천합니다. 이전 예시 추천은 명시적으로 `catalog_type=demo`를 사용합니다.
- 기존 ID(c1, b1 등)는 새 모델로 재지정하지 않습니다. 기존 저장/불러오기/SVG 결과는 유지됩니다. 참고 부품과 예시 부품을 혼합하면 검사에서 실패 처리합니다.
- 조립 화면의 신규 부품 선택창은 8개 종류 모두 `catalog_type=reference`인 모델만 표시합니다. 기존 예시 구성은 그대로 복원되고, 실제 모델이 없으면 예시로 대체하지 않습니다.
- GenRank의 AI 답변에서 **전체 모델명**이 대소문자와 공백을 정규화한 후 정확히 일치할 때만 해당 참고 부품을 선택할 수 있습니다. 제품군/브랜드/노트북/불완전한 모델명은 연결하지 않습니다. 이는 이름 일치이지 성능이나 추천 순위의 검증이 아닙니다.

## 제조사 자료 (2026-12-30 검토)

| 부품 | 제조사 자료 |
| --- | --- |
| AMD Ryzen 5 7600 | [AMD](https://www.amd.com/ko/products/processors/desktops/ryzen/7000-series/amd-ryzen-5-7600.html) |
| AMD Ryzen 7 7700 | [AMD](https://www.amd.com/ko/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7700.html) |
| MSI PRO B650M-A WIFI | [MSI](https://kr.msi.com/Motherboard/PRO-B650M-A-WIFI/Specification) |
| Kingston FURY Beast DDR5-5600 32GB KF556C36BBEK2-32 | [Kingston 데이터시트](https://www.kingston.com/datasheets/KF556C36BBEK2-32.pdf) |
| SAPPHIRE PULSE Radeon RX 7600 8GB | [SAPPHIRE](https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-7600-8g-gddr6) |
| SAPPHIRE PULSE Radeon RX 7800 XT 16GB | [SAPPHIRE](https://www.sapphiretech.com/ko-kr/consumer/pulse-radeon-rx-7800-xt-16g-gddr6) |
| Samsung 990 EVO Plus 1TB/2TB | [Samsung 데이터시트](https://download.semiconductor.samsung.com/resources/data-sheet/samsung_nvme_ssd_990_evo_plus_datasheet_rev.1.0_10139908980019.pdf) |
| CORSAIR RM750e CP-9020262 | [CORSAIR](https://www.corsair.com/us/en/p/psu/CP-9020262-NA/rme-series-rm750e-fully-modular-low-noise-atx-power-supply-cp-9020262-na) |
| CORSAIR 4000D AIRFLOW CC-9011200-WW | [CORSAIR](https://www.corsair.com/ww/en/p/pc-cases/CC-9011200-WW/4000d-airflow-tempered-glass-mid-tower-atx-case-black-cc-9011200-ww) |
| Thermalright Peerless Assassin 120 SE | [Thermalright](https://www.thermalright.com/product/peerless-assassin-120-se/) |

## 계산 및 검증 범위

- 가격은 **사용자가 예산 흐름을 시험할 수 있도록 설정한 원화 계획값**입니다. 판매처 조사값, 판매 가능 여부 또는 현재 최저가가 아닙니다.
- CPU/GPU 점수는 기존 시뮬레이션용 정책에 맞춘 가정값입니다. CPU 소비전력은 88W, 보드/메모리/SSD/쿨러 소비전력 및 쿨러 냉각 한도도 계획값입니다. TDP와 실제 소비전력을 구분합니다.
- GPU 제조사 최소 권장 파워(각각 550W, 700W)를 기존 소비전력 25% 여유와 함께 반영합니다.
- 메인보드 소켓, RAM 세대/수량, GPU와 쿨러 길이, NVMe 및 일부 전원/영상 포트만 모델링합니다. BIOS 지원 버전, QVL, 케이블 개별 분기, GPU 두께/간섭, RAM 높이, 팬 소비전력과 열실측 등은 별도 확인이 필요합니다.
- 프로그램 요구 사양과 부팅·설치 결과는 여전히 가상 시뮬레이션입니다. 실물 구매·조립 보증 또는 GenRank의 직접 추천이 아닙니다.
