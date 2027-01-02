import pytest
from fastapi import BackgroundTasks, HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlmodel import Session, SQLModel, create_engine, select
import login_limit
import main
from auth import create_token, get_current_user, hash_password
from models import (
    ForgotPassword,
    PasswordChange,
    PasswordReset,
    ResetPassword,
    User,
    UserLogin,
    WrongLogin,
)

EMAIL = "ravi@example.com"


@pytest.fixture
def session(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path}/test.db")
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        session.add(User(name="Ravi", email=EMAIL, password_hash=hash_password("old123")))
        session.commit()
        yield session
    engine.dispose()


def login(session, password, email=EMAIL):
    return main.login(UserLogin(email=email, password=password), session)


def fail(session, email=EMAIL):
    with pytest.raises(HTTPException) as error:
        login(session, "wrong1", email)
    return error.value.status_code


def who(session, token):
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    return get_current_user(creds, session)


def test_old_token_stops_after_password_change(session):
    user = session.get(User, 1)
    old = create_token(user)
    assert who(session, old).id == 1
    data = PasswordChange(current_password="old123", new_password="new123")
    new = main.change_password(data, user, session)["access_token"]
    with pytest.raises(HTTPException) as error:
        who(session, old)
    assert error.value.status_code == 401
    assert who(session, new).id == 1


def test_login_stops_after_five_wrong_tries(session):
    assert [fail(session) for _ in range(6)] == [401] * 5 + [429]
    with pytest.raises(HTTPException) as error:
        login(session, "old123")
    assert error.value.status_code == 429


def test_login_works_again_after_waiting(session):
    for _ in range(5):
        fail(session)
    for wrong in session.exec(select(WrongLogin)).all():
        wrong.created_at -= login_limit.WAIT_TIME + 5
        session.add(wrong)
    session.commit()
    assert login(session, "old123")["access_token"]


def test_correct_login_clears_the_count(session):
    for _ in range(4):
        fail(session)
    login(session, "old123")
    assert session.exec(select(WrongLogin)).all() == []


def test_one_person_does_not_block_another(session):
    for _ in range(5):
        fail(session, "nobody@example.com")
    assert fail(session, "nobody@example.com") == 429
    assert login(session, "old123")["access_token"]


def test_reset_unlocks_login_and_stops_old_tokens(session, monkeypatch):
    user = session.get(User, 1)
    old = create_token(user)
    for _ in range(5):
        fail(session)
    monkeypatch.setattr(
        main, "check_reset_code", lambda *_: PasswordReset(user_id=1, code_hash="x", created_at=0)
    )
    data = ResetPassword(email="RAVI@example.com", code="123456", new_password="new123")
    main.reset_password(data, session)
    assert login(session, "new123")["access_token"]
    with pytest.raises(HTTPException):
        who(session, old)


def test_forgot_password_says_if_not_registered(session):
    background = BackgroundTasks()
    with pytest.raises(HTTPException) as error:
        main.forgot_password(
            ForgotPassword(email="nobody@example.com"), background, session
        )
    assert error.value.status_code == 404
    assert background.tasks == []


def test_forgot_password_ignores_capital_letters(session):
    background = BackgroundTasks()
    main.forgot_password(ForgotPassword(email=EMAIL.capitalize()), background, session)
    assert background.tasks[0].args == (EMAIL,)
