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
  const width = texture.width = Math.min(Math.ceil(w),1440)
  const height = texture.height = Math.ceil(h)
  const layer = texture.getContext('2d')!
  const image = layer.createImageData(width, height)
  for (let j=0; j<height; j++) {
    const y = j/height
    for (let i=0; i<width; i++) {
      const x = i/width
      const u = i/83, v = j/83
      const cloud = noise(u,v)*.46 + noise(u*3,v*3)*.27 + noise(u*9,v*9)*.16
        + noise(u*24,v*24)*.08 + random()*.03
      const band = (y + x*.88 - 1.06 + (cloud-.5)*.32)
      const galaxy = Math.exp(-band*band*43) * (cloud**2) * (23+random()*40)
      const sky = y**2.6 * (60 + (cloud-.5)*38)
      const sun = Math.exp(-((x-.57)**2*8 + (y-.885)**2*176))*(.78+cloud*.4)
      const grain = random()*5-2.5
      const k = (j*width+i)*4
      image.data[k] = 3+sky*.43+galaxy*.82+sun*159+grain
      image.data[k+1] = 9+sky+galaxy*1.39+sun*87+grain
      image.data[k+2] = 20+sky*1.73+galaxy*1.75+sun*42+grain
      image.data[k+3] = 255
    }
  }
  layer.putImageData(image,0,0)
  ctx.drawImage(texture,0,0,w,h)

  for (let i=0; i<w*h/105; i++) {
    const x = random()*w
    const clustered = i%2 === 0
    const y = clustered ? (1.06-x/w*.88+(random()+random()-1)*.27)*h : random()*h
    const size = clustered ? random()*.86 : .36+random()**5*1.16
    ctx.fillStyle = i%5 ? '#daeaff' : '#ffecbf'
    ctx.globalAlpha = .16+random()*.74
    ctx.fillRect(x,y,size,size)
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
  for (const [index,color] of ['#304b68','#152e49','#0b1c31','#040c17'].entries()) {
    const edge = (x: number) => {
      const u = x/w
      const ridge = noise(u*9, index*17)*.62 + noise(x/24,index*19)*.25 + noise(x/6,index*12)*.13
      return h*(.896 + .036*index - .105*ridge - .34*(u-.53)**2)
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
      const x = w*.78, y = edge(x)-7
      const radius = Math.min(16,w*.029)
      ctx.fillRect(x-radius,y,radius*2,28)
      ctx.beginPath()
      ctx.arc(x,y,radius,Math.PI,2*Math.PI)
      ctx.fill()
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(.77)
      ctx.fillRect(-radius*1.7,-2,radius,4)
      ctx.restore()
      ctx.fillStyle = '#ffb267'
      ctx.fillRect(x-radius*.6,y+3,3,2)
      ctx.fillRect(x-radius*.6+5,y+3,3,2)
      ctx.fillStyle = color
      for (let x=0; x<w; x+=2) {
        const border = Math.abs(x/w-.5)*2
        if (Math.abs(x-w*.78) < radius+1) continue
        pine(x,edge(x)+3, 5+random()*(10+border**6*h*.16))
      }
    }
  }
}
