import pytest
from fastapi import HTTPException
from sqlmodel import Session, SQLModel, create_engine, select
import recovery
from auth import hash_password
from models import PasswordReset, User

EMAIL = "ravi@example.com"


@pytest.fixture
def emails(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path}/test.db")
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        session.add(User(name="Ravi", email=EMAIL, password_hash=hash_password("old123")))
        session.commit()
    sent = []
    monkeypatch.setattr(recovery, "engine", engine)
    monkeypatch.setattr(recovery, "send_email", lambda to, subject, text: sent.append(text))
    yield sent
    engine.dispose()


def code_in(text):
    return text.split("Your code is ")[1][:6]


def check(code, email=EMAIL):
    with Session(recovery.engine) as session:
        return recovery.check_reset_code(session, email, code)


def make_older(seconds):
    with Session(recovery.engine) as session:
        for reset in session.exec(select(PasswordReset)).all():
            reset.created_at -= seconds
            session.add(reset)
        session.commit()


def wrong_code(code):
    return "000000" if code != "000000" else "111111"


def test_correct_code_works(emails):
    recovery.send_reset_code(EMAIL)
    assert check(code_in(emails[0])).used is False


def test_unknown_email_gets_nothing(emails):
    recovery.send_reset_code("nobody@example.com")
    assert emails == []


def test_code_is_not_stored_as_plain_text(emails):
    recovery.send_reset_code(EMAIL)
    with Session(recovery.engine) as session:
        reset = session.exec(select(PasswordReset)).one()
    assert code_in(emails[0]) not in reset.code_hash


def test_expired_code_is_refused(emails):
    recovery.send_reset_code(EMAIL)
    make_older(recovery.CODE_LIFETIME + 5)
    with pytest.raises(HTTPException):
        check(code_in(emails[0]))


def test_code_stops_after_too_many_wrong_tries(emails):
    recovery.send_reset_code(EMAIL)
    code = code_in(emails[0])
    for _ in range(recovery.MAX_ATTEMPTS):
        with pytest.raises(HTTPException):
            check(wrong_code(code))
    with pytest.raises(HTTPException):
        check(code)


def test_must_wait_before_a_new_code(emails):
    recovery.send_reset_code(EMAIL)
    recovery.send_reset_code(EMAIL)
    assert len(emails) == 1


def test_only_five_codes_per_hour(emails):
    for _ in range(8):
        recovery.send_reset_code(EMAIL)
        make_older(61)
    assert len(emails) == recovery.MAX_CODES_PER_HOUR


def test_code_works_with_capital_letters_in_email(emails):
    recovery.send_reset_code(EMAIL)
    assert check(code_in(emails[0]), EMAIL.capitalize()).used is False
