export interface Point { lat: number; lon: number }
export interface Place extends Point { name: string }

const coordinates: [string, number, number][] = [
  ['北京',39.90,116.41], ['上海',31.23,121.47], ['广州',23.13,113.26],
  ['深圳',22.54,114.06], ['成都',30.57,104.07], ['重庆',29.56,106.55],
  ['武汉',30.59,114.31], ['杭州',30.27,120.16], ['南京',32.06,118.80],
  ['西安',34.34,108.94], ['郑州',34.75,113.62], ['长沙',28.23,112.94],
  ['厦门',24.48,118.09], ['昆明',25.04,102.71], ['青岛',36.07,120.38],
  ['哈尔滨',45.80,126.53], ['乌鲁木齐',43.83,87.62], ['拉萨',29.65,91.14],
  ['香港',22.32,114.17], ['台北',25.03,121.57], ['东京',35.68,139.69],
  ['首尔',37.56,126.98], ['新加坡',1.35,103.82], ['悉尼',-33.87,151.21],
  ['伦敦',51.51,-0.13], ['巴黎',48.86,2.35], ['纽约',40.71,-74.01],
  ['洛杉矶',34.05,-118.24], ['圣保罗',-23.55,-46.63], ['开普敦',-33.92,18.42],
  ['迪拜',25.20,55.27], ['新德里',28.61,77.21],
]
export const cities: Place[] = coordinates.map(([name, lat, lon]) => ({ name, lat, lon }))

export function direction(angle: number, event = '') {
  const names = ['北','东北','东','东南','南','西南','西','西北']
  const bearing = (Math.round(angle) % 360 + 360) % 360
  return names[Math.round(bearing / 45) % 8] + event + ' ' + bearing + '°'
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function timestamp(time: number) {
  return dateFormat.format(time)
}
