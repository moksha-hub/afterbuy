import asyncio, sqlite3, io, os, secrets, logging
from contextlib import asynccontextmanager
from datetime import date
from typing import Literal
from fastapi import FastAPI, HTTPException, UploadFile, Depends
from fastapi.responses import Response, JSONResponse
from fastapi.security import HTTPBasic
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, Field
from pypdf import PdfReader
from vault import db, rows, init, monitor, day, purchases, cases, reminders, root
import agents, gmail


async def worker():
    while True:
        try:
            await asyncio.to_thread(monitor)
        except Exception:
            logging.exception("Monitor failed")
        await asyncio.sleep(60)


@asynccontextmanager
async def lifespan(app):
    init()
    task = asyncio.create_task(worker())
    yield
    task.cancel()


app = FastAPI(title="AfterBuy", lifespan=lifespan)
basic = HTTPBasic(auto_error=False)


@app.middleware("http")
async def guard(request, call_next):
    pw = os.getenv("AFTERBUY_PASSWORD")
    if pw:
        auth = await basic(request)
        if not auth or not secrets.compare_digest(auth.password.encode(), pw.encode()):
            return Response(status_code=401, headers={"WWW-Authenticate": "Basic"})
    if request.method != "GET" and request.headers.get("X-AfterBuy") != "1":
        return Response(status_code=403)
    try:
        r = await call_next(request)
    except sqlite3.IntegrityError:
        return JSONResponse(
            {"detail": "Already imported or an active claim exists."}, 409
        )
    except Exception:
        logging.exception("Request failed")
        return JSONResponse(
            {
                "detail": "Could not complete this step. Check the file or integration settings and retry."
            },
            502,
        )
    r.headers["Cache-Control"] = "no-store"
    return r


app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
api = "/api/v1"


@app.get(api + "/state")
def state():
    return dict(
        products=purchases(),
        claims=cases(),
        dates=reminders(),
        events=rows("select * from events order by id desc limit 40"),
        ai=bool(agents.key),
        gmail=gmail.token.exists(),
        today=day(),
    )


@app.get(api + "/products")
def products():
    return purchases()


@app.get(api + "/claims")
def claims():
    return cases()


@app.get(api + "/gmail")
def inbox():
    return gmail.receipts()


@app.get(api + "/gmail/{mid}")
async def read(mid: str):
    if not mid.isalnum():
        raise HTTPException(400)
    return await agents.intake(await asyncio.to_thread(gmail.receipts, mid))


async def filedata(file):
    data = await file.read(5000001)
    if len(data) > 5000000:
        raise HTTPException(413, "Maximum file size is 5 MB.")
    return data


@app.post(api + "/extract")
async def extract(file: UploadFile):
    data = await filedata(file)
    if data.startswith(b"%PDF"):
        pdf = PdfReader(io.BytesIO(data))
        text = " ".join(
            pdf.pages[i].extract_text() for i in range(min(len(pdf.pages), 5))
        )
    else:
        text = data.decode("utf8", errors="replace")
    return await agents.intake(text)


class Product(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    store: str = Field(min_length=1, max_length=100)
    price: float = Field(ge=0, lt=1e10)
    bought: date
    returns: date | None = None
    warranty: date | None = None
    source: str | None = None


@app.post(api + "/products")
def create(p: Product):
    if (
        not p.name.strip()
        or not p.store.strip()
        or p.bought > date.today()
        or any(d and d < p.bought for d in (p.returns, p.warranty))
    ):
        raise HTTPException(422, "Check purchase details and deadline dates.")
    with db() as c:
        id = c.execute(
            "insert into products(name,store,price,bought,returns,warranty,source,icon) values(?,?,?,?,?,?,?,'box')",
            tuple(p.model_dump(mode="json").values()),
        ).lastrowid
        c.execute("insert into events(message) values(?)", ("Added " + p.name,))
    monitor()
    return dict(id=id)


@app.post(api + "/products/{pid}/receipt")
async def attach(pid: int, file: UploadFile):
    data = await filedata(file)
    with db() as c:
        if not c.execute(
            "update products set receipt=?,kind=? where id=?",
            (data, "pdf" if data.startswith(b"%PDF") else "txt", pid),
        ).rowcount:
            raise HTTPException(404)
    return {}


@app.get(api + "/products/{pid}/receipt")
def receipt(pid: int):
    r = rows("select receipt,kind from products where id=?", pid)
    if not r or not r[0]["receipt"]:
        raise HTTPException(404)
    return Response(
        r[0]["receipt"],
        media_type="application/octet-stream",
        headers={"Content-Disposition": "attachment; filename=receipt." + r[0]["kind"]},
    )


class Request(BaseModel):
    issue: str = Field(min_length=1, max_length=1600)
    category: Literal["Auto", "Return", "Warranty"] = "Auto"


@app.post(api + "/ask")
async def ask(q: Request):
    t, a = await agents.ask(q.issue)
    return dict(tool=t, answer=a)


@app.post(api + "/products/{pid}/claims")
async def draft(pid: int, q: Request):
    if not rows("select id from products where id=?", pid):
        raise HTTPException(404)
    category, body, engine = await agents.resolve(pid, q.issue, q.category)
    with db() as c:
        id = c.execute(
            "insert into claims(pid,category,issue,body,status,engine) values(?,?,?,?,'Review',?)",
            (pid, category, q.issue, body, engine),
        ).lastrowid
        c.execute(
            "insert into events(message) values(?)",
            (f"Claim #{id} prepared · " + engine,),
        )
    return dict(id=id)


class Action(BaseModel):
    action: Literal["approve", "sent", "close", "snooze"]
    body: str = Field(default="", max_length=5000)


@app.post(api + "/claims/{id}")
def transition(id: int, a: Action):
    with db() as c:
        c.execute("BEGIN IMMEDIATE")
        t = c.execute("select * from claims where id=?", (id,)).fetchone()
        if not t:
            raise HTTPException(404)
        target = {
            "Review": {"approve": "Approved"},
            "Approved": {"sent": "Waiting"},
            "Waiting": {"snooze": "Waiting"},
        }.get(t["status"], {}).get(a.action)
        if a.action == "close" and t["status"] != "Closed":
            target = "Closed"
        if not target or (a.action == "approve" and not a.body.strip()):
            raise HTTPException(409, "Invalid claim transition or empty draft.")
        c.execute(
            "update claims set status=?,body=?,due=? where id=?",
            (
                target,
                a.body if a.action == "approve" else t["body"],
                day(3) if target == "Waiting" else None,
                id,
            ),
        )
        c.execute("insert into events(message) values(?)", (f"Claim #{id} · {target}",))
    return {}


@app.delete(api + "/samples")
def clear():
    with db() as c:
        c.execute(
            "delete from claims where pid in (select id from products where sample=1)"
        )
        c.execute("delete from products where sample=1")
    return {}


app.mount(
    "/",
    StaticFiles(directory=os.path.join(os.path.dirname(__file__), "static"), html=True),
)
