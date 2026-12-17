from sqlmodel import SQLModel, create_engine, Session
import models


def get_session():
    with Session(engine) as session:
        yield session


engine = create_engine("sqlite:///expense_splitter.db")


def create_db():

    SQLModel.metadata.create_all(engine)
