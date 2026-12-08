
from fastapi import FastAPI

app = FastAPI(
    title="AppScale API",
    description="Application Growth, Performance Simulation and Improvement Platform",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "Welcome to AppScale API",
        "status": "Running"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
