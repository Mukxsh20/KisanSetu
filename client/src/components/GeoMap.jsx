import 'leaflet/dist/leaflet.css';
import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { ShieldCheck, MapPin, Scale } from 'lucide-react';

// Fix Leaflet's default icon paths in Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom custom marker icons in Mandi colors
const createCustomIcon = (isVerified, isFlagged) => {
  const color = isFlagged ? '#C23B22' : isVerified ? '#3E6B2E' : '#E9A319';
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="background-color: ${color}; width: 26px; height: 26px; border-radius: 6px; border: 2px solid #2A1F16; box-shadow: 2px 2px 0px #2A1F16; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; color: #FDFBF7;">
             🌾
           </div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
  });
};

const buyerIcon = L.divIcon({
  className: 'buyer-map-pin',
  html: `<div style="background-color: #2A1F16; width: 28px; height: 28px; border-radius: 6px; border: 2px solid #E9A319; box-shadow: 3px 3px 0px #2A1F16; display: flex; align-items: center; justify-content: center; color: white; font-size: 14px;">
           📍
         </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

// Component to dynamically re-center map when center coordinates change
function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

export default function GeoMap({
  listings = [],
  center = [18.5204, 73.8567], // [lat, lng] (Default Pune)
  zoom = 7,
  searchCoords = null, // [lng, lat]
  maxDistanceKm = null,
}) {
  const mapCenter = searchCoords
    ? [searchCoords[1], searchCoords[0]]
    : center;

  return (
    <div className="w-full h-full min-h-[420px] rounded-md overflow-hidden border-2 border-soil shadow-hard relative bg-paper">
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <RecenterMap center={mapCenter} />

        {/* OpenStreetMap Standard Tile Layer */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        {/* Buyer Radius Circle if search filter is active */}
        {searchCoords && (
          <>
            <Marker position={[searchCoords[1], searchCoords[0]]} icon={buyerIcon}>
              <Popup>
                <div className="text-xs p-1 font-bold text-soil">
                  <strong>📍 Your Search Center</strong>
                  {maxDistanceKm && <p className="text-soil-muted">Radius: {maxDistanceKm} km</p>}
                </div>
              </Popup>
            </Marker>

            {maxDistanceKm && (
              <Circle
                center={[searchCoords[1], searchCoords[0]]}
                radius={maxDistanceKm * 1000}
                pathOptions={{
                  color: '#2A1F16',
                  fillColor: '#E9A319',
                  fillOpacity: 0.15,
                  weight: 2,
                  dashArray: '6, 6',
                }}
              />
            )}
          </>
        )}

        {/* Listing Farmer Markers */}
        {listings.map((item) => {
          const coords = item.location?.geo?.coordinates;
          if (!coords || coords.length !== 2) return null;
          const [lng, lat] = coords;
          const isVerified = item.farmerId?.verified;
          const isFlagged = item.flagged;

          return (
            <Marker
              key={item._id}
              position={[lat, lng]}
              icon={createCustomIcon(isVerified, isFlagged)}
            >
              <Popup>
                <div className="p-2 space-y-2 max-w-[200px] text-soil bg-chalk">
                  <div className="flex items-center justify-between border-b border-soil/20 pb-1">
                    <span className="text-xs font-bold text-soil font-display">{item.crop}</span>
                    <span className="text-xs font-black text-paddy">
                      ₹{item.pricePerKg}/kg
                    </span>
                  </div>
                  <p className="text-[11px] text-soil-muted font-medium truncate">{item.variety}</p>

                  <div className="text-[10px] text-soil space-y-0.5 font-medium">
                    <p>
                      👨‍🌾 {item.farmerId?.name || 'Farmer'}{' '}
                      {isVerified && <span className="text-paddy font-bold">✓ Verified</span>}
                    </p>
                    <p>📍 {item.location?.district}, {item.location?.state}</p>
                    <p>📦 Stock: {item.quantityKg} kg</p>
                    {item.distanceKm !== undefined && (
                      <p className="text-chilli font-bold">
                        🚗 {item.distanceKm} km away
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/listings/${item._id}`}
                    className="block text-center text-xs font-bold bg-turmeric hover:bg-turmeric-hover text-soil py-1 px-2 rounded border border-soil shadow-hard-sm mt-2 transition-all"
                  >
                    View & Order
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
