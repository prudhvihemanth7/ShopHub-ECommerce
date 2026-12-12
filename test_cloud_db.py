import pymysql
from dotenv import dotenv_values
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
config = dotenv_values(BASE_DIR / ".env.cloud")

try:
    connection = pymysql.connect(
        host=config["DB_HOST"],
        port=int(config["DB_PORT"]),
        user=config["DB_USER"],
        password=config["DB_PASSWORD"],
        database=config["DB_NAME"],
        ssl_ca=str(BASE_DIR / config["DB_SSL_CA"]),
        ssl_verify_cert=True,
        ssl_verify_identity=True,
        connect_timeout=10
    )

    print("Cloud database connected successfully!")

    with connection.cursor() as cursor:
        cursor.execute("SELECT VERSION()")
        print("Database version:", cursor.fetchone()[0])

        cursor.execute("CREATE DATABASE IF NOT EXISTS shophub")
        print("ShopHub database created successfully!")

    connection.close()

except Exception as e:
    print("Connection failed:", e)