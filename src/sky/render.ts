import { type Path, wrap } from './path'

const directions = ['北','东北','东','东南','南','西南','西','西北']
export function drawSky(ctx: CanvasRenderingContext2D, w: number, h: number,
  path: Path | null, heading: number, progress: number, live: boolean) {
  ctx.clearRect(0,0,w,h)
  const field = path?.field ?? 240
  const project = (az: number) => w*(.5+wrap(az-heading)/field)
  ctx.textAlign = 'center'
  ctx.font = '12px system-ui'
  for (let az=0; az<360; az+=5) {
    const x = project(az)
    if (x < -20 || x > w+20) continue
    const major = az%45===0
    ctx.fillStyle = major ? '#c7d9eb' : '#93a8c15e'
    ctx.fillRect(x,h-51,1,major ? 11 : az%15 ? 4 : 7)
    if (major) ctx.fillText(directions[az/45], x, h-20)
  }
  ctx.fillStyle = '#ff944e'
  ctx.beginPath()
  ctx.moveTo(w/2-4,h-60)
  ctx.lineTo(w/2+4,h-60)
  ctx.lineTo(w/2,h-53)
  ctx.fill()
  if (!path) return
  const { points,peak } = path
  const base = h-38-Math.round(h*.35)
  const height = (base-42)*(.7+.3*peak/90)
  function at(t: number) {
    const index = Math.min(points.length-1,Math.max(0,t)*(points.length-1))
    const a = points[Math.floor(index)], b = points[Math.ceil(index)]
    const f = index%1
    return {
      x: project(a.az+(b.az-a.az)*f),
      y: base-(a.el+(b.el-a.el)*f)/peak*height,
    }
  }
  function segment(start: number,end: number,stroke: string,width: number) {
    ctx.beginPath()
    let prev = Infinity
    for (let i=0; i<=160; i++) {
      const {x,y} = at(start+(end-start)*i/160)
      if (Math.abs(prev-x)>w/2) ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
      prev=x
    }
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
  ctx.setLineDash([4,5])
  segment(0,1,'#fff3d4be',1.3)
  ctx.setLineDash([])
  segment(0,progress,'#ff9855',1.6)
  // Both endpoints and the tape use the same azimuth projection. Never
  // infer rise/set from left/right: a pass can run either way across north.
  const endpoints = [at(0),at(1)]
  const close = Math.abs(endpoints[0].x-endpoints[1].x) < 112
  endpoints.forEach(({x,y},i) => {
    if (x<0 || x>w) return
    const labelX = Math.max(52,Math.min(w-52,x))
    const labelY = y+20+(close ? i*17 : 0)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(x,y+3)
    ctx.lineTo(x,labelY-13)
    ctx.moveTo(x,labelY+5)
    ctx.lineTo(x,h-51)
    ctx.strokeStyle = '#fff2d973'
    ctx.setLineDash([2,4])
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = '#ffb47c'
    ctx.fillRect(x-1,h-55,2,15)
    ctx.beginPath()
    ctx.arc(x,y,3,0,Math.PI*2)
    ctx.fillStyle = '#fff6dc'
    ctx.fill()
    ctx.font = '600 12px system-ui'
    ctx.lineWidth = 3
    ctx.strokeStyle = '#071422bb'
    ctx.strokeText(path.labels[i],labelX,labelY)
    ctx.fillText(path.labels[i],labelX,labelY)
    ctx.restore()
  })
  // Indicate the direction of travel independently of the moving marker.
  const tip = at(.72), tail = at(.69)
  if (Math.abs(tip.x-tail.x) < w/2) {
    ctx.save()
    ctx.translate(tip.x,tip.y)
    ctx.rotate(Math.atan2(tip.y-tail.y,tip.x-tail.x))
    ctx.beginPath()
    ctx.moveTo(-6,-4)
    ctx.lineTo(0,0)
    ctx.lineTo(-6,4)
    ctx.strokeStyle = '#ffbd85'
    ctx.stroke()
    ctx.restore()
  }
  const {x,y} = at(progress)
  for (let i=1; i<=32 && i/320<progress; i++) {
    const dot = at(progress-i/320)
    ctx.fillStyle = 'rgba(255,180,100,'+(.6*(1-i/33))+')'
    ctx.beginPath()
    ctx.arc(dot.x,dot.y,3-i/13,0,Math.PI*2)
    ctx.fill()
  }
  if (x<0 || x>w) {
    ctx.fillStyle='#ffb878'
    ctx.fillText(x<0 ? '◀ '+path.code : path.code+' ▶', x<0 ? 32 : w-32, base/2)
    return
  }
  const glow = ctx.createRadialGradient(x,y,0,x,y,32)
  glow.addColorStop(0,'#fffbe8')
  glow.addColorStop(.14,'#ffb45c')
  glow.addColorStop(.36,'#ff782c78')
  glow.addColorStop(1,'#ff873100')
  ctx.fillStyle = glow
  ctx.fillRect(x-32,y-32,64,64)
  ctx.beginPath()
  ctx.arc(x,y,4.3,0,Math.PI*2)
  ctx.fillStyle = '#fffef0'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x,y,10,0,Math.PI*2)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#ffebccaa'
  ctx.stroke()
  ctx.fillStyle = '#fff5de'
  ctx.font = '600 12px system-ui'
  ctx.shadowColor = '#001025'
  ctx.shadowBlur = 5
  ctx.fillText(path.code+(live ? ' · 实时' : ' · 预演'), Math.max(40,Math.min(w-40,x)), y-21)
  ctx.shadowBlur=0
}
