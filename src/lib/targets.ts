export interface Target {
  id: number
  code: string
  accent: string
  name: string
  short: string
  group: 'stations' | 'science'
  snapshot: string
}

// CelesTrak archive via astrion-tech/celestrak-mirror. Preserve fixed-width fields.
export const targets: Target[] = [
  {
    id: 25544, code: 'ISS', accent: '#ffab69', name: '国际空间站', short: '国际空间站', group: 'stations',
    snapshot: `1 25544U 98067A   26361.57230339  .00004973  00000+0  94996-4 0  9993
2 25544  51.6325  62.9168 0006527 173.3983 186.7093 15.50017779601733`,
  },
  {
    id: 48274, code: 'CSS', accent: '#74e4d4', name: '天宫空间站', short: '天宫', group: 'stations',
    snapshot: `1 48274U 21035A   26361.07512919  .00008030  00000+0  10248-3 0  9996
2 48274  41.4678 229.7858 0005837 146.5480 213.5728 15.59473346323293`,
  },
  {
    id: 20580, code: 'HST', accent: '#bfadff', name: '哈勃望远镜', short: '哈勃', group: 'science',
    snapshot: `1 20580U 90037B   26360.93314704  .00002972  00000+0  84227-4 0  9998
2 20580  28.4711 201.2556 0002334 122.2365 237.8458 15.32696365818150`,
  },
]
