// Static sky texture and terrain are rasterized only when the viewport changes.
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function landscape(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const random = randomSequence(48274)
  const field = Float32Array.from({length: 65536}, random)
  const blend = (a: number,b: number,t: number) => a + (b-a)*t*t*(3-2*t)
  function noise(x: number, y: number) {
    const i = Math.floor(x), j = Math.floor(y)
    const a = (i + j*256) & 65535
    return blend(blend(field[a], field[(a+1)&65535], x-i),
      blend(field[(a+256)&65535], field[(a+257)&65535], x-i), y-j)
  }
  const texture = document.createElement('canvas')
  const width = texture.width = Math.min(Math.ceil(w),1200)
  const height = texture.height = Math.min(Math.ceil(h),640)
  const layer = texture.getContext('2d')
  if (!layer || !width || !height) return
  const image = layer.createImageData(width, height)
  for (let j=0; j<height; j++) {
    const y = j/height
    for (let i=0; i<width; i++) {
      const x = i/width
      const u = i/83, v = j/83
      const cloud = noise(u,v)*.46 + noise(u*3,v*3)*.27 + noise(u*9,v*9)*.16
        + noise(u*24,v*24)*.08 + random()*.03
      const band = y + x*.95 - 1.19 + (cloud-.5)*.38
      // A ragged dust lane through the bright band, using the existing noise.
      const lane = Math.max(0,1-Math.abs(band+(cloud-.5)*.17)*19)
      const galaxy = Math.exp(-band*band*52) * cloud**2 * (54+random()*85) * (1-.84*lane**2)
      const sky = y**2.8 * (95 + (cloud-.5)*62)
      const horizon = Math.exp(-((x-.62)**2*6 + (y-.86)**2*125))*(.78+cloud*.44)
      const grain = random()*6-3
      const k = (j*width+i)*4
      image.data[k] = 4+sky*.26+galaxy*.83+horizon*213+grain
      image.data[k+1] = 14+sky*1.14+galaxy*1.33+horizon*82+grain
      image.data[k+2] = 30+sky*1.47+galaxy*1.68+horizon*11+grain
      image.data[k+3] = 255
    }
  }
  layer.putImageData(image,0,0)
  ctx.drawImage(texture,0,0,w,h)

  for (let i=0; i<Math.min(10500,w*h/92); i++) {
    const x = random()*w
    const clustered = i%2 === 0
    const y = clustered ? (1.19-x/w*.95+(random()+random()-1)*.27)*h : random()*h
    const size = clustered ? random()*.86 : .36+random()**5*1.16
    ctx.fillStyle = i%5 ? '#daeaff' : '#ffecbf'
    const behindText = w >= 940 ? x < w*.39 : y < h*.58
    ctx.globalAlpha = (.16+random()*.74) * (behindText ? .45 : 1)
    ctx.fillRect(x,y,size,size)
    if (!behindText && size > 1.42 && y < h*.7) {
      ctx.fillRect(x-3,y+.25,7.5,.8)
      ctx.fillRect(x+.25,y-4,.8,9.5)
      ctx.globalAlpha *= .16
      ctx.beginPath()
      ctx.arc(x+.7,y+.7,4,0,2*Math.PI)
      ctx.fill()
    }
  }
  // Dense, cool knots on either bank of the Milky Way. Keep the terrain seed stable.
  const scatter = randomSequence(25544)
  const knots = w >= 940 ? 9 : 4
  for (let n=0; n<knots; n++) {
    const x = .5 + (n+scatter())*.46/knots
    const y = 1.19-x*.95+(n%2 ? .085 : -.085)
    if (w < 940 && y < .56) continue
    const radius = Math.min(52,w*.065)*(.55+scatter())
    for (let i=0; i<95; i++) {
      const angle = scatter()*Math.PI*2, r = scatter()**.68*radius
      const size = .35+scatter()**4*1.25
      ctx.globalAlpha = .26+.65*(1-r/radius)
      ctx.fillStyle = i%7 ? '#caeaff' : '#ffe1ae'
      ctx.fillRect(x*w+Math.cos(angle)*r,y*h+Math.sin(angle)*r*.76,size,size)
    }
  }
  ctx.globalAlpha = 1

  function pine(x: number, y: number, size: number) {
    ctx.beginPath()
    ctx.moveTo(x,y-size)
    for (let side=-1; side<=1; side+=2) {
      ctx.moveTo(x,y-size)
      for (let n=1; n<=16; n++) {
        const spread = side*n*size/112
        const level = y-size+n*size/16
        ctx.lineTo(x+spread*(.6+random()*.6),level)
        ctx.lineTo(x+spread*.4,level-size*.09)
      }
      ctx.lineTo(x,y+2)
      ctx.closePath()
    }
    ctx.fill()
  }
  for (const [index,color] of ['#466078','#253f54','#102b3d','#06111c'].entries()) {
    const edge = (x: number) => {
      const u = x/w
      const ridge = noise(u*9, index*17)*.62 + noise(x/24,index*19)*.25 + noise(x/6,index*12)*.13
      return h*(.89 + .033*index - .113*ridge - .38*(u-.53)**2)
    }
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0,h)
    for (let x=0; x<=w; x++) ctx.lineTo(x,edge(x)-random()*2)
    ctx.lineTo(w,h)
    ctx.fill()
    if (index === 2) {
      for (let n=0; n<w/2; n++) {
        const x = random()*w
        ctx.fillStyle = random()>.6 ? '#ffcd8a' : '#ea915f'
        ctx.fillRect(x,edge(x)+random()*15,random()*2,random()*1.3)
      }
    }
    if (index === 3) {
      // An observing station on the ridge, silhouetted against the last light.
      const x = w*(w>=940 ? .205 : .83), y = edge(x)-9
      const radius = Math.min(24,w*.034)
      ctx.fillRect(x-radius,y,radius*2,48)
      ctx.beginPath()
      ctx.arc(x,y,radius,Math.PI,2*Math.PI)
      ctx.fill()
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(.77)
      ctx.fillRect(-radius*1.72,-3,radius,6)
      ctx.restore()
      ctx.fillStyle = '#ffb267'
      ctx.fillRect(x-radius*.6,y+3,3,2)
      ctx.fillRect(x-radius*.6+5,y+3,3,2)
      ctx.fillStyle = color
      ctx.fillRect(x-radius*1.16,y-1,radius*2.32,2)
      ctx.fillRect(x-radius*2.4,y+6,radius*2,21)
      ctx.fillRect(x-radius*2,y-radius,1,radius+6)
      ctx.fillStyle = '#ff9961'
      ctx.fillRect(x-radius*2-1,y-radius,2.5,2.5)
      ctx.fillStyle = color
      const stationX = x
      for (let x=0; x<w; x+=2) {
        const border = Math.abs(x/w-.5)*2
        if (Math.abs(x-stationX) < radius+1) continue
        pine(x,edge(x)+3, 5+random()*(10+border**6*h*.16))
      }
    }
  }
}
