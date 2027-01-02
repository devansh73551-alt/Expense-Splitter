import secrets
import time
from fastapi import HTTPException
from sqlmodel import Session, select
from auth import hash_password, verify_password
from database import engine
from mailer import send_email
from models import PasswordReset, User

CODE_LIFETIME = 10 * 60
WAIT_BEFORE_NEW_CODE = 60
MAX_CODES_PER_HOUR = 5
MAX_ATTEMPTS = 5


def send_reset_code(email: str) -> None:
    now = int(time.time())
    with Session(engine) as session:
        user = session.exec(select(User).where(User.email == email)).first()
        if user is None:
            return

        recent = session.exec(
            select(PasswordReset).where(
                PasswordReset.user_id == user.id,
                PasswordReset.created_at > now - 3600,
            )
        ).all()
        if len(recent) >= MAX_CODES_PER_HOUR:
            return
        if any(r.created_at > now - WAIT_BEFORE_NEW_CODE for r in recent):
            return

        code = f"{secrets.randbelow(1000000):06d}"
        session.add(
            PasswordReset(
                user_id=user.id, code_hash=hash_password(code), created_at=now
            )
        )
        session.commit()

    send_email(
        email,
        "Your password reset code",
        f"Your code is {code}\n\n"
        "It works for 10 minutes. If you did not ask for it, ignore this email.",
    )


def check_reset_code(session: Session, email: str, code: str) -> PasswordReset:
    wrong = HTTPException(status_code=400, detail="Wrong or expired code")

    email = email.strip().lower()
    user = session.exec(select(User).where(User.email == email)).first()
    if user is None:
        raise wrong

    reset = session.exec(
        select(PasswordReset)
        .where(PasswordReset.user_id == user.id)
        .order_by(PasswordReset.id.desc())
    ).first()
    if reset is None or reset.used or reset.attempts >= MAX_ATTEMPTS:
        raise wrong
    if reset.created_at < int(time.time()) - CODE_LIFETIME:
        raise wrong

    if not verify_password(code, reset.code_hash):
        reset.attempts += 1
        session.add(reset)
        session.commit()
        raise wrong
    return reset
