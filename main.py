from fastapi import FastAPI, Depends, HTTPException
from sqlmodel import Session, select
from database import create_db, get_session
from models import (
    User,
    UserCreate,
    UserLogin,
    UserPublic,
    Group,
    Membership,
    GroupCreate,
    GroupPublic,
    MemberAdd,
)
from auth import hash_password, verify_password, create_token, get_current_user

app = FastAPI()

create_db()


def require_member(session: Session, group_id: int, user_id: int) -> Group:
    group = session.get(Group, group_id)
    if group is None:
        raise HTTPException(status_code=404, detail="Group not found")
    membership = session.exec(
        select(Membership).where(
            Membership.group_id == group_id, Membership.user_id == user_id
        )
    ).first()
    if membership is None:
        raise HTTPException(
            status_code=403, detail="You are not a member of this group"
        )
    return group


@app.post("/register", response_model=UserPublic)
def register(data: UserCreate, session: Session = Depends(get_session)):
    email = data.email.strip().lower()
    existing = session.exec(select(User).where(User.email == email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    if len(data.password.encode()) > 72:
        raise HTTPException(status_code=400, detail="Password too long")
    user = User(
        name=data.name, email=email, password_hash=hash_password(data.password)
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


@app.post("/login")
def login(data: UserLogin, session: Session = Depends(get_session)):
    email = data.email.strip().lower()
    user = session.exec(select(User).where(User.email == email)).first()
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"access_token": create_token(user.id), "token_type": "bearer"}


@app.get("/me", response_model=UserPublic)
def me(user: User = Depends(get_current_user)):
    return user


@app.post("/groups", response_model=GroupPublic)
def create_group(
    data: GroupCreate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    group = Group(name=data.name, created_by=user.id)
    session.add(group)
    session.commit()
    session.refresh(group)
    membership = Membership(user_id=user.id, group_id=group.id)
    session.add(membership)
    session.commit()
    return group


@app.get("/groups", response_model=list[GroupPublic])
def list_groups(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    return session.exec(
        select(Group)
        .join(Membership, Membership.group_id == Group.id)
        .where(Membership.user_id == user.id)
    ).all()


@app.post("/groups/{group_id}/members", response_model=UserPublic)
def add_member(
    group_id: int,
    data: MemberAdd,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    email = data.email.strip().lower()
    group = require_member(session, group_id, user.id)
    friend = session.exec(select(User).where(User.email == email)).first()
    if friend is None:
        raise HTTPException(status_code=404, detail="User not found")
    already = session.exec(
        select(Membership).where(
            Membership.group_id == group_id, Membership.user_id == friend.id
        )
    ).first()
    if already:
        raise HTTPException(status_code=400, detail="Already a member")
    membership = Membership(user_id=friend.id, group_id=group.id)
    session.add(membership)
    session.commit()
    return friend


@app.get("/groups/{group_id}/members", response_model=list[UserPublic])
def list_members(
    group_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    require_member(session, group_id, user.id)
    return session.exec(
        select(User)
        .join(Membership, Membership.user_id == User.id)
        .where(Membership.group_id == group_id)
    ).all()
