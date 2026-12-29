interface Point { x: number; y: number }

export const duration = 1700

export function drawSignal(ctx: CanvasRenderingContext2D, elapsed: number,
  from: Point, to: Point | undefined, accent: string, compact: boolean) {
  function ripple(at: Point, t: number, radius: number) {
    if (t < 0 || t >= 1) return
    ctx.globalAlpha = .85*(1-t)
    ctx.strokeStyle = accent
    ctx.lineWidth = 2-t
    ctx.beginPath()
    ctx.arc(at.x,at.y,6+radius*t*(2-t),0,Math.PI*2)
    ctx.stroke()
  }
  for (let i=0; i<3; i++) ripple(from,(elapsed-i*145)/720,90)
  if (!to) return

  // Two twisting fans share an axis from the hand to the moving beacon.
  const dx = to.x-from.x, dy = to.y-from.y
  const distance = Math.hypot(dx,dy)
  if (distance < 1) return
  const spread = Math.min(compact ? 68 : 105,distance*.24)
  ctx.save()
  ctx.translate(from.x,from.y)
  ctx.rotate(Math.atan2(dy,dx))
  ctx.lineCap = 'round'
  const count = compact ? 20 : 34
  for (let i=0; i<count; i++) {
    const t = (elapsed-i*380/count)/(850+i%5*38)
    if (t < 0 || t >= 1) continue
    const wing = (i%2 ? 1 : -1)*(.3+(i*13%17)/24)
    const offset = (u: number) => wing*spread*Math.sin(Math.PI*u)*Math.cos(4.6*u+i*.16)
    const tail = Math.max(0,t-.035)
    const x = distance*t, y = offset(t)
    ctx.globalAlpha = Math.min(1,t*9,(1-t)*15)
    ctx.beginPath()
    ctx.moveTo(distance*tail,offset(tail))
    ctx.lineTo(x,y)
    ctx.strokeStyle = accent
    ctx.lineWidth = 1+i%3*.45
    ctx.stroke()
    ctx.fillStyle = '#fff9e4'
    ctx.beginPath()
    ctx.arc(x,y,1.2+i%3*.4,0,Math.PI*2)
    ctx.fill()
  }
  ctx.restore()
  ripple(to,(elapsed-850)/600,32)
  ripple(to,(elapsed-1100)/600,48)
}
