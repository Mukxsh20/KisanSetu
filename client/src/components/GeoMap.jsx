import 'leaflet/dist/leaflet.css';
import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';

function pin(color, size) {
  return L.divIcon({
    className: 'marketPin',
    html: `<div style="background:${color};width:100%;height:100%;border:3px solid white;border-radius:50%;box-shadow:0 1px 5px #0008"></div>`,
    iconSize: [size, size],
    popupAnchor: [0, -size / 2],
  });
}
const buyerIcon = pin('#194fac', 24);
const verified = pin('#326528', 20);
const regular = pin('#935508', 20);
const flagged = pin('#ab3421', 20);

function FitResults({ bounds, zoom }) {
  const map = useMap();
  useEffect(() => {
    const points = JSON.parse(bounds);
    function fit() {
      map.invalidateSize({ pan: false });
      if (points.length)
        map.fitBounds(points, { padding: [24, 24], maxZoom: Math.max(zoom, 10), animate: false });
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [bounds, map, zoom]);
  return null;
}

export default function GeoMap({ listings, center, zoom, searchCoords, maxDistanceKm }) {
  const origin = searchCoords && [searchCoords[1], searchCoords[0]];
  const farms = listings.filter((item) => {
    const coords = item.location?.geo?.coordinates;
    return coords?.length === 2 && coords.every(Number.isFinite);
  });
  const points = farms.map((item) => item.location.geo.coordinates.slice().reverse());
  if (origin) {
    if (maxDistanceKm) {
      const area = L.latLng(origin).toBounds(maxDistanceKm * 2000);
      points.push(area.getNorthEast(), area.getSouthWest());
    } else points.push(origin);
  }
  return (
    <MapContainer
      center={origin || center}
      zoom={zoom}
      scrollWheelZoom={false}
      className="w-full h-full rounded-xl"
    >
      <FitResults bounds={JSON.stringify(points)} zoom={zoom} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      {origin && (
        <>
          <Marker title="Search centre" position={origin} icon={buyerIcon}>
            <Popup>
              Search centre · {maxDistanceKm ? maxDistanceKm + ' km radius' : 'Pan India'}
            </Popup>
          </Marker>
          {maxDistanceKm && (
            <Circle
              center={origin}
              radius={maxDistanceKm * 1000}
              pathOptions={{ color: '#194fac', fillOpacity: 0.06, weight: 2, dashArray: '6 6' }}
            />
          )}
        </>
      )}
      {farms.map((item) => (
        <Marker
          key={item._id}
          title={item.crop + ' · ' + item.location.district}
          position={item.location.geo.coordinates.slice().reverse()}
          icon={item.flagged ? flagged : item.farmerId?.verified ? verified : regular}
        >
          <Popup minWidth={150} maxWidth={190} autoPanPadding={[16, 24]}>
            <div style={{ overflowWrap: 'anywhere', lineHeight: 1.6 }}>
              <strong>
                {item.crop} · ₹{item.pricePerKg}/kg
              </strong>
              <div>
                {item.variety} · {item.quantityKg} kg
              </div>
              <div>
                {item.farmerId?.name || 'Farmer'}
                {item.farmerId?.verified && ' · Verified'}
              </div>
              <div>
                {item.location.district}, {item.location.state}
              </div>
              {item.distanceKm != null && <div>{item.distanceKm} km straight line</div>}
              <Link
                className="action"
                style={{ color: 'white', marginTop: 8 }}
                to={'/listings/' + item._id}
              >
                View produce
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
