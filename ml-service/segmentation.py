"""
Customer segmentation using K-Means on RFM-style features:
Recency (days since last order), Frequency (order count), Monetary (total spend).

Clusters are relabeled by average monetary value so the output is human
readable ("High Value", "Growing", "At Risk", "New/Low Engagement") rather
than arbitrary cluster indices.
"""
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from db import query_df

LABELS_BY_RANK = ["At Risk / Low Engagement", "New / Occasional", "Growing", "High Value"]


def segment_customers(n_clusters: int = 4):
    df = query_df(
        """
        SELECT c.id AS customer_id,
               CONCAT(c.first_name, ' ', c.last_name) AS name,
               DATEDIFF(CURDATE(), MAX(o.placed_at)) AS recency_days,
               COUNT(o.id) AS frequency,
               COALESCE(SUM(o.total_amount), 0) AS monetary
        FROM customers c
        LEFT JOIN orders o ON o.customer_id = c.id AND o.order_status != 'cancelled'
        GROUP BY c.id
        """
    )

    if df.empty:
        return {"segments": [], "message": "No customer data available."}

    df["recency_days"] = df["recency_days"].fillna(9999)
    features = df[["recency_days", "frequency", "monetary"]].astype(float)

    # If too few customers for the requested cluster count, fall back gracefully.
    k = min(n_clusters, max(1, df["customer_id"].nunique() // 2)) or 1
    k = max(k, 1)

    if k == 1 or len(df) < k:
        df["cluster_label"] = "General"
    else:
        scaled = StandardScaler().fit_transform(features)
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        df["cluster"] = km.fit_predict(scaled)

        # Rank clusters by average monetary value, low → high
        ranking = df.groupby("cluster")["monetary"].mean().sort_values().index.tolist()
        label_map = {}
        for rank, cluster_id in enumerate(ranking):
            label_idx = min(rank, len(LABELS_BY_RANK) - 1)
            label_map[cluster_id] = LABELS_BY_RANK[label_idx]
        df["cluster_label"] = df["cluster"].map(label_map)

    summary = (
        df.groupby("cluster_label")
        .agg(customers=("customer_id", "count"), avg_spend=("monetary", "mean"), avg_orders=("frequency", "mean"))
        .reset_index()
        .to_dict(orient="records")
    )

    customers = df[["customer_id", "name", "recency_days", "frequency", "monetary", "cluster_label"]].to_dict(orient="records")

    return {
        "segments": summary,
        "customers": customers,
        "message": f"Segmented {len(df)} customers into {df['cluster_label'].nunique()} groups using K-Means on recency/frequency/monetary value.",
    }
