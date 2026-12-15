import { useState } from 'react'
import { toast } from 'sonner'
import type { Place } from '@/entities/place'

const MY_LOCATION_ID = 0

export function useMyLocation(onFound: (place: Place) => void) {
  const [isLocating, setIsLocating] = useState(false)
  const locate = () => {
    if (!('geolocation' in navigator)) {
      toast.error('Trình duyệt này không hỗ trợ định vị. Hãy tìm theo tên.')
      return
    }
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setIsLocating(false)
        onFound({ id: MY_LOCATION_ID, name: 'Vị trí của bạn', region: null, country: null, latitude: coords.latitude, longitude: coords.longitude })
      },
      () => {
        setIsLocating(false)
        toast.error('Chưa lấy được vị trí. Hãy cho phép định vị trong trình duyệt, hoặc tìm theo tên.')
      },
      { timeout: 10_000, maximumAge: 5 * 60_000 },
    )
  }
  return { locate, isLocating }
}
