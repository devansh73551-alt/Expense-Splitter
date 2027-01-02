from datetime import datetime, timezone
from typing import Annotated, Literal
from pydantic import StringConstraints
from sqlmodel import SQLModel, Field, UniqueConstraint

NonBlankStr = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
EmailStr = Annotated[
    str, StringConstraints(strip_whitespace=True, to_lower=True, min_length=3)
]
UpiId = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, pattern=r"^([a-zA-Z0-9._-]+@[a-zA-Z0-9]+)?$"
    ),
]


class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str
    email: str = Field(unique=True)
    password_hash: str
    upi_id: str = ""
    login_version: int = 0


class WrongLogin(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    email: str = Field(index=True)
    created_at: int


class PasswordReset(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    code_hash: str
    created_at: int
    attempts: int = 0
    used: bool = False


class Group(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str
    created_by: int = Field(foreign_key="user.id")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Membership(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("user_id", "group_id"),)
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    group_id: int = Field(foreign_key="group.id")


class Expense(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    payer_id: int = Field(foreign_key="user.id")
    added_by: int = Field(foreign_key="user.id")
    group_id: int = Field(foreign_key="group.id")
    amount_paise: int
    description: str
    split_type: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Split(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    expense_id: int = Field(foreign_key="expense.id")
    user_id: int = Field(foreign_key="user.id")
    share_paise: int
    value: int = 0


class Settlement(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    group_id: int = Field(foreign_key="group.id")
    from_user_id: int = Field(foreign_key="user.id")
    to_user_id: int = Field(foreign_key="user.id")
    amount_paise: int
    received: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserCreate(SQLModel):
    name: NonBlankStr
    email: EmailStr
    password: str = Field(min_length=6)


class UserLogin(SQLModel):
    email: str
    password: str


class ForgotPassword(SQLModel):
    email: EmailStr


class ResetCode(SQLModel):
    email: EmailStr
    code: str


class ResetPassword(ResetCode):
    new_password: str = Field(min_length=6)


class UserPublic(SQLModel):
    id: int
    name: str
    email: str
    upi_id: str


class ProfileChange(SQLModel):
    name: NonBlankStr
    upi_id: UpiId = ""


class PasswordChange(SQLModel):
    current_password: str
    new_password: str = Field(min_length=6)


class GroupCreate(SQLModel):
    name: NonBlankStr


class GroupPublic(SQLModel):
    id: int
    name: str
    created_by: int
    my_balance_paise: int = 0
    member_count: int = 1


class MemberAdd(SQLModel):
    email: str


class SplitItem(SQLModel):
    user_id: int
    value: int = Field(default=0, ge=0, le=10_000_000_00)


class ExpenseCreate(SQLModel):
    description: NonBlankStr
    amount_paise: int = Field(gt=0, le=10_000_000_00)
    payer_id: int
    split_type: Literal["equal", "exact", "percent"]
    splits: list[SplitItem] = Field(min_length=1)


class SplitPublic(SQLModel):
    user_id: int
    share_paise: int
    value: int


class ExpensePublic(SQLModel):
    id: int
    description: str
    amount_paise: int
    payer_id: int
    added_by: int
    split_type: str
    created_at: datetime
    splits: list[SplitPublic]


class BalancePublic(SQLModel):
    user_id: int
    name: str
    balance_paise: int


class PaymentPublic(SQLModel):
    from_user_id: int
    to_user_id: int
    amount_paise: int


class SettlementPublic(PaymentPublic):
    id: int
    received: bool
    created_at: datetime


class SettlementCreate(SQLModel):
    from_user_id: int
    to_user_id: int
    amount_paise: int = Field(gt=0, le=10_000_000_00)
