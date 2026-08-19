"""
Shared MySQL connection helper for the ML microservice.
Reads the same database credentials as the Node backend (see .env.example).
"""
import os
import mysql.connector
import pandas as pd
from dotenv import load_dotenv

load_dotenv()


def get_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", 3306)),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "nexacommerce_db"),
    )


def query_df(sql: str, params=None) -> pd.DataFrame:
    """Runs a SQL query and returns the result as a pandas DataFrame."""
    conn = get_connection()
    try:
        return pd.read_sql(sql, conn, params=params)
    finally:
        conn.close()
