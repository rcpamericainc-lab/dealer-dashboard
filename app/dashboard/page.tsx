'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import {
LineChart,
Line,
XAxis,
YAxis,
Tooltip,
ResponsiveContainer,
BarChart,
Bar,
PieChart,
Pie,
Cell
} from 'recharts'

const supabase = createClient(
'https://qvqgrlxjovapkuqxlthr.supabase.co',
'YOUR_ANON_KEY'
)

type Analytics = {
month: string
revenue: number
created_at: string
location_id: string
}

type Product = {
product_name: string
total: number
}

type Store = {
id: string
name: string
}

type StoreSpend = {
name: string
revenue: number
}

export default function Dashboard(){

const [analytics,setAnalytics] = useState<Analytics[]>([])
const [products,setProducts] = useState<Product[]>([])
const [stores,setStores] = useState<Store[]>([])
const [selectedStore,setSelectedStore] = useState<string>('all')
const [dateRange,setDateRange] = useState<'1m' | '3m' | '12m'>('1m')

const [monthSpend,setMonthSpend] = useState(0)
const [threeMonthSpend,setThreeMonthSpend] = useState(0)
const [twelveMonthSpend,setTwelveMonthSpend] = useState(0)
const [yearSpend,setYearSpend] = useState(0)

const [topProduct,setTopProduct] = useState<Product | null>(null)

const [storeRanking,setStoreRanking] = useState<StoreSpend[]>([])
const [rankingRange,setRankingRange] = useState<'monthly' | 'yearly'>('monthly')

const productImages:any = {
"Power Kleen":"/products/powerkleen.png",
"Radiance":"/products/radiance.png",
"Sunshine":"/products/sunshine.png"
}

async function loadAnalytics(){

let query = supabase
.from('analytics')
.select('*')

if(selectedStore !== 'all'){
query = query.eq('location_id', selectedStore)
}

const { data } = await query

if(data){

setAnalytics(data)

const now = new Date()

let m = 0
let m3 = 0
let m12 = 0
let year = 0

data.forEach((row)=>{

const d = new Date(row.created_at)

const diffMonths =
(now.getFullYear() - d.getFullYear()) * 12 +
(now.getMonth() - d.getMonth())

if(diffMonths === 0) m += row.revenue
if(diffMonths <= 3) m3 += row.revenue
if(diffMonths <= 12) m12 += row.revenue

if(d.getFullYear() === now.getFullYear()){
year += row.revenue
}

})

setMonthSpend(m)
setThreeMonthSpend(m3)
setTwelveMonthSpend(m12)
setYearSpend(year)

}

}

async function loadProducts(){

const { data } = await supabase
.from('order_items')
.select('product_name,total')

if(data){

setProducts(data)

let totals:any = {}

data.forEach((item)=>{

if(!totals[item.product_name]) totals[item.product_name] = 0
totals[item.product_name] += item.total

})

let top:any = null

Object.keys(totals).forEach((name)=>{

if(!top || totals[name] > top.total){
top = {product_name:name,total:totals[name]}
}

})

setTopProduct(top)

}

}

async function loadStores(){

const { data } = await supabase
.from('locations')
.select('*')

if(data) setStores(data as Store[])

}

async function loadStoreRanking(){

const { data } = await supabase
.from('analytics')
.select('*')

if(!data) return

let totals:any = {}

const now = new Date()

data.forEach((row)=>{

const d = new Date(row.created_at)

let include = false

if(rankingRange === 'monthly'){
include =
d.getMonth() === now.getMonth() &&
d.getFullYear() === now.getFullYear()
}

if(rankingRange === 'yearly'){
include = d.getFullYear() === now.getFullYear()
}

if(!include) return

if(!totals[row.location_id]) totals[row.location_id] = 0
totals[row.location_id] += row.revenue

})

let results:StoreSpend[] = []

Object.keys(totals).forEach((id)=>{

const store = stores.find(s=>s.id === id)

if(store){
results.push({
name:store.name,
revenue:totals[id]
})
}

})

results.sort((a,b)=>b.revenue - a.revenue)

setStoreRanking(results)

}

useEffect(()=>{

loadAnalytics()
loadProducts()
loadStores()

const interval = setInterval(()=>{

loadAnalytics()
loadProducts()

},30000)

return ()=>clearInterval(interval)

},[selectedStore,dateRange])

useEffect(()=>{

loadStoreRanking()

},[rankingRange,stores])

return(

<div style={{padding:'40px',fontFamily:'sans-serif'}}>

<h1 style={{fontSize:'32px',fontWeight:'bold'}}>
Dealer Analytics
</h1>

<h2 style={{fontStyle:'italic',marginBottom:'20px'}}>
Dealership Group
</h2>

<div style={{marginBottom:'20px'}}>

<label style={{marginRight:'10px'}}>Select Store:</label>

<select
value={selectedStore}
onChange={(e)=>setSelectedStore(e.target.value)}
>

<option value="all">All Stores</option>

{stores.map((store)=>(
<option key={store.id} value={store.id}>
{store.name}
</option>
))}

</select>

</div>

<div style={{marginBottom:'30px'}}>

<label style={{marginRight:'10px'}}>Date Range:</label>

<select
value={dateRange}
onChange={(e)=>setDateRange(e.target.value as '1m' | '3m' | '12m')}
>

<option value="1m">This Month</option>
<option value="3m">Last 3 Months</option>
<option value="12m">Last 12 Months</option>

</select>

</div>

<div style={{
display:'grid',
gridTemplateColumns:'repeat(4,1fr)',
gap:'20px',
marginBottom:'40px'
}}>

<div style={{background:'#f3f4f6',padding:'20px',borderRadius:'10px'}}>
<h4>This Month</h4>
<h2>${monthSpend.toLocaleString()}</h2>
</div>

<div style={{background:'#f3f4f6',padding:'20px',borderRadius:'10px'}}>
<h4>Last 3 Months</h4>
<h2>${threeMonthSpend.toLocaleString()}</h2>
</div>

<div style={{background:'#f3f4f6',padding:'20px',borderRadius:'10px'}}>
<h4>Last 12 Months</h4>
<h2>${twelveMonthSpend.toLocaleString()}</h2>
</div>

<div style={{background:'#f3f4f6',padding:'20px',borderRadius:'10px'}}>
<h4>Total This Year</h4>
<h2>${yearSpend.toLocaleString()}</h2>
</div>

</div>

{topProduct && (

<div style={{
background:'#f9fafb',
padding:'25px',
borderRadius:'12px',
marginBottom:'40px',
display:'flex',
alignItems:'center',
gap:'20px'
}}>

<img
src={productImages[topProduct.product_name] || '/products/default.png'}
style={{width:'80px'}}
/>

<div>

<h3>Top Product</h3>

<h2>{topProduct.product_name}</h2>

<p>${topProduct.total.toLocaleString()} spent</p>

</div>

</div>

)}

<h3>Monthly Spend</h3>

<ResponsiveContainer width="100%" height={300}>
<LineChart data={analytics}>
<XAxis dataKey="month"/>
<YAxis/>
<Tooltip/>
<Line type="monotone" dataKey="revenue" stroke="#2563eb"/>
</LineChart>
</ResponsiveContainer>

<h3 style={{marginTop:'40px'}}>Top Products</h3>

<ResponsiveContainer width="100%" height={300}>
<BarChart data={products}>
<XAxis dataKey="product_name"/>
<YAxis/>
<Tooltip/>
<Bar dataKey="total" fill="#10b981"/>
</BarChart>
</ResponsiveContainer>

<h3 style={{marginTop:'40px'}}>Product Spend Breakdown</h3>

<ResponsiveContainer width="100%" height={300}>
<PieChart>
<Pie data={products} dataKey="total" nameKey="product_name" outerRadius={120}>
{products.map((entry,index)=>(
<Cell key={index} fill="#6366f1"/>
))}
</Pie>
</PieChart>
</ResponsiveContainer>

<h3 style={{marginTop:'40px'}}>Dealership Performance Comparison</h3>

<ResponsiveContainer width="100%" height={300}>
<BarChart data={storeRanking}>
<XAxis dataKey="name"/>
<YAxis/>
<Tooltip/>
<Bar dataKey="revenue" fill="#2563eb"/>
</BarChart>
</ResponsiveContainer>

<h3 style={{marginTop:'40px'}}>Highest Purchasing Stores</h3>

<div style={{marginBottom:'10px'}}>

<button
onClick={()=>setRankingRange('monthly')}
style={{marginRight:'10px'}}
>
Monthly
</button>

<button
onClick={()=>setRankingRange('yearly')}
>
Yearly
</button>

</div>

<ul>

{storeRanking.map((store,index)=>(
<li key={index}>
{store.name} — ${store.revenue.toLocaleString()}
</li>
))}

</ul>

</div>

)

}