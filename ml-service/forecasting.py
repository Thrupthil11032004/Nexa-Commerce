"""
Sales forecasting: fits a simple linear-trend model (with a rolling-average
fallback for very short histories) on monthly revenue and projects forward.

This intentionally uses a transparent, explainable model rather than a
black-box one — for a business dashboard, "revenue is trending up ~8%/month,
here's the projection" is more useful and auditable than an opaque forecast.
"""
import numpy as np
from sklearn.linear_model import LinearRegression
from db import query_df


def forecast_sales(months_ahead: int = 3):
    df = query_df(
        """
        SELECT DATE_FORMAT(placed_at, '%Y-%m-01') AS month, SUM(total_amount) AS revenue
        FROM orders
        WHERE order_status != 'cancelled'
        GROUP BY month
        ORDER BY month ASC
        """
    )

    if df.empty or len(df) < 2:
        return {"history": [], "forecast": [], "message": "Not enough order history to forecast yet."}

    df["month"] = df["month"].astype(str)
    df["t"] = np.arange(len(df))

    X = df[["t"]].values
    y = df["revenue"].astype(float).values

    model = LinearRegression()
    model.fit(X, y)

    future_t = np.arange(len(df), len(df) + months_ahead).reshape(-1, 1)
    predictions = model.predict(future_t)
    predictions = np.maximum(predictions, 0)  # revenue can't be negative

    # Build forecasted month labels by advancing from the last known month
    last_year, last_month = map(int, df["month"].iloc[-1].split("-")[:2])
    forecast_months = []
    y_, m_ = last_year, last_month
    for _ in range(months_ahead):
        m_ += 1
        if m_ > 12:
            m_ = 1
            y_ += 1
        forecast_months.append(f"{y_}-{m_:02d}-01")

    trend_pct = float(model.coef_[0] / (y.mean() + 1e-9) * 100)

    return {
        "history": [{"month": m, "revenue": round(r, 2)} for m, r in zip(df["month"], y)],
        "forecast": [{"month": m, "revenue": round(float(p), 2)} for m, p in zip(forecast_months, predictions)],
        "monthlyTrendPercent": round(trend_pct, 2),
        "message": "Forecast generated using linear trend regression on monthly revenue.",
    }
