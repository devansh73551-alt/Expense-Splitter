import time
from fastapi import HTTPException
from sqlmodel import Session, delete, select
from models import WrongLogin

MAX_WRONG_TRIES = 5
WAIT_TIME = 15 * 60


def check_tries(session: Session, email: str) -> None:
    tries = session.exec(
        select(WrongLogin).where(
            WrongLogin.email == email,
            WrongLogin.created_at > int(time.time()) - WAIT_TIME,
        )
    ).all()
    if len(tries) >= MAX_WRONG_TRIES:
        raise HTTPException(
            status_code=429,
            detail="Too many wrong passwords. Wait 15 minutes or reset your password",
        )


def add_wrong_try(session: Session, email: str) -> None:
    now = int(time.time())
    session.exec(delete(WrongLogin).where(WrongLogin.created_at <= now - WAIT_TIME))
    session.add(WrongLogin(email=email, created_at=now))
    session.commit()


def clear_tries(session: Session, email: str) -> None:
    session.exec(delete(WrongLogin).where(WrongLogin.email == email))
    session.commit()
