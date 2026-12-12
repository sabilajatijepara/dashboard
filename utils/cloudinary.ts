export function getCloudinaryPath(fullUrl: string) {
  const base = 'https://res.cloudinary.com/dj6we26m8/image/upload/'
  return fullUrl.replace(base, '')
}

export function getCloudinaryImageUrl(fullUrl: string, width: number) {
  try {
    const url = new URL(fullUrl)
    if (url.hostname !== "res.cloudinary.com") return fullUrl

    const marker = "/image/upload/"
    const uploadIndex = url.pathname.indexOf(marker)
    if (uploadIndex === -1) return fullUrl

    const normalizedWidth = Math.max(1, Math.round(width))
    const prefix = url.pathname.slice(0, uploadIndex + marker.length)
    const assetPath = url.pathname.slice(uploadIndex + marker.length)
    url.pathname = `${prefix}f_auto,q_auto,w_${normalizedWidth},c_limit/${assetPath}`
    return url.toString()
  } catch {
    return fullUrl
  }
}