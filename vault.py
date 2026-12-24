import os, sqlite3
from pathlib import Path
from datetime import date, timedelta
from contextlib import contextmanager
from mcp.server.fastmcp import FastMCP

root = Path(os.getenv("AFTERBUY_DATA", Path(__file__).parent / "data"))
root.mkdir(exist_ok=True, parents=True)


@contextmanager
def db():
    c = sqlite3.connect(root / "vault.db", timeout=8)
    c.row_factory = sqlite3.Row
    try:
        with c:
            yield c
    finally:
        c.close()


def day(n=0):
    return str(date.today() + timedelta(days=n))


def init():
    with db() as c:
        c.executescript("""
  CREATE TABLE IF NOT EXISTS products(id integer primary key,name text,store text,price real,bought text,returns text,warranty text,icon text,sample integer default 0,receipt blob,kind text,source text unique);
  CREATE TABLE IF NOT EXISTS claims(id integer primary key,pid integer,category text,issue text,body text,status text,due text,engine text);
  CREATE UNIQUE INDEX IF NOT EXISTS active ON claims(pid) WHERE status!='Closed';
  CREATE TABLE IF NOT EXISTS events(id integer primary key,stamp text default CURRENT_TIMESTAMP,message text,key text unique);
  CREATE TABLE IF NOT EXISTS settings(k text primary key,v text);
  """)
        if (
            c.execute("insert or ignore into settings values('setup','1')").rowcount
            and os.getenv("DEMO", "1") == "1"
        ):
            for name, shop, price, age, ret, w, icon in [
                ("Sony WH-1000XM5", "Amazon", 24990, 11, 3, 354, "phones"),
                ("Apple Watch Series 9", "Croma", 39900, 358, None, 7, "watch"),
                ("Nike Air Max 90", "Nike", 10795, 18, 12, None, "shoe"),
                ("Canon EOS R50", "Reliance Digital", 63990, 100, None, 265, "camera"),
                ("iPad Air", "Apple", 59900, 62, None, 303, "tablet"),
            ]:
                c.execute(
                    "insert into products(name,store,price,bought,returns,warranty,icon,sample) values(?,?,?,?,?,?,?,1)",
                    (
                        name,
                        shop,
                        price,
                        day(-age),
                        ret and day(ret),
                        w and day(w),
                        icon,
                    ),
                )


def rows(sql, *args):
    with db() as c:
        return [dict(x) for x in c.execute(sql, args)]


fields = "id,name,store,price,bought,returns,warranty,icon,sample,receipt is not null as attached"
server = FastMCP("AfterBuy")


@server.tool()
def purchases() -> list[dict]:
    """List purchases with user-recorded deadlines. Prices in INR."""
    return rows(
        f"select {fields} from products order by sample, case when sample=1 then id else -id end"
    )


@server.tool()
def coverage(product_id: int) -> dict:
    """Check recorded dates only. Does not establish entitlement."""
    p = rows(f"select {fields} from products where id=?", product_id)[0]
    for k in ("returns", "warranty"):
        p[k + "_state"] = (
            "Unknown"
            if not p[k]
            else "Past recorded date"
            if p[k] < day()
            else "Within recorded window"
        )
    return p


@server.tool()
def cases() -> list[dict]:
    """Read all local claim drafts and follow-ups."""
    return rows(
        "select claims.*,name from claims join products on products.id=pid order by claims.id desc"
    )


@server.tool()
def reminders() -> list[dict]:
    """Find upcoming deadlines and open follow-ups."""
    out = []
    for p in purchases():
        for k, label in [("returns", "Return"), ("warranty", "Warranty")]:
            if p[k] and day() <= p[k] <= day(30):
                out.append(dict(pid=p["id"], name=p["name"], label=label, date=p[k]))
    for t in cases():
        if t["due"]:
            out.append(
                dict(pid=t["pid"], name=t["name"], label="Follow-up", date=t["due"])
            )
    return sorted(out, key=lambda x: x["date"])


def monitor():
    for x in reminders():
        if x["date"] <= day(7):
            with db() as c:
                c.execute(
                    "insert or ignore into events(message,key) values(?,?)",
                    (
                        f"{x['name']} · {x['label']} due {x['date']}",
                        str((x["pid"], x["label"], x["date"])),
                    ),
                )


if __name__ == "__main__":
    init()
    server.run()
