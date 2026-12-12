
import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, URL
from sqlalchemy.orm import sessionmaker, declarative_base

BASE_DIR = Path(__file__).resolve().parent.parent

# Select environment
APP_ENV = os.getenv("APP_ENV", "local")

if APP_ENV == "cloud":
    load_dotenv(BASE_DIR / ".env.cloud", override=False)
else:
    load_dotenv(BASE_DIR / ".env", override=False)

# Database configuration
DATABASE_URL = URL.create(
    drivername="mysql+pymysql",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT", "3306")),
    database=os.getenv("DB_NAME")
)

# SSL configuration for cloud database
connect_args = {}

if APP_ENV == "cloud":
    ssl_ca = os.getenv(
        "DB_SSL_CA",
        "certificates/tidb-ca.pem"
    )

    connect_args = {
        "ssl_ca": str(BASE_DIR / ssl_ca),
        "ssl_verify_cert": True,
        "ssl_verify_identity": True
    }

# Create database engine
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300,
    connect_args=connect_args
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
