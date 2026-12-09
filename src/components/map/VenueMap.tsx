import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LocalVendor } from '../../types';
import { formatINR } from '../../utils/formatters';

interface VenueMapProps {
  center: { lat: number; lon: number };
  vendors: LocalVendor[];
  selectedVendorId?: string | null;
  onSelectVendor?: (vendor: LocalVendor) => void;
  heightClass?: string;
}

export const VenueMap: React.FC<VenueMapProps> = ({
  center,
  vendors,
  selectedVendorId,
  onSelectVendor,
  heightClass = 'h-72',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Clean up existing instance before re-initializing
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(el, {
      center: [center.lat, center.lon],
      zoom: 13,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    // CartoDB Voyager light tiles (clean white/sky aesthetic, reliable CORS)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    // City center marker
    L.circleMarker([center.lat, center.lon], {
      radius: 8,
      color: '#6366F1',
      fillColor: '#6366F1',
      fillOpacity: 0.9,
      weight: 2,
    })
      .addTo(map)
      .bindPopup('<strong>Search Center</strong>');

    const bounds = L.latLngBounds([[center.lat, center.lon]]);

    vendors.forEach((v) => {
      if (!Number.isFinite(v.lat) || !Number.isFinite(v.lon)) return;
      const isSelected = selectedVendorId === v.id;
      const marker = L.circleMarker([v.lat, v.lon], {
        radius: isSelected ? 10 : 8,
        color: isSelected ? '#218653' : '#0284C7',
        fillColor: isSelected ? '#218653' : '#0EA5E9',
        fillOpacity: 0.92,
        weight: 2.5,
      }).addTo(map);

      const estText = v.estimatedCostINR ? `Est. ${formatINR(v.estimatedCostINR)}` : 'Quote pending';
      marker.bindPopup(
        `<div style="font-family:Inter,sans-serif;min-width:160px;">
          <div style="font-weight:700;font-size:12px;color:#0F172A;">${v.name}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">${v.distanceKm ?? '?'} km • ${estText}</div>
          <div style="font-size:10px;color:#64748B;margin-top:2px;">${v.address}</div>
        </div>`
      );

      if (onSelectVendor) {
        marker.on('click', () => onSelectVendor(v));
      }

      bounds.extend([v.lat, v.lon]);
    });

    if (vendors.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }

    // Ensure proper sizing if rendered inside animated containers
    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [center.lat, center.lon, vendors, selectedVendorId, onSelectVendor]);

  return <div ref={containerRef} className={`w-full ${heightClass} z-0`} />;
};
