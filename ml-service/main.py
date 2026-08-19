"""
NexaCommerce ML Service
Run with: uvicorn main:app --reload --port 8000

Exposes:
  GET /health
  GET /forecast/sales?months_ahead=3
  GET /segments/customers?n_clusters=4
"""
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

from forecasting import forecast_sales
from segmentation import segment_customers

load_dotenv()

app = FastAPI(title="NexaCommerce ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173"), "http://localhost:5000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"success": True, "service": "ml-service", "status": "healthy"}


@app.get("/forecast/sales")
def get_sales_forecast(months_ahead: int = Query(3, ge=1, le=12)):
    try:
        result = forecast_sales(months_ahead=months_ahead)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecast failed: {e}")


@app.get("/segments/customers")
def get_customer_segments(n_clusters: int = Query(4, ge=1, le=10)):
    try:
        result = segment_customers(n_clusters=n_clusters)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Segmentation failed: {e}")
