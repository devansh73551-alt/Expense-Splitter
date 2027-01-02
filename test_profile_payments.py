import pytest
from fastapi import HTTPException
from sqlmodel import Session, SQLModel, create_engine, select
import main
from pydantic import ValidationError
from auth import hash_password, verify_password
from models import (
    Expense,
    ExpenseCreate,
    Group,
    Membership,
    PasswordChange,
    ProfileChange,
    Settlement,
    SettlementCreate,
    Split,
    User,
)


@pytest.fixture
def session(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path}/test.db")
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        for name in ["Ravi", "Asha", "Outsider"]:
            email = name.lower() + "@example.com"
            session.add(User(name=name, email=email, password_hash=hash_password("old123")))
        session.commit()
        for group_id in [1, 2]:
            session.add(Group(name="Trip", created_by=1))
            session.add(Membership(user_id=1, group_id=group_id))
            session.add(Membership(user_id=2, group_id=group_id))
        session.commit()
        yield session
    engine.dispose()


def pay(session, amount=5000):
    data = SettlementCreate(from_user_id=2, to_user_id=1, amount_paise=amount)
    main.record_settlement(1, data, session.get(User, 2), session)


def change(session, current, new):
    data = PasswordChange(current_password=current, new_password=new)
    main.change_password(data, session.get(User, 1), session)


def test_undo_brings_the_balance_back(session):
    ravi = session.get(User, 1)
    pay(session)
    assert main.group_balances(session, 1) == {1: -5000, 2: 5000}
    payment = main.list_settlements(1, ravi, session)[0]
    main.undo_settlement(1, payment.id, session.get(User, 2), session)
    assert main.group_balances(session, 1) == {1: 0, 2: 0}
    assert main.list_settlements(1, ravi, session) == []


def test_newest_payment_comes_first(session):
    pay(session, 100)
    pay(session, 200)
    payments = main.list_settlements(1, session.get(User, 1), session)
    assert [p.amount_paise for p in payments] == [200, 100]


def test_outsider_cannot_see_or_undo(session):
    pay(session)
    outsider = session.get(User, 3)
    with pytest.raises(HTTPException) as error:
        main.list_settlements(1, outsider, session)
    assert error.value.status_code == 403
    with pytest.raises(HTTPException) as error:
        main.undo_settlement(1, 1, outsider, session)
    assert error.value.status_code == 403


def test_cannot_undo_through_another_group(session):
    pay(session)
    with pytest.raises(HTTPException) as error:
        main.undo_settlement(2, 1, session.get(User, 1), session)
    assert error.value.status_code == 404


def test_password_changes_with_the_right_current_one(session):
    change(session, "old123", "new123")
    assert verify_password("new123", session.get(User, 1).password_hash)


def test_wrong_current_password_changes_nothing(session):
    with pytest.raises(HTTPException) as error:
        change(session, "wrong1", "new123")
    assert error.value.status_code == 400
    assert verify_password("old123", session.get(User, 1).password_hash)


def test_same_password_is_refused(session):
    with pytest.raises(HTTPException):
        change(session, "old123", "old123")


def test_name_and_upi_are_changed(session):
    data = ProfileChange(name="  Ravi Kumar ", upi_id="ravi.k@okaxis")
    user = main.change_profile(data, session.get(User, 1), session)
    assert user.name == "Ravi Kumar"
    assert user.upi_id == "ravi.k@okaxis"


def test_upi_can_be_empty():
    assert ProfileChange(name="Ravi").upi_id == ""


@pytest.mark.parametrize("bad", ["ravi", "@okaxis", "ravi@", "a b@ok", "a@b&am=1"])
def test_wrong_upi_is_refused(bad):
    with pytest.raises(ValidationError):
        ProfileChange(name="Ravi", upi_id=bad)


def make_expense(split_type, first, second):
    return ExpenseCreate(
        description="Dinner",
        amount_paise=10001,
        payer_id=1,
        split_type=split_type,
        splits=[{"user_id": 1, "value": first}, {"user_id": 2, "value": second}],
    )


@pytest.mark.parametrize(
    "split_type, first, second",
    [("equal", 0, 0), ("exact", 10000, 1), ("percent", 33, 67)],
)
def test_split_type_and_values_are_remembered(session, split_type, first, second):
    ravi = session.get(User, 1)
    main.add_expense(1, make_expense(split_type, first, second), ravi, session)
    saved = main.list_expenses(1, ravi, session)[0]
    assert saved.split_type == split_type
    assert [s.value for s in saved.splits] == [first, second]
    assert sum(s.share_paise for s in saved.splits) == 10001


def test_editing_changes_the_split_type(session):
    ravi = session.get(User, 1)
    old = main.add_expense(1, make_expense("equal", 0, 0), ravi, session)
    main.edit_expense(1, old.id, make_expense("percent", 25, 75), ravi, session)
    saved = main.list_expenses(1, ravi, session)[0]
    assert saved.split_type == "percent"
    assert [s.value for s in saved.splits] == [25, 75]


def test_only_the_creator_can_delete_the_group(session):
    for user_id in [2, 3]:
        with pytest.raises(HTTPException) as error:
            main.delete_group(1, session.get(User, user_id), session)
        assert error.value.status_code == 403
    assert session.get(Group, 1) is not None


def test_group_with_debts_cannot_be_deleted(session):
    ravi = session.get(User, 1)
    main.add_expense(1, make_expense("percent", 50, 50), ravi, session)
    with pytest.raises(HTTPException) as error:
        main.delete_group(1, ravi, session)
    assert error.value.status_code == 400
    assert len(main.list_expenses(1, ravi, session)) == 1


def test_delete_removes_only_that_group(session):
    ravi = session.get(User, 1)
    for group_id in [1, 2]:
        main.add_expense(group_id, make_expense("exact", 10000, 1), ravi, session)
    pay(session, 1)
    with pytest.raises(HTTPException) as error:
        main.delete_group(1, ravi, session)
    assert error.value.status_code == 400
    assert "waiting" in error.value.detail
    main.confirm_received(1, 1, ravi, session)
    main.delete_group(1, ravi, session)
    assert [g.id for g in main.list_groups(ravi, session)] == [2]
    assert [e.group_id for e in session.exec(select(Expense)).all()] == [2]
    assert len(session.exec(select(Split)).all()) == 2
    assert session.exec(select(Settlement)).all() == []
    assert len(session.exec(select(Membership)).all()) == 2


def test_only_the_payer_can_mark_paid(session):
    session.add(Membership(user_id=3, group_id=1))
    session.commit()
    data = SettlementCreate(from_user_id=2, to_user_id=1, amount_paise=5000)
    for user_id in [1, 3]:
        with pytest.raises(HTTPException) as error:
            main.record_settlement(1, data, session.get(User, user_id), session)
        assert error.value.status_code == 403
    pay(session)
    with pytest.raises(HTTPException) as error:
        main.undo_settlement(1, 1, session.get(User, 3), session)
    assert error.value.status_code == 403
    assert main.group_balances(session, 1) == {1: -5000, 2: 5000, 3: 0}


def test_receiver_can_say_not_received(session):
    pay(session)
    main.undo_settlement(1, 1, session.get(User, 1), session)
    assert main.group_balances(session, 1) == {1: 0, 2: 0}


def test_only_the_receiver_can_confirm(session):
    ravi, asha = session.get(User, 1), session.get(User, 2)
    pay(session)
    assert main.list_settlements(1, ravi, session)[0].received is False
    with pytest.raises(HTTPException) as error:
        main.confirm_received(1, 1, asha, session)
    assert error.value.status_code == 403
    main.confirm_received(1, 1, ravi, session)
    assert main.list_settlements(1, ravi, session)[0].received is True
    with pytest.raises(HTTPException) as error:
        main.undo_settlement(1, 1, asha, session)
    assert error.value.status_code == 400


def test_only_the_person_who_added_an_expense_can_change_it(session):
    ravi, asha = session.get(User, 1), session.get(User, 2)
    data = make_expense("percent", 50, 50)
    expense = main.add_expense(1, data, asha, session)
    assert (expense.payer_id, expense.added_by) == (1, 2)
    with pytest.raises(HTTPException) as error:
        main.edit_expense(1, expense.id, data, ravi, session)
    assert error.value.status_code == 403
    with pytest.raises(HTTPException) as error:
        main.delete_expense(1, expense.id, ravi, session)
    assert error.value.status_code == 403
    assert len(main.list_expenses(1, ravi, session)) == 1
    main.delete_expense(1, expense.id, asha, session)
    assert main.list_expenses(1, ravi, session) == []


def test_group_list_shows_my_balance(session):
    ravi, asha = session.get(User, 1), session.get(User, 2)
    main.add_expense(1, make_expense("percent", 50, 50), ravi, session)
    mine = {g.id: g.my_balance_paise for g in main.list_groups(ravi, session)}
    hers = {g.id: g.my_balance_paise for g in main.list_groups(asha, session)}
    assert mine[1] > 0
    assert hers[1] == -mine[1]
    assert mine[2] == 0
    assert main.list_groups(ravi, session)[0].member_count == 2
