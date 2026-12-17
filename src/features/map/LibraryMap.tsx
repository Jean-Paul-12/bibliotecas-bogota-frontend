/**
 * Mapa interactivo de sedes — estilo calles tipo Google Maps (Carto Voyager)
 * con capa satélite opcional y enlaces a Google Maps en cada sede.
 */

import React, { useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  LayersControl,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { SedeMapaItem } from '@/lib/types';
import { cn } from '@/lib/utils';

const { BaseLayer } = LayersControl;

/** Esri: no requiere API key (Carto exige key desde 2024). */
const TILE_STREETS =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const TILE_SATELLITE =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function googleMapsPlace(lat: number, lng: number, label?: string) {
  const q = encodeURIComponent(label ? `${label}@${lat},${lng}` : `${lat},${lng}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function googleMapsDirections(
  destLat: number,
  destLng: number,
  origin?: { lat: number; lng: number },
) {
  const dest = `${destLat},${destLng}`;
  if (origin) {
    return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${dest}&travelmode=transit`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=transit`;
}

const createSedeIcon = (disponible: boolean, destacada: boolean) =>
  L.divIcon({
    className: 'custom-sede-icon',
    html: `
      <div style="
        width: ${destacada ? 38 : 32}px; height: ${destacada ? 38 : 32}px;
        background: ${disponible ? '#1a73e8' : '#B5562F'};
        border: 3px solid white;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 2px 10px rgba(0,0,0,0.3);
        ${destacada ? 'outline: 3px solid rgba(26,115,232,0.35);' : ''}
      ">
        <div style="
          transform: rotate(45deg);
          width: 100%; height: 100%;
          display: flex; align-items: center; justify-content: center;
          color: white; font-size: ${destacada ? 16 : 14}px;
        ">
          📚
        </div>
      </div>
    `,
    iconSize: [destacada ? 38 : 32, destacada ? 38 : 32],
    iconAnchor: [destacada ? 19 : 16, destacada ? 38 : 32],
    popupAnchor: [0, destacada ? -40 : -34],
  });

const userIcon = L.divIcon({
  className: 'user-icon',
  html: `<div style="width:18px;height:18px;background:#1a73e8;border:3px solid white;border-radius:50%;box-shadow:0 0 0 5px rgba(26,115,232,0.25);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

interface LibraryMapProps {
  sedes: SedeMapaItem[];
  userLocation?: { lat: number; lng: number } | null;
  onLocationShared?: (loc: { lat: number; lng: number }) => void;
  height?: string;
  /** Resaltar sede (p. ej. la más cercana) */
  highlightSedeId?: number | null;
}

export const LibraryMap: React.FC<LibraryMapProps> = ({
  sedes,
  userLocation,
  onLocationShared,
  height = '360px',
  highlightSedeId = null,
}) => {
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const highlightId = useMemo(() => {
    if (highlightSedeId != null) return highlightSedeId;
    const withDist = sedes.filter((s) => s.distancia_km != null);
    if (withDist.length === 0) return sedes.length === 1 ? sedes[0].id : null;
    return withDist.reduce((best, s) =>
      (s.distancia_km ?? Infinity) < (best.distancia_km ?? Infinity) ? s : best,
    ).id;
  }, [sedes, highlightSedeId]);

  const center: [number, number] =
    sedes.length > 0 ? [sedes[0].lat, sedes[0].lng] : [4.6534, -74.0836];

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Tu navegador no soporta geolocalización.');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        onLocationShared?.({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => {
        setGeoLoading(false);
        setGeoError('No se pudo obtener tu ubicación. ' + err.message);
      },
      { timeout: 10000 },
    );
  };

  if (sedes.length === 0) return null;

  const showAvailabilityLegend = sedes.some((s) => !s.tiene_disponible);

  return (
    <div className="rounded-xl overflow-hidden border border-ink-light/20 shadow-card">
      <div className="bg-paper border-b border-ink-light/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <span className="font-medium text-ink">Mapa de sedes</span>
          {showAvailabilityLegend && (
            <>
              <span className="w-3 h-3 rounded-full bg-[#1a73e8] inline-block ml-1" />
              <span>Disponible</span>
              <span className="w-3 h-3 rounded-full bg-terracota inline-block ml-2" />
              <span>No disponible</span>
            </>
          )}
        </div>
        {onLocationShared && (
          <button
            type="button"
            onClick={handleGetLocation}
            disabled={geoLoading}
            className={cn(
              'flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors',
              geoLoading
                ? 'bg-ink-light/20 text-ink-muted cursor-not-allowed'
                : 'bg-verde/10 text-verde hover:bg-verde/20 border border-verde/20',
            )}
          >
            {geoLoading ? '…' : '📍'} Usar mi ubicación
          </button>
        )}
      </div>

      {geoError && (
        <p className="text-xs text-terracota px-3 py-1 bg-terracota/5">{geoError}</p>
      )}

      <MapContainer
        center={center}
        zoom={13}
        style={{ height, width: '100%' }}
        scrollWheelZoom
        className="z-0"
      >
        <LayersControl position="topright">
          <BaseLayer checked name="Calles">
            <TileLayer
              attribution="Tiles &copy; Esri"
              url={TILE_STREETS}
            />
          </BaseLayer>
          <BaseLayer name="Satélite">
            <TileLayer
              attribution="Tiles &copy; Esri"
              url={TILE_SATELLITE}
            />
          </BaseLayer>
        </LayersControl>

        {sedes.map((sede) => {
          const destacada = highlightId === sede.id;
          const mapsUrl = googleMapsPlace(sede.lat, sede.lng, sede.nombre);
          const dirUrl = googleMapsDirections(sede.lat, sede.lng, userLocation ?? undefined);
          return (
            <Marker
              key={sede.id}
              position={[sede.lat, sede.lng]}
              icon={createSedeIcon(sede.tiene_disponible, destacada)}
              zIndexOffset={destacada ? 1000 : 0}
            >
              <Popup>
                <div className="text-sm min-w-[200px]">
                  <strong className="font-display">{sede.nombre}</strong>
                  {destacada && (
                    <span className="ml-1.5 text-[10px] uppercase tracking-wide text-[#1a73e8] font-semibold">
                      Cercana
                    </span>
                  )}
                  <p className="text-xs text-gray-600 mt-1">{sede.direccion}</p>
                  {sede.horario && (
                    <p className="text-xs text-gray-500 mt-0.5">🕐 {sede.horario}</p>
                  )}
                  {sede.distancia_km != null && (
                    <p className="text-xs text-gray-700 mt-0.5">
                      ≈ {sede.distancia_km.toFixed(1)} km de ti
                    </p>
                  )}
                  {showAvailabilityLegend && (
                    <span
                      className={cn(
                        'inline-block mt-1.5 text-xs px-2 py-0.5 rounded-full font-medium',
                        sede.tiene_disponible
                          ? 'bg-blue-50 text-blue-800'
                          : 'bg-orange-100 text-orange-700',
                      )}
                    >
                      {sede.tiene_disponible ? '✓ Disponible' : '× No disponible'}
                    </span>
                  )}
                  <div className="flex flex-col gap-1 mt-2.5 pt-2 border-t border-gray-100">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#1a73e8] hover:underline"
                    >
                      Abrir en Google Maps ↗
                    </a>
                    <a
                      href={dirUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#1a73e8] hover:underline"
                    >
                      Cómo llegar ↗
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
            <Popup>
              <span className="text-sm">Tu ubicación</span>
            </Popup>
          </Marker>
        )}

        <MapAutoZoom sedes={sedes} userLocation={userLocation} />
      </MapContainer>
    </div>
  );
};

const MapAutoZoom: React.FC<{
  sedes: SedeMapaItem[];
  userLocation?: { lat: number; lng: number } | null;
}> = ({ sedes, userLocation }) => {
  const map = useMap();

  React.useEffect(() => {
    if (sedes.length === 0) return;
    const bounds = L.latLngBounds(
      sedes.map((s) => [s.lat, s.lng] as [number, number]),
    );
    if (userLocation) {
      bounds.extend([userLocation.lat, userLocation.lng]);
    }
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
  }, [map, sedes, userLocation]);

  return null;
};