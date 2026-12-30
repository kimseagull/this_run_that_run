import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import pc, genrank, builds

load_dotenv(Path(__file__).resolve().parents[1] / '.env')
app = FastAPI(title='이돌저돌 Backend', version='0.1.0')
origins = [x.strip() for x in os.getenv('CORS_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:3100,http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:5500').split(',') if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=['GET','POST'], allow_headers=['Content-Type','Authorization'], expose_headers=['Retry-After'])
app.include_router(pc.router)
app.include_router(genrank.router)
app.include_router(builds.router)

@app.get('/')
def root():
    return {'service':'idoljeodol-backend','docs':'/docs'}

@app.get('/health')
def health():
    return {'status':'ok'}
