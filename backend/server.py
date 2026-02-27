from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Token inválido")

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Account(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    type: str
    balance: float = 0.0
    currency: str = "BRL"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AccountCreate(BaseModel):
    name: str
    type: str
    balance: float = 0.0
    currency: str = "BRL"

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    account_id: str
    type: str
    amount: float
    category: str
    description: Optional[str] = None
    date: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TransactionCreate(BaseModel):
    account_id: str
    type: str
    amount: float
    category: str
    description: Optional[str] = None
    date: datetime

class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    type: str
    icon: Optional[str] = None
    color: Optional[str] = None

class CategoryCreate(BaseModel):
    name: str
    type: str
    icon: Optional[str] = None
    color: Optional[str] = None

class Budget(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    category: str
    amount: float
    period: str
    spent: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BudgetCreate(BaseModel):
    category: str
    amount: float
    period: str

@api_router.post("/auth/register", response_model=dict)
async def register(user_data: UserRegister):
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    user = User(name=user_data.name, email=user_data.email)
    user_dict = user.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    default_categories = [
        {"name": "Alimentação", "type": "expense", "icon": "utensils", "color": "#ef4444"},
        {"name": "Transporte", "type": "expense", "icon": "car", "color": "#f59e0b"},
        {"name": "Moradia", "type": "expense", "icon": "home", "color": "#3b82f6"},
        {"name": "Lazer", "type": "expense", "icon": "film", "color": "#8b5cf6"},
        {"name": "Saúde", "type": "expense", "icon": "heart", "color": "#ec4899"},
        {"name": "Educação", "type": "expense", "icon": "book", "color": "#14b8a6"},
        {"name": "Salário", "type": "income", "icon": "dollar-sign", "color": "#10b981"},
        {"name": "Investimentos", "type": "income", "icon": "trending-up", "color": "#06b6d4"},
        {"name": "Freelance", "type": "income", "icon": "briefcase", "color": "#84cc16"},
    ]
    
    for cat in default_categories:
        cat_obj = Category(user_id=user.id, **cat)
        cat_dict = cat_obj.model_dump()
        await db.categories.insert_one(cat_dict)
    
    access_token = create_access_token(data={"sub": user.id})
    return {"token": access_token, "user": {"id": user.id, "name": user.name, "email": user.email}}

@api_router.post("/auth/login", response_model=dict)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user or not verify_password(user_data.password, user['password']):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    access_token = create_access_token(data={"sub": user['id']})
    return {"token": access_token, "user": {"id": user['id'], "name": user['name'], "email": user['email']}}

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**current_user)

@api_router.post("/accounts", response_model=Account)
async def create_account(account_data: AccountCreate, current_user: dict = Depends(get_current_user)):
    account = Account(user_id=current_user['id'], **account_data.model_dump())
    account_dict = account.model_dump()
    account_dict['created_at'] = account_dict['created_at'].isoformat()
    await db.accounts.insert_one(account_dict)
    return account

@api_router.get("/accounts", response_model=List[Account])
async def get_accounts(current_user: dict = Depends(get_current_user)):
    accounts = await db.accounts.find({"user_id": current_user['id']}, {"_id": 0}).to_list(1000)
    for account in accounts:
        if isinstance(account['created_at'], str):
            account['created_at'] = datetime.fromisoformat(account['created_at'])
    return accounts

@api_router.put("/accounts/{account_id}", response_model=Account)
async def update_account(account_id: str, account_data: AccountCreate, current_user: dict = Depends(get_current_user)):
    result = await db.accounts.update_one(
        {"id": account_id, "user_id": current_user['id']},
        {"$set": account_data.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Conta não encontrada")
    account = await db.accounts.find_one({"id": account_id}, {"_id": 0})
    if isinstance(account['created_at'], str):
        account['created_at'] = datetime.fromisoformat(account['created_at'])
    return Account(**account)

@api_router.delete("/accounts/{account_id}")
async def delete_account(account_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.accounts.delete_one({"id": account_id, "user_id": current_user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conta não encontrada")
    return {"message": "Conta excluída com sucesso"}

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(transaction_data: TransactionCreate, current_user: dict = Depends(get_current_user)):
    account = await db.accounts.find_one({"id": transaction_data.account_id, "user_id": current_user['id']}, {"_id": 0})
    if not account:
        raise HTTPException(status_code=404, detail="Conta não encontrada")
    
    transaction = Transaction(user_id=current_user['id'], **transaction_data.model_dump())
    transaction_dict = transaction.model_dump()
    transaction_dict['date'] = transaction_dict['date'].isoformat()
    transaction_dict['created_at'] = transaction_dict['created_at'].isoformat()
    await db.transactions.insert_one(transaction_dict)
    
    amount_change = transaction.amount if transaction.type == "income" else -transaction.amount
    await db.accounts.update_one(
        {"id": transaction_data.account_id},
        {"$inc": {"balance": amount_change}}
    )
    
    return transaction

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(current_user: dict = Depends(get_current_user), limit: int = 100):
    transactions = await db.transactions.find({"user_id": current_user['id']}, {"_id": 0}).sort("date", -1).limit(limit).to_list(limit)
    for t in transactions:
        if isinstance(t['date'], str):
            t['date'] = datetime.fromisoformat(t['date'])
        if isinstance(t['created_at'], str):
            t['created_at'] = datetime.fromisoformat(t['created_at'])
    return transactions

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str, current_user: dict = Depends(get_current_user)):
    transaction = await db.transactions.find_one({"id": transaction_id, "user_id": current_user['id']}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transação não encontrada")
    
    amount_change = -transaction['amount'] if transaction['type'] == "income" else transaction['amount']
    await db.accounts.update_one(
        {"id": transaction['account_id']},
        {"$inc": {"balance": amount_change}}
    )
    
    await db.transactions.delete_one({"id": transaction_id})
    return {"message": "Transação excluída com sucesso"}

@api_router.get("/categories", response_model=List[Category])
async def get_categories(current_user: dict = Depends(get_current_user)):
    categories = await db.categories.find({"user_id": current_user['id']}, {"_id": 0}).to_list(1000)
    return categories

@api_router.post("/categories", response_model=Category)
async def create_category(category_data: CategoryCreate, current_user: dict = Depends(get_current_user)):
    category = Category(user_id=current_user['id'], **category_data.model_dump())
    category_dict = category.model_dump()
    await db.categories.insert_one(category_dict)
    return category

@api_router.post("/budgets", response_model=Budget)
async def create_budget(budget_data: BudgetCreate, current_user: dict = Depends(get_current_user)):
    budget = Budget(user_id=current_user['id'], **budget_data.model_dump())
    budget_dict = budget.model_dump()
    budget_dict['created_at'] = budget_dict['created_at'].isoformat()
    await db.budgets.insert_one(budget_dict)
    return budget

@api_router.get("/budgets", response_model=List[Budget])
async def get_budgets(current_user: dict = Depends(get_current_user)):
    budgets = await db.budgets.find({"user_id": current_user['id']}, {"_id": 0}).to_list(1000)
    for budget in budgets:
        if isinstance(budget['created_at'], str):
            budget['created_at'] = datetime.fromisoformat(budget['created_at'])
    return budgets

@api_router.get("/dashboard/summary")
async def get_dashboard_summary(current_user: dict = Depends(get_current_user)):
    accounts = await db.accounts.find({"user_id": current_user['id']}, {"_id": 0}).to_list(1000)
    total_balance = sum(acc['balance'] for acc in accounts)
    
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    transactions = await db.transactions.find({"user_id": current_user['id']}, {"_id": 0}).to_list(10000)
    
    month_income = 0
    month_expenses = 0
    
    for t in transactions:
        t_date = datetime.fromisoformat(t['date']) if isinstance(t['date'], str) else t['date']
        if t_date >= start_of_month:
            if t['type'] == 'income':
                month_income += t['amount']
            else:
                month_expenses += t['amount']
    
    recent_transactions = sorted(transactions, key=lambda x: x['date'], reverse=True)[:5]
    for t in recent_transactions:
        if isinstance(t['date'], str):
            t['date'] = datetime.fromisoformat(t['date']).isoformat()
        if isinstance(t.get('created_at'), str):
            pass
        elif t.get('created_at'):
            t['created_at'] = t['created_at'].isoformat()
    
    return {
        "total_balance": total_balance,
        "month_income": month_income,
        "month_expenses": month_expenses,
        "accounts_count": len(accounts),
        "recent_transactions": recent_transactions
    }

@api_router.get("/reports/monthly")
async def get_monthly_report(current_user: dict = Depends(get_current_user), months: int = 6):
    now = datetime.now(timezone.utc)
    transactions = await db.transactions.find({"user_id": current_user['id']}, {"_id": 0}).to_list(10000)
    
    monthly_data = {}
    for i in range(months):
        month_date = now.replace(day=1) - timedelta(days=30 * i)
        month_key = month_date.strftime("%Y-%m")
        monthly_data[month_key] = {"income": 0, "expenses": 0, "month": month_key}
    
    for t in transactions:
        t_date = datetime.fromisoformat(t['date']) if isinstance(t['date'], str) else t['date']
        month_key = t_date.strftime("%Y-%m")
        if month_key in monthly_data:
            if t['type'] == 'income':
                monthly_data[month_key]['income'] += t['amount']
            else:
                monthly_data[month_key]['expenses'] += t['amount']
    
    return {"data": sorted(monthly_data.values(), key=lambda x: x['month'])}

@api_router.get("/reports/by-category")
async def get_category_report(current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    transactions = await db.transactions.find({"user_id": current_user['id']}, {"_id": 0}).to_list(10000)
    
    category_totals = {}
    for t in transactions:
        t_date = datetime.fromisoformat(t['date']) if isinstance(t['date'], str) else t['date']
        if t_date >= start_of_month:
            category = t['category']
            if category not in category_totals:
                category_totals[category] = {"category": category, "total": 0, "type": t['type']}
            category_totals[category]['total'] += t['amount']
    
    return {"data": list(category_totals.values())}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()