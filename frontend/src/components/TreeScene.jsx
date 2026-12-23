import {useState} from 'react'
import {Rotate3D} from 'lucide-react'

// Binary search tree in world coordinates, projected with a rotating camera.
const nodes = [
  [8,0,-76,0], [4,-74,-5,24], [12,74,-5,-24],
  [2,-128,68,-12], [6,-40,68,58], [10,40,68,-58], [14,128,68,12]
]

export default function TreeScene(){
  const [angle,setAngle] = useState(-12)
  const yaw = angle*Math.PI/180
  const points = nodes.map(([value,x,y,z],i)=>{
    const depth = z*Math.cos(yaw)-x*Math.sin(yaw)
    const scale = 550/(550-depth)
    return {value,i,x:(x*Math.cos(yaw)+z*Math.sin(yaw))*scale,
      y:(y+depth*.18)*scale,r:(i===0?29:21)*scale,depth}
  })
  return <div className="tree-scene">
    <svg viewBox="-195 -120 390 250" role="img" aria-label="3D binary search tree rooted at eight">
      <defs>
        {['#54ebda','#8585ff'].map((color,i)=>
          <radialGradient id={'orb'+i} key={color} cx="34%" cy="20%" r="82%">
            <stop stopColor="white"/><stop offset=".27" stopColor={color}/>
            <stop offset=".85" stopColor={i?'#4423be':'#087c94'}/><stop offset="1" stopColor={color}/>
          </radialGradient>)}
      </defs>
      {[110,145,180].map(r=><ellipse key={r} rx={r} ry={r*.21} cy="83" fill="none" stroke="#979fff" opacity=".25"/>)}
      {points.slice(1).map(p=>{
        const parent=points[Math.floor((p.i-1)/2)]
        return <line key={p.i} x1={parent.x} y1={parent.y} x2={p.x} y2={p.y} stroke="#aaaaff" strokeWidth="2.5"/>
      })}
      {[...points].sort((a,b)=>a.depth-b.depth).map(p=>
        <g key={p.i} transform={`translate(${p.x} ${p.y})`}>
          <circle r={p.r} fill={p.i?'url(#orb1)':'url(#orb0)'} stroke="#ffffff80"/>
          <text textAnchor="middle" y={p.r*.29} fontSize={p.r*.78} fontWeight="700" fill={p.i?'white':'#092747'}>{p.value}</text>
        </g>)}
    </svg>
    <label><Rotate3D size={15}/> Rotate tree
      <input type="range" min="-180" max="180" value={angle} onChange={e=>setAngle(Number(e.target.value))}/>
    </label>
  </div>
}
