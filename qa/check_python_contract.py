import sys,json
import subprocess
import tempfile
from pathlib import Path
from datetime import date, timedelta
if len(sys.argv) != 3:
    raise SystemExit("Usage: python check_python_contract.py <stockflow-ai directory> <backend directory>")
sys.path.insert(0,str(Path(sys.argv[1]).resolve()))
source = Path(sys.argv[2]).resolve() / "src" / "main" / "java" / "com" / "stockflow" / "ai"
from app.forecast import run_forecast
from app.schemas import ForecastRequest
asof=date(2026,12,17)
products=[]
for pid,num,kind,stock,minimum in [(1,42,"constant",30,10),(2,90,"weekday",140,25),(3,8,"constant",10,2),(4,0,"none",0,5),(5,90,"sparse",100,5),(6,28,"constant",50,10),(7,90,"zero",4,10)]:
    first=asof-timedelta(days=num if kind!="zero" else 120)
    daily=[]
    for i in range(num):
        d=asof-timedelta(days=num-i)
        q=3 if kind=="constant" else (4+d.weekday()*3 if kind=="weekday" else (i%13+1 if kind=="sparse" and i%13==0 else 0))
        if q: daily.append(dict(date=str(d),quantity=q))
    products.append(dict(product_id=pid,on_hand=stock,minimum_stock=minimum,first_sale_date=str(first) if num else None,daily_sales=daily))
def val(v):
    if v is None:return "null"
    if isinstance(v,str):return json.dumps(v)
    if isinstance(v,float):return str(v)+"d"
    return str(v)
def listof(vals):return "List.of("+",".join(vals)+")"
def inputrow(p):
    return "new AiProductInput("+",".join([str(p["product_id"])+"L",str(p["on_hand"]),str(p["minimum_stock"]),val(p["first_sale_date"]),listof("new DailySale("+val(d["date"])+","+str(d["quantity"])+"L)" for d in p["daily_sales"])])+")"
def series(s):return listof("new DayPoint("+val(d["date"])+","+val(d["quantity"])+")" for d in s)
def resultrow(r):
    return "new AiProductResult("+",".join([str(r["product_id"])+"L",val(r["on_hand"]),val(r["minimum_stock"]),val(r["history_days"]),val(r["nonzero_days"]),"Model."+r["model"] if r["model"] else "null",val(r["expected_demand"]),val(r["projected_stock"]),val(r["estimated_stockout_date"]),str(r["suggested_reorder"])+"L" if r["suggested_reorder"] is not None else "null",val(r["validation_mae_daily"]),val(r["validation_mae_weekly"]),val(r["validation_folds"]),"Risk."+r["risk"],series(r["history"]),series(r["forecast"])])+")"
code=["import com.stockflow.ai.dto.ForecastContracts.*;", "import com.stockflow.ai.service.ForecastResponseAssembler;", "import java.util.List;", "public class ActualPythonContract { public static void main(String[] args) {"]
for h in [7,30,90]:
    req=ForecastRequest.model_validate(dict(warehouse_id=1,as_of_date=str(asof),horizon_days=h,products=products))
    raw=run_forecast(req).model_dump(mode="json")
    for p,r in zip(products,raw["results"]):
        code.append("ForecastResponseAssembler.validateBatch(new AiRequest(1L,"+val(str(asof))+","+str(h)+","+listof([inputrow(p)])+"), new AiResponse(1L,"+val(str(asof))+","+str(h)+",\"7.1.0\","+listof([resultrow(r)])+"));")
code.append('System.out.println("PASS: 21 actual V7.1 Python results accepted by Java validator."); }}')
with tempfile.TemporaryDirectory() as tmp:
    target = Path(tmp)
    fixture = target / "ActualPythonContract.java"
    fixture.write_text("\n".join(code), encoding="utf-8")
    subprocess.run([
        "java", "-m", "jdk.compiler/com.sun.tools.javac.Main",
        "-encoding", "UTF-8", "-d", str(target),
        str(source / "dto" / "ForecastContracts.java"),
        str(source / "service" / "ForecastResponseAssembler.java"),
        str(fixture),
    ], check=True)
    subprocess.run(["java", "-cp", str(target), "ActualPythonContract"], check=True)
