from fastapi import FastAPI, Depends, HTTPException
from sqlmodel import Session, select
from database import create_db, get_session
from models import User, UserCreate, UserLogin, UserPublic
from auth import hash_password, verify_password, create_token, get_current_user

app = FastAPI()

create_db()


@app.post("/register", response_model=UserPublic)
def register(data: UserCreate, session: Session = Depends(get_session)):
    existing = session.exec(select(User).where(User.email == data.email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    if len(data.password.encode()) > 72:
        raise HTTPException(status_code=400, detail="Password too long")
    user = User(
        name=data.name, email=data.email, password_hash=hash_password(data.password)
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


@app.post("/login")
def login(data: UserLogin, session: Session = Depends(get_session)):
    user = session.exec(select(User).where(User.email == data.email)).first()
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"access_token": create_token(user.id), "token_type": "bearer"}


@app.get("/me", response_model=UserPublic)
def me(user: User = Depends(get_current_user)):
    return user
