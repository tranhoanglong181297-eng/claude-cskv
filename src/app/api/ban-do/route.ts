// The map shown by the location picker, as a bare HTML document in an iframe.
//
// Google's script runs here and not in the app page, so the document it sees
// (DOM, URL, title) holds no subject data. Only coordinates are passed in and
// out, through postMessage.
import { NextResponse } from "next/server"

import { notFound, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"

/** Initial view when no location is set: An Lộc, Bình Long. */
const DEFAULT_CENTER = { lat: 11.653, lng: 106.606 }

const page = (apiKey: string) => `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Bản đồ</title>
<style>html,body,#map{height:100%;margin:0}</style>
</head>
<body>
<div id="map"></div>
<script>
const origin = window.location.origin
const send = (message) => window.parent.postMessage(message, origin)
const fail = () => send({ type: "map:error" })

// Called by Google when the key or its referrer restriction is rejected.
window.gm_authFailure = fail

window.initMap = () => {
  const map = new google.maps.Map(document.getElementById("map"), {
    center: ${JSON.stringify(DEFAULT_CENTER)},
    zoom: 15,
    streetViewControl: false,
  })
  const marker = new google.maps.Marker({ draggable: true })
  const place = (point) => {
    marker.setPosition(point)
    marker.setMap(map)
  }
  const pick = (event) => {
    place(event.latLng)
    send({ type: "map:pick", lat: event.latLng.lat(), lng: event.latLng.lng() })
  }
  map.addListener("click", pick)
  marker.addListener("dragend", pick)

  window.addEventListener("message", (event) => {
    if (event.origin !== origin || event.source !== window.parent) return
    if (event.data?.type !== "map:init" || !event.data.point) return
    place(event.data.point)
    map.setCenter(event.data.point)
    map.setZoom(17)
  })
  send({ type: "map:ready" })
}
</script>
<script async onerror="fail()" src="https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async&callback=initMap&language=vi&region=VN"></script>
</body>
</html>`

// GET /api/ban-do — admins only (framing headers are set in next.config.ts)
export const GET = withAuth(
  async () => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
    if (!apiKey) return notFound("Chưa cấu hình khóa Google Maps")
    return new NextResponse(page(apiKey), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
      },
    })
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xem bản đồ vị trí",
  }
)
