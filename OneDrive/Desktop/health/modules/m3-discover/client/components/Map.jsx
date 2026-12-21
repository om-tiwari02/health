import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { icon } from 'leaflet'
import marker from 'leaflet/dist/images/marker-icon.png'
import 'leaflet/dist/leaflet.css'
import { Link } from 'react-router-dom'
const pin = icon({ iconUrl: marker, iconSize: [25, 41], iconAnchor: [12, 41] })
export default function Map({ list, query }) {
  return (
    <MapContainer
      className="h-96 rounded-2xl z-0"
      key={list.map((x) => x.facilityId).join()}
      bounds={list.map((f) => [f.lat, f.lng])}
      boundsOptions={{ padding: [30, 30], maxZoom: 14 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {list.map((f) => (
        <Marker key={f.facilityId} position={[f.lat, f.lng]} icon={pin}>
          <Popup>
            <Link to={'/discover/facility/' + f.facilityId + '?' + query}>{f.name}</Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
