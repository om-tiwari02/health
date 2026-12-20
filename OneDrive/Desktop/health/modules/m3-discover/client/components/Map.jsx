import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { icon } from 'leaflet'
import marker from 'leaflet/dist/images/marker-icon.png'
import 'leaflet/dist/leaflet.css'
import { Link } from 'react-router-dom'
const pin = icon({ iconUrl: marker, iconSize: [25, 41], iconAnchor: [12, 41] })
// TODO(M3): Fit results to the user's permitted location.
export default function Map({ list }) {
  return (
    <MapContainer className="h-96 rounded-2xl z-0" center={[23.233, 77.412]} zoom={11}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {list.map((f) => (
        <Marker key={f.facilityId} position={[f.lat, f.lng]} icon={pin}>
          <Popup>
            <Link to={'/discover/facility/' + f.facilityId}>{f.name}</Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
