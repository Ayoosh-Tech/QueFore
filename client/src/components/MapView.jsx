
import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { useT } from '../i18n/LanguageContext.jsx';
import { QueueStatus, ConfidenceBadge } from './StatusBadges.jsx';

const KANO_CENTER = [11.9950, 8.5300];

// Preserve the original coordinates. Group locations that share
// exactly the same latitude and longitude.
function groupLocations(locations) {
  const groups = new Map();

  locations.forEach((location) => {
    const key = `${location.lat},${location.lng}`;

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key).push(location);
  });

  return Array.from(groups.values());
}

function markerIcon(status, count = 1) {
  return L.divIcon({
    className: '',
    html: `
      <span class="map-pin map-pin-${status}"
        aria-label="${count} location${count > 1 ? 's' : ''}">
        ${count > 1 ? count : ''}
      </span>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -12]
  });
}

// Fit the map to the original database coordinates.
function FitBounds({ locations }) {
  const map = useMap();

  useEffect(() => {
    if (!locations.length) return;

    const bounds = L.latLngBounds(
      locations.map((location) => [
        location.lat,
        location.lng
      ])
    );

    map.fitBounds(bounds, {
      padding: [30, 30],
      maxZoom: 14
    });
  }, [locations, map]);

  return null;
}

// Convert temporary visual offsets back into map positions.
// These offsets never modify the stored GPS coordinates.
function spiderPositions(group) {
  const map = window.__queforeLeafletMap;

  if (!map || group.length < 2) return [];

  const center = map.latLngToLayerPoint([
    group[0].lat,
    group[0].lng
  ]);

  const radius = Math.max(35, Math.min(65, group.length * 9));

  return group.map((location, index) => {
    const angle = (2 * Math.PI * index) / group.length;
    const point = center.add([
      Math.cos(angle) * radius,
      Math.sin(angle) * radius
    ]);

    const position = map.layerPointToLatLng(point);

    return {
      location,
      position: [position.lat, position.lng]
    };
  });
}

function MapController() {
  const map = useMap();

  useEffect(() => {
    window.__queforeLeafletMap = map;

    return () => {
      if (window.__queforeLeafletMap === map) {
        delete window.__queforeLeafletMap;
      }
    };
  }, [map]);

  return null;
}

function SpiderfyLayer({ group, onClose }) {
  const map = useMap();
  const [positions, setPositions] = useState([]);

  useEffect(() => {
    if (!group || group.length < 2) {
      setPositions([]);
      return;
    }

    const update = () => {
      const center = map.latLngToLayerPoint([
        group[0].lat,
        group[0].lng
      ]);

      const radius = Math.max(35, Math.min(65, group.length * 9));

      setPositions(
        group.map((location, index) => {
          const angle = (2 * Math.PI * index) / group.length;
          const point = center.add([
            Math.cos(angle) * radius,
            Math.sin(angle) * radius
          ]);

          const position = map.layerPointToLatLng(point);

          return {
            location,
            position: [position.lat, position.lng]
          };
        })
      );
    };

    update();
    map.on('zoomend moveend', update);

    return () => {
      map.off('zoomend moveend', update);
    };
  }, [group, map]);

  if (!group || group.length < 2) return null;

  return (
    <>
      {positions.map(({ location, position }) => (
        <Marker
          key={location.id}
          position={position}
          icon={markerIcon(location.summary.status)}
          eventHandlers={{
            click: () => onClose()
          }}
        >
          <Popup>
            <strong>{location.name}</strong>

            <p>{location.category}</p>

            <div className="popup-row">
              <QueueStatus status={location.summary.status} />
              {location.summary.status !== 'unknown' && (
                <ConfidenceBadge
                  confidence={location.summary.confidence}
                />
              )}
            </div>

            <Link to={`/locations/${location.id}`}>
              View location and report
            </Link>
          </Popup>
        </Marker>
      ))}
    </>
  );
}

export default function MapView({ locations }) {
  const { t } = useT();
  const [selectedGroup, setSelectedGroup] = useState(null);

  const groups = useMemo(
    () => groupLocations(locations),
    [locations]
  );

  useEffect(() => {
    setSelectedGroup(null);
  }, [locations]);

  return (
    <div
      className="map-wrap"
      role="region"
      aria-label={t('dashboard.mapView')}
    >
      <MapContainer
        center={KANO_CENTER}
        zoom={12}
        scrollWheelZoom
        className="map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController />
        <FitBounds locations={locations} />

        {groups.map((group) => {
          const first = group[0];
          const status = first.summary.status;

          // A single location gets its normal marker.
          if (group.length === 1) {
            return (
              <Marker
                key={first.id}
                position={[first.lat, first.lng]}
                icon={markerIcon(status)}
              >
                <Popup>
                  <strong>{first.name}</strong>

                  <div className="popup-row">
                    <QueueStatus status={status} />
                    {status !== 'unknown' && (
                      <ConfidenceBadge
                        confidence={first.summary.confidence}
                      />
                    )}
                  </div>

                  <Link to={`/locations/${first.id}`}>
                    {t('detail.reportHere')}
                  </Link>
                </Popup>
              </Marker>
            );
          }

          // Identical coordinates: display one grouped marker.
          // Clicking it spreads every location into separate markers.
          return (
            <Marker
              key={group.map((location) => location.id).join('-')}
              position={[first.lat, first.lng]}
              icon={markerIcon(status, group.length)}
              eventHandlers={{
                click: () => setSelectedGroup(group)
              }}
            >
              <Popup>
                <strong>{group.length} locations here</strong>

                <p>Select a location below:</p>

                {group.map((location) => (
                  <p key={location.id}>
                    <Link to={`/locations/${location.id}`}>
                      {location.name} — {location.category}
                    </Link>
                  </p>
                ))}

                <button
                  type="button"
                  onClick={() => setSelectedGroup(group)}
                >
                  Separate map markers
                </button>
              </Popup>
            </Marker>
          );
        })}

        <SpiderfyLayer
          group={selectedGroup}
          onClose={() => setSelectedGroup(null)}
        />
      </MapContainer>

      <ul className="map-legend small" aria-label="Legend">
        <li>
          <span className="map-pin map-pin-short" />
          {t('queue.short')}
        </li>
        <li>
          <span className="map-pin map-pin-moderate" />
          {t('queue.moderate')}
        </li>
        <li>
          <span className="map-pin map-pin-long" />
          {t('queue.long')}
        </li>
        <li>
          <span className="map-pin map-pin-unknown" />
          {t('queue.unknown')}
        </li>
      </ul>
    </div>
  );
}
