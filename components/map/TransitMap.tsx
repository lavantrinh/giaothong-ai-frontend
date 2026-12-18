"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet"
import "leaflet/dist/leaflet.css"

export type MapTone = "normal" | "delayed" | "suspended" | "unknown" | "stop" | "vehicle" | "bike"

export type MapMarker = {
  id: string
  latitude: number
  longitude: number
  title: string
  subtitle?: string
  tone: MapTone
  pulse?: boolean
  details?: { label: string; value: string }[]
}

export type CoverageCircle = {
  id: string
  center: [number, number]
  radius: number
  tone: "multiple_options" | "limited_options" | "low_coverage" | "limited_data"
  selected: boolean
  onSelect: () => void
}

const TOKYO_CENTER: [number, number] = [35.6812, 139.7671]

const toneColors: Record<MapTone, string> = {
  normal: "#10b981",
  unknown: "#737373",
  delayed: "#f59e0b",
  suspended: "#ef4444",
  stop: "#0891b2",
  vehicle: "#2563eb",
  bike: "#65a30d",
}

// Leaflet renders markers outside React, so icons are built as inline-styled DOM.
function createIcon(tone: MapTone, pulse: boolean) {
  const color = toneColors[tone]
  const size = pulse ? 20 : 14
  const inner = pulse
    ? `<span style="position:absolute;inset:0;border-radius:9999px;background:${color};opacity:.35;animation:transit-ping 1.6s cubic-bezier(0,0,.2,1) infinite"></span>`
    : ""

  return L.divIcon({
    className: "",
    html: `<span style="position:relative;display:block;width:${size}px;height:${size}px">${inner}<span style="position:absolute;inset:${pulse ? "3px" : "0"};border-radius:9999px;background:${color};box-shadow:0 0 0 2px rgba(255,255,255,.95),0 1px 4px rgba(0,0,0,.45)"></span></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  })
}

function FitBounds({ markers, boundsKey }: { markers: MapMarker[]; boundsKey: string }) {
  const map = useMap()
  const appliedKey = useRef("")

  useEffect(() => {
    if (markers.length === 0 || appliedKey.current === boundsKey) return
    appliedKey.current = boundsKey
    map.fitBounds(
      L.latLngBounds(markers.map((item) => [item.latitude, item.longitude] as [number, number])),
      { padding: [56, 56], maxZoom: 16 }
    )
  }, [map, markers, boundsKey])

  return null
}

function FocusPoint({ point, focusKey }: { point: [number, number] | null; focusKey: string }) {
  const map = useMap()

  useEffect(() => {
    if (!point) return
    map.flyTo(point, Math.max(map.getZoom(), 14), { duration: 0.45 })
  }, [map, point, focusKey])

  return null
}

function MapClickHandler({ onMapClick }: { onMapClick?: (point: [number, number]) => void }) {
  useMapEvents({
    click(event) {
      onMapClick?.([event.latlng.lat, event.latlng.lng])
    },
  })
  return null
}

interface TransitMapProps {
  markers: MapMarker[]
  path?: [number, number][]
  pathColor?: string
  dark?: boolean
  boundsKey: string
  focusPoint?: [number, number] | null
  focusKey?: string
  onMapClick?: (point: [number, number]) => void
  coverageCircles?: CoverageCircle[]
}

export default function TransitMap({
  markers,
  path = [],
  pathColor = "#0891b2",
  dark = false,
  boundsKey,
  focusPoint = null,
  focusKey = "",
  onMapClick,
  coverageCircles = [],
}: TransitMapProps) {
  const coverageColors = {
    multiple_options: "#16a34a",
    limited_options: "#eab308",
    low_coverage: "#f97316",
    limited_data: "#64748b",
  }

  return (
    <MapContainer
      center={TOKYO_CENTER}
      zoom={11}
      scrollWheelZoom
      className={`size-full ${dark ? "transit-map-dark" : ""}`}
      style={{ background: dark ? "#111" : "#eef1f4" }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />

      {path.length > 1 && (
        <Polyline positions={path} pathOptions={{ color: pathColor, weight: 4, opacity: 0.65 }} />
      )}

      {coverageCircles.map((area) => (
        <Circle
          key={area.id}
          center={area.center}
          radius={area.radius}
          bubblingMouseEvents={false}
          eventHandlers={{ click: area.onSelect }}
          pathOptions={{ color: coverageColors[area.tone], fillColor: coverageColors[area.tone], fillOpacity: area.selected ? 0.2 : 0.08, weight: area.selected ? 3 : 1.5 }}
        />
      ))}

      {markers.map((marker) => (
        <Marker
          key={marker.id}
          position={[marker.latitude, marker.longitude]}
          icon={createIcon(marker.tone, Boolean(marker.pulse))}
          zIndexOffset={marker.pulse ? 1000 : 0}
        >
          <Popup>
            <div className="min-w-44 space-y-1">
              <p className="text-sm font-bold text-neutral-900">{marker.title}</p>
              {marker.subtitle && <p className="text-xs text-neutral-500">{marker.subtitle}</p>}
              {marker.details && marker.details.length > 0 && (
                <dl className="mt-1.5 space-y-0.5 border-t border-neutral-200 pt-1.5">
                  {marker.details.map((detail) => (
                    <div key={detail.label} className="flex justify-between gap-3 text-xs">
                      <dt className="text-neutral-500">{detail.label}</dt>
                      <dd className="font-semibold text-neutral-900">{detail.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </Popup>
        </Marker>
      ))}

      <FitBounds markers={markers} boundsKey={boundsKey} />
      <FocusPoint point={focusPoint} focusKey={focusKey} />
      <MapClickHandler onMapClick={onMapClick} />
    </MapContainer>
  )
}
