PARTS={
'cpu':[dict(id='c1',name='예시 CPU A',socket='AM5',watts=65,score=100,price=200000),dict(id='c2',name='예시 CPU B',socket='LGA1700',watts=125,score=150,price=320000)],
'board':[dict(id='b1',name='예시 보드 A',socket='AM5',memory='DDR5',slots=4,form='ATX',m2=2,price=160000,watts=40),dict(id='b2',name='예시 보드 B',socket='LGA1700',memory='DDR4',slots=2,form='mATX',m2=1,price=120000,watts=40)],
'ram':[dict(id='r1',name='예시 DDR5 32GB',memory='DDR5',gb=32,sticks=2,watts=10,price=100000),dict(id='r2',name='예시 DDR4 16GB',memory='DDR4',gb=16,sticks=2,watts=8,price=50000)],
'gpu':[dict(id='g1',name='예시 GPU 8GB',vram=8,mm=250,watts=150,score=100,price=350000),dict(id='g2',name='예시 GPU 16GB',vram=16,mm=340,watts=300,score=180,price=750000)],
'ssd':[dict(id='s1',name='예시 SSD 512GB',gb=512,watts=5,price=50000),dict(id='s2',name='예시 SSD 1TB',gb=1000,watts=7,price=90000)],
'psu':[dict(id='p1',name='예시 파워 500W',capacity=500,price=60000),dict(id='p2',name='예시 파워 750W',capacity=750,price=100000)],
'case':[dict(id='k1',name='예시 소형 케이스',forms=['mATX'],mm=280,price=50000),dict(id='k2',name='예시 대형 케이스',forms=['ATX','mATX'],mm=360,price=90000)],
'cooler':[dict(id='f1',name='예시 쿨러',sockets=['AM5','LGA1700'],capacity=150,price=40000,watts=5)]}
PROGRAMS={'game':dict(name='예시 게임',disk=100,ram=16,vram=8,cpu=100,gpu=100), 'edit':dict(name='예시 편집 프로그램',disk=200,ram=32,vram=12,cpu=150,gpu=150)}
CABLES=['power','display','board_power','cpu_power','gpu_power','keyboard','mouse']

# Keep legacy IDs available for existing saved builds. New candidates use their own IDs.
from app.reference_catalog import REFERENCE_PARTS
DEMO_PARTS = PARTS
PARTS = {kind: [*REFERENCE_PARTS[kind], *items] for kind, items in DEMO_PARTS.items()}
