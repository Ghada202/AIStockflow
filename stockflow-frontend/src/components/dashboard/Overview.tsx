import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Package,Boxes,Wallet,AlertTriangle,ArrowDownLeft,ArrowUpRight,Users,Truck,RefreshCw,Search,ArrowRight} from 'lucide-react';
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,PieChart,Pie,Cell,CartesianGrid,Legend} from 'recharts';
import {api,errorMessage} from '../../api/client';
import {useAuth} from '../../context/Auth';
import type {RecordRow} from '../../types';
const number=(v:unknown)=>v==null?'—':Number(v).toLocaleString('en-TN');
const money=(v:unknown)=>v==null?'—':Number(v).toLocaleString('en-TN',{minimumFractionDigits:3,maximumFractionDigits:3})+' TND';
const list=(v:any):RecordRow[]=>Array.isArray(v)?v:Array.isArray(v?.content)?v.content:[];
export default function Overview({mode}:{mode:'admin'|'manager'|'employee'}){
    const {user}=useAuth(); const employee=mode==='employee'; const [data,D]=useState<Record<string,any>>({}); const [errors,E]=useState<string[]>([]); const [busy,B]=useState(true); const [revision,R]=useState(0); const [search,S]=useState('');
    useEffect(()=>{let live=true; B(true); E([]); D({}); const endpoints=[['products','/products/active'],['movements','/movements?page=0&size=6'],...(!employee?[['stats','/dashboard'],['alerts','/notifications/unresolved']]:[]),...(mode==='admin'?[['users','/users']]:[])]; Promise.allSettled(endpoints.map(async ([key,url])=>[key,(await api.get(url)).data])).then(results=>{if(!live)return;const next:Record<string,any>={};const failures:string[]=[];results.forEach((r,i)=>{if(r.status==='fulfilled')next[r.value[0]]=r.value[1];else failures.push(endpoints[i][0]+': '+errorMessage(r.reason))});D(next);E(failures);B(false)});return()=>{live=false}},[mode,revision]);
    const d=data.stats||{};const products=list(data.products);const movements=list(data.movements);const alerts=list(data.alerts);const users=list(data.users);
    const cards: [string, unknown, typeof Package][]=employee?[['Active products',data.products?products.length:null,Package],['Available products',data.products?products.filter(p=>Number(p.quantity)>0).length:null,Boxes],['Units in inventory',data.products?products.reduce((a,p)=>a+Number(p.quantity),0):null,Package]]:mode==='admin'?[['Inventory value',money(d.totalStockValue),Wallet],['Active products',d.totalProducts,Package],['Units in stock',d.totalUnits,Boxes],['Active users',data.users?users.filter(u=>u.active).length:null,Users],['Suppliers',d.totalSuppliers,Truck],['Open alerts',d.unresolvedNotifications,AlertTriangle]]:[['Entries today',d.todayEntries,ArrowDownLeft],['Exits today',d.todayExits,ArrowUpRight],['Low stock',d.lowStockProducts,AlertTriangle],['Out of stock',d.outOfStockProducts,Package],['Inventory value',money(d.totalStockValue),Wallet],['Open alerts',d.unresolvedNotifications,AlertTriangle]];
    const quick=employee?[['Stock movements','/movements'],['Browse inventory','/products'],['My profile','/profile']]:mode==='admin'?[['Manage users','/users'],['Manage products','/products'],['Review alerts','/notifications']]:[['Record movement','/movements'],['Manage suppliers','/suppliers'],['Review alerts','/notifications']];
    const shown=products.filter(p=>`${p.name} ${p.sku}`.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>employee?0:Number(a.quantity)-Number(b.quantity)).slice(0,10);
    return <div className={`dashboard-v3 role-${mode}`}><section className="hero"><div><span className="eyebrow">STOCKFLOW / {mode.toUpperCase()} WORKSPACE</span><h1>{mode==='admin'?'Business overview':mode==='manager'?'Inventory operations':'Your stock workspace'}</h1><p>Welcome, {user?.fullName}. {employee?'Find products and record stock movements.':mode==='manager'?'Monitor stock and prioritize replenishment.':'Monitor inventory and manage your team.'}</p></div><button className="hero-refresh" disabled={busy} onClick={()=>R(x=>x+1)}><RefreshCw size={16}/> {busy?'Loading…':'Refresh data'}</button></section>
        {errors.length>0&&<div className="error" role="alert">{errors.map(e=><div key={e}>{e}</div>)}</div>}
        <div className="quick-grid">{quick.map(([label,path])=><Link key={path} to={path}>{label}<ArrowRight size={17}/></Link>)}</div>
        <div className="metric-grid">{cards.map(([label,value,Icon])=>{const MetricIcon=Icon;return <div className="panel metric" key={String(label)}><span className="metric-icon"><MetricIcon size={20}/></span><p>{String(label)}</p><strong>{busy?<span className="skeleton"/>:typeof value==='string'?value:number(value)}</strong></div>})}</div>
        {!employee&&data.stats&&<div className="charts"><section className="panel manager-original-health"><h2>Stock health</h2><p>Active products by availability</p><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={[{name:'Healthy',value:Math.max(0,Number(d.availableProducts)-Number(d.lowStockProducts))},{name:'Low stock',value:d.lowStockProducts},{name:'Out of stock',value:d.outOfStockProducts}]} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90}>{['#14b8a6','#f59e0b','#ef4444'].map(c=><Cell key={c} fill={c}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="legend">Healthy · Low stock · Out of stock</div></section><section className="panel"><h2>Today's stock flow</h2><p>Units received and issued</p><ResponsiveContainer width="100%" height={245}><BarChart data={[{name:'Entries',units:d.todayEntries},{name:'Exits',units:d.todayExits}]}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name"/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="units" radius={[6,6,0,0]}><Cell fill="#059669"/><Cell fill="#f97316"/></Bar></BarChart></ResponsiveContainer></section></div>}
        {data.products && <div className="charts role-extra-charts">
            <section className="panel">
                <h2>Inventory availability</h2>
                <p>Active products by stock status</p>
                {products.length ? <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                        <Pie data={[
                            {name:'Healthy',value:products.filter(p=>Number(p.quantity)>Number(p.minStock)).length},
                            {name:'Low stock',value:products.filter(p=>Number(p.quantity)>0 && Number(p.quantity)<=Number(p.minStock)).length},
                            {name:'Out of stock',value:products.filter(p=>Number(p.quantity)===0).length}
                        ]} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82}>
                            <Cell fill="#10b981"/><Cell fill="#f59e0b"/><Cell fill="#f43f5e"/>
                        </Pie><Tooltip/><Legend/>
                    </PieChart>
                </ResponsiveContainer> : <p>No active products.</p>}
            </section>
            <section className="panel">
                <h2>{employee?'Most available products':'Top inventory quantities'}</h2>
                <p>Five products with the highest current quantities</p>
                {products.length ? <ResponsiveContainer width="100%" height={250}>
                    <BarChart layout="vertical" data={[...products].sort((a,b)=>Number(b.quantity)-Number(a.quantity)).slice(0,5).map(p=>({name:String(p.name),units:Number(p.quantity)}))} margin={{left:12,right:15}}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="name" width={100}/><Tooltip/>
                        <Bar dataKey="units" name="Units" radius={[0,6,6,0]}>{['#2563eb','#06b6d4','#8b5cf6','#10b981','#f59e0b'].map(c=><Cell key={c} fill={c}/>)}</Bar>
                    </BarChart>
                </ResponsiveContainer> : <p>No active products.</p>}
            </section>
        </div>}
        <section className="panel"><div className="page-head"><h2>{employee?'Inventory lookup':'Inventory watchlist'}</h2><Link to="/products">All products →</Link></div><label className="searchbox"><Search size={18}/><input aria-label="Search products" placeholder="Search name or SKU" value={search} onChange={e=>S(e.target.value)}/></label><div className="table-wrap"><table><thead><tr><th>SKU</th><th>Product</th><th>Quantity</th><th>Status</th></tr></thead><tbody>{shown.map(p=>{const q=Number(p.quantity);const status=q===0?'Out of stock':q<=Number(p.minStock)?'Low stock':'In stock';return <tr key={p.id}><td>{String(p.sku)}</td><td>{String(p.name)}</td><td>{q}</td><td><span className={'stock-badge '+(q===0?'critical':status==='Low stock'?'warning':'healthy')}>{status}</span></td></tr>})}</tbody></table>{!shown.length&&<p>{busy?'Loading…':data.products?'No matching products.':'Inventory unavailable.'}</p>}</div></section>
        <div className={employee?'':'charts'}><section className="panel"><div className="page-head"><h2>Recent movements</h2><Link to="/movements">History →</Link></div>{movements.map(m=><div className="activity" key={m.id}><span className="metric-icon">{m.type==='IN'?<ArrowDownLeft size={18}/>:<ArrowUpRight size={18}/>}</span><div><strong>{String(m.productName)}</strong><small>{String(m.type)} · {String(m.quantity)} units</small></div><small>{m.createdAt?new Date(String(m.createdAt)).toLocaleDateString():''}</small></div>)}{!movements.length&&<p>{busy?'Loading…':data.movements?'No movements yet.':'History unavailable.'}</p>}</section>{!employee&&<section className="panel"><div className="page-head"><h2>Open stock alerts</h2><Link to="/notifications">All alerts →</Link></div>{alerts.slice(0,6).map(a=><div className="activity" key={a.id}><AlertTriangle size={19}/><div><strong>{String(a.productName)}</strong><small>{String(a.message)}</small></div></div>)}{!alerts.length&&<p>{busy?'Loading…':data.alerts?'No open alerts.':'Alerts unavailable.'}</p>}</section>}</div></div>
}
