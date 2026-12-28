import { type Path, wrap } from './path'

const directions = ['北','东北','东','东南','南','西南','西','西北']
interface SkyFrame {
  w: number
  h: number
  base: number
  path: Path | null
  heading: number
  progress: number
  live: boolean
  phase: number
}

export function drawSky(ctx: CanvasRenderingContext2D, frame: SkyFrame) {
  const { w, h, base, path, heading, progress, live, phase } = frame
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
    if (major) {
      ctx.lineWidth = 3
      ctx.strokeStyle = '#06111cd9'
      ctx.strokeText(directions[az/45],x,h-20)
      ctx.fillText(directions[az/45],x,h-20)
    }
  }
  ctx.fillStyle = path?.accent ?? '#ffbf78'
  ctx.beginPath()
  ctx.moveTo(w/2-4,h-60)
  ctx.lineTo(w/2+4,h-60)
  ctx.lineTo(w/2,h-53)
  ctx.fill()
  if (!path) return
  const { points, peak, accent } = path
  const seam = w*180/field
  const height = base*(.51+.11*peak/90)
  function at(t: number) {
    const index = Math.min(points.length-1,Math.max(0,t)*(points.length-1))
    const a = points[Math.floor(index)], b = points[Math.ceil(index)]
    const f = index%1
    return {
      x: project(a.az+(b.az-a.az)*f),
      y: base-(a.el+(b.el-a.el)*f)/peak*height,
    }
  }
  function trace(end: number) {
    ctx.beginPath()
    let prev = Infinity
    // Split only across the projection seam. Near zenith a real segment
    // can traverse more than half the viewport in a single sample.
    const steps = points.length-1
    for (let i=0; i<=Math.ceil(end*steps); i++) {
      const {x,y} = at(Math.min(end,i/steps))
      if (Math.abs(prev-x)>seam) ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
      prev=x
    }
  }
  function stroke(color: string, width: number) {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  // Keep the full track visible between pulses, including during the loop reset.
  trace(1)
  stroke(accent+'65',1.2)
  ctx.setLineDash([7,8])
  ctx.lineDashOffset = -(phase/80)%15
  stroke('#fff3d4d9',1.45)
  ctx.lineDashOffset = 0
  ctx.setLineDash([])
  const opacity = live ? 1 : Math.min(1, progress*30, (1-progress)*30)
  ctx.globalAlpha = opacity
  trace(progress)
  stroke(accent+'32',7)
  stroke(accent,2)
  ctx.globalAlpha = 1
  // Both endpoints and the tape use the same azimuth projection. Never
  // infer rise/set from left/right: a pass can run either way across north.
  const endpoints = [at(0),at(1)]
  const labelXs = endpoints.map(({x}) => Math.max(52,Math.min(w-52,x)))
  const close = Math.abs(labelXs[0]-labelXs[1]) < 112
  endpoints.forEach(({x,y},i) => {
    if (x<0 || x>w) return
    const labelX = labelXs[i]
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
    ctx.fillStyle = accent
    ctx.fillRect(x-1,h-55,2,15)
    ctx.beginPath()
    ctx.arc(x,y,6,0,Math.PI*2)
    ctx.setLineDash([])
    ctx.strokeStyle = accent
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x,y,2.5,0,Math.PI*2)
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
  if (Math.abs(tip.x-tail.x) < seam) {
    ctx.save()
    ctx.translate(tip.x,tip.y)
    ctx.rotate(Math.atan2(tip.y-tail.y,tip.x-tail.x))
    ctx.beginPath()
    ctx.moveTo(-6,-4)
    ctx.lineTo(0,0)
    ctx.lineTo(-6,4)
    ctx.strokeStyle = accent
    ctx.stroke()
    ctx.restore()
  }
  ctx.save()
  const {x,y} = at(progress)
  for (let i=1; i<=32 && i/320<progress; i++) {
    const dot = at(progress-i/320)
    ctx.globalAlpha = opacity*.6*(1-i/33)
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(dot.x,dot.y,3-i/13,0,Math.PI*2)
    ctx.fill()
  }
  ctx.globalAlpha = opacity
  if (x<0 || x>w) {
    ctx.fillStyle = accent
    ctx.fillText(x<0 ? '◀ '+path.code : path.code+' ▶', x<0 ? 32 : w-32, base/2)
    ctx.restore()
    return
  }
  const glow = ctx.createRadialGradient(x,y,0,x,y,32)
  glow.addColorStop(0,'#fffbe8')
  glow.addColorStop(.14,accent)
  glow.addColorStop(.36,accent+'78')
  glow.addColorStop(1,accent+'00')
  ctx.fillStyle = glow
  ctx.fillRect(x-32,y-32,64,64)
  ctx.beginPath()
  ctx.arc(x,y,4.3,0,Math.PI*2)
  ctx.fillStyle = '#fffef0'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x,y,12+2*Math.sin(phase/510),0,Math.PI*2)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#ffebccaa'
  ctx.stroke()
  ctx.restore()
  return { x,y,opacity }
}
