"""
Database Session and Engine Management.
Configures PostgreSQL with automated fallback to SQLite if PostgreSQL is unreachable.
"""

import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

Base = declarative_base()


def get_engine():
    # Attempt connecting to configured PostgreSQL
    try:
        if settings.DATABASE_URL.startswith("postgres"):
            engine = create_engine(
                settings.DATABASE_URL,
                pool_pre_ping=True,
                connect_args={"connect_timeout": 2}
            )
            with engine.connect() as conn:
                logger.info("Successfully connected to PostgreSQL database.")
            return engine
    except Exception as e:
        logger.warning(
            f"Could not connect to PostgreSQL at '{settings.DATABASE_URL}'. "
            f"Falling back to local SQLite database '{settings.SQLITE_FALLBACK_URL}'."
        )

    # Fallback to SQLite
    engine = create_engine(
        settings.SQLITE_FALLBACK_URL,
        connect_args={"check_same_thread": False}
    )
    logger.info(f"Using database: {settings.SQLITE_FALLBACK_URL}")
    return engine


engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
