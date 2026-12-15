import type { Place } from '../model/place'

const vietnam = (id: number, name: string, latitude: number, longitude: number): Place => ({
  id, name, latitude, longitude, region: null, country: 'Việt Nam',
})

/** Ids are GeoNames ids, the same ones the search API returns. */
export const SUGGESTED_PLACES = [
  vietnam(1566083, 'Thành phố Hồ Chí Minh', 10.823, 106.6296),
  vietnam(1581130, 'Hà Nội', 21.0245, 105.8412),
  vietnam(1583992, 'Đà Nẵng', 16.0678, 108.2208),
  vietnam(1586203, 'Cần Thơ', 10.0371, 105.7883),
  vietnam(1568574, 'Quy Nhơn', 13.7765, 109.2237),
] as const satisfies Place[]
