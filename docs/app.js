const $ = id => document.getElementById(id)
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('')
// Architectural illustration, with a clock tower and lit windows.
function block(x,y,w,h,color) {
  return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${color}"/>
  <path d="M-3 0H${w+3}" stroke="#c1dfb8" stroke-width="4"/>
  ${repeat(Math.floor((w-6)/15),i=>repeat(Math.floor(h/23),j=>`<rect x="${9+i*15}" y="${10+j*23}" width="7" height="13" fill="${(i+j)%5?'#174b40':'#ffdf95'}"/>`))}</g>`
}
$('city').innerHTML = `<circle cx="366" cy="105" r="85" fill="#ffda91"/>
<path fill="#276252" d="M0 200Q100 30 220 140T540 75V210H0"/>
${block(90,127,116,88,'#558e77')}${block(350,96,132,120,'#58977b')}
${block(230,52,55,147,'#99c9a4')}
<path d="M223 52L257 8 292 52" fill="#75ad91"/><circle cx="257" cy="79" r="19" fill="#fff0c4"/><path d="M257 65V79L268 84" stroke="#163c33" stroke-width="3" fill="none"/>
${block(162,138,191,80,'#8ebf99')}<path fill="#cae7bc" d="M150 140L257 94 365 140Z"/><path fill="#417e67" d="M176 134L257 102 337 134Z"/>
${repeat(6,i=>`<rect x="${173+i*32}" y="144" width="10" height="66" fill="#d2e8bf"/>`)}
${[28,63,125,373,409,490,525].map((x,i)=>`<ellipse cx="${x}" cy="175" rx="27" ry="${40+i%3*15}" fill="${i%2?'#37775a':'#78b976'}"/><path d="M${x} 210v-56m0 32l-12-15" stroke="#164f42" stroke-width="4"/>`).join('')}`
const names = ['Building A','Building B','Library','Gym','Engineering']
const labels = ['Building','Occupancy','Temperature','Energy','Alerts']
const limits = [null,150,28,120]
const units = ['','people','°C','kWh']
const time = t => String(Math.floor(t/4)).padStart(2,'0')+':'+String(t%4*15).padStart(2,'0')
const round = x => Math.round(x*10)/10
function sample(i,t){
  const h=t/4
  const peak=(hour,width)=>Math.exp(-(((h-hour)/width)**2))
  const busy=i===3 ? .55*peak(8,2)+peak(18,3) :
    .75*peak(10,2.4)+peak(14.5,2.8)+(i===2?.62:.12)*peak(19,2)
  const people=Math.round([111,88,157,133,126][i]*busy*(1+.035*Math.sin(t+i)))
  const temp=round(19+5*peak(15,4)+people*.018+(i===1?3:0))
  const energy=round([14,18,26,19,57][i]+people*.43+Math.max(0,temp-23)*4)
  const row=[names[i],people,temp,energy]
  return [...row,row.filter((v,k)=>k>0 && v>limits[k]).length]
}
let tick=57, sort=0, direction=1, visible=[]
function render(){
  tick=+$('hour').value
  $('clock').textContent=time(tick)
  const all=names.map((_,i)=>sample(i,tick))
  const total=k=>all.reduce((a,r)=>a+Math.round(r[k]*10),0)/10
  $('cards').innerHTML=[['Occupancy',total(1),'people'],['Mean temperature',round(total(2)/5),'°C'],['Interval energy',total(3),'kWh'],['Active alerts',total(4),'']].map(([label,v,u])=>`<article>${label}<b>${v} <em>${u}</em></b></article>`).join('')
  visible=all.filter(r=>[true,r[4]>0,!r[4]][$('filter').selectedIndex])
    .sort((a,b)=>direction*(sort?a[sort]-b[sort]:a[0].localeCompare(b[0])))
  $('head').innerHTML=labels.map((v,k)=>`<th><button data-sort="${k}">${v} ${sort===k?(direction===1?'↑':'↓'):'↕'}</button></th>`).join('')
  $('rows').innerHTML=visible.map(r=>`<tr><td><button data-id="${names.indexOf(r[0])}">${r[0]} ↗</button></td>
  ${[1,2,3].map(k=>`<td class="${r[k]>limits[k]?'hot':''}">${r[k]}${k===1?` / 150<i style="--n:${Math.min(100,r[k]/1.5)}%"></i>`:' '+units[k]}</td>`).join('')}
  <td><mark class="${r[4]?'hot':''}">${r[4]?r[4]+' active':'Normal'}</mark></td></tr>`).join('') || '<tr><td colspan="5">No buildings match at this time.</td></tr>'
}
$('hour').oninput=$('filter').onchange=render
$('head').onclick=e=>{
  if(!e.target.dataset.sort)return
  const k=+e.target.dataset.sort
  direction=k===sort?-direction:k?-1:1
  sort=k
  render()
}
$('rows').onclick=e=>{
  if(!e.target.dataset.id)return
  const i=+e.target.dataset.id
  $('charts').innerHTML=`<h2>${names[i]}</h2><p>Simulated day · Selected time ${time(tick)} · Dashed lines show limits</p>`+[1,2,3].map(k=>{
    const values=Array.from({length:96},(_,t)=>sample(i,t)[k])
    const max=Math.max(limits[k],...values)*1.1
    const y=v=>90-85*v/max
    return `<h3>${labels[k]} · ${values[tick]} ${units[k]}</h3>
    <svg viewBox="0 0 475 110" role="img" aria-label="Daily ${labels[k]}">
    <path d="M0 ${y(limits[k])}h475" stroke="#ce6736" stroke-dasharray="5 4"/>
    <polyline points="${values.map((v,t)=>[5*t,y(v)].join(',')).join(' ')}" fill="none" stroke="#207557" stroke-width="3"/>
    <circle cx="${tick*5}" cy="${y(values[tick])}" r="5" fill="#112e25"/>
    ${repeat(4,j=>`<text x="${120*j}" y="107" font-size="12">${time(24*j)}</text>`)}</svg>
    <p>Peak ${Math.max(...values)} ${units[k]} at ${time(values.indexOf(Math.max(...values)))} · Limit ${limits[k]} ${units[k]}</p>`
  }).join('')
  document.querySelector('dialog').showModal()
}
$('save').onclick=()=>{
  const a=document.createElement('a')
  a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(['time,building,people,temperature_c,interval_kwh,alerts',...visible.map(r=>[time(tick),...r].join(','))].join('\r\n'))
  a.download='CampusPulse-simulation-'+tick+'.csv'
  a.click()
}
render()
