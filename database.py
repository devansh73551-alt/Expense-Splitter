import os
from dotenv import load_dotenv
from sqlalchemy import inspect, text
from sqlmodel import SQLModel, create_engine, Session
import models

load_dotenv()


def get_session():
    with Session(engine) as session:
        yield session


DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///expense_splitter.db")
DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)


def create_db():
    SQLModel.metadata.create_all(engine)
    add_received_column()


def add_received_column():
    columns = [column["name"] for column in inspect(engine).get_columns("settlement")]
    if "received" in columns:
        return
    with engine.begin() as connection:
        connection.execute(
            text(
                "ALTER TABLE settlement "
                "ADD COLUMN received BOOLEAN NOT NULL DEFAULT FALSE"
            )
        )
