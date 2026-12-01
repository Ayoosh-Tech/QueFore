import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { useT } from '../i18n/LanguageContext.jsx';
import { QueueStatus, ConfidenceBadge } from './StatusBadges.jsx';

const KANO_CENTER = [11.9950, 8.5300];

// Custom divIcons avoid Leaflet's default image assets, which bundlers often break.
function markerIcon(status) {
  return L.divIcon({
    className: '',
    html: `<span class="map-pin map-pin-${status}" aria-hidden="true"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -10]
  });
}

function FitBounds({ locations }) {
  const map = useMap();
  useEffect(() => {
    if (!locations.length) return;
    const bounds = L.latLngBounds(locations.map((l) => [l.lat, l.lng]));
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
  }, [locations, map]);
  return null;
}

export default function MapView({ locations }) {
  const { t } = useT();
  return (
    <div className="map-wrap" role="region" aria-label={t('dashboard.mapView')}>
      <MapContainer center={KANO_CENTER} zoom={12} scrollWheelZoom className="map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds locations={locations} />
        {locations.map((loc) => (
          <Marker key={loc.id} position={[loc.lat, loc.lng]} icon={markerIcon(loc.summary.status)}>
            <Popup>
              <strong>{loc.name}</strong>
              <div className="popup-row">
                <QueueStatus status={loc.summary.status} />
                {loc.summary.status !== 'unknown' && <ConfidenceBadge confidence={loc.summary.confidence} />}
              </div>
              <Link to={`/locations/${loc.id}`}>{t('detail.reportHere')}</Link>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      <ul className="map-legend small" aria-label="Legend">
        <li><span className="map-pin map-pin-short" /> {t('queue.short')}</li>
        <li><span className="map-pin map-pin-moderate" /> {t('queue.moderate')}</li>
        <li><span className="map-pin map-pin-long" /> {t('queue.long')}</li>
        <li><span className="map-pin map-pin-unknown" /> {t('queue.unknown')}</li>
      </ul>
    </div>
  );
}
