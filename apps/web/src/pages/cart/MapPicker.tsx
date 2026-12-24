import 'leaflet/dist/leaflet.css';
import { inTashkent, TASHKENT_BOUNDS } from '@sofia/shared';
import L from 'leaflet';
import { LocateFixed } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../lib/i18n';

export interface Pin {
  lat: number;
  lng: number;
}

const icon = L.divIcon({ className: 'map-pin', iconSize: [28, 28], iconAnchor: [14, 28] });
const { south, west, north, east } = TASHKENT_BOUNDS;

export default function MapPicker({ pin, onPick }: { pin: Pin | null; onPick: (pin: Pin) => void }) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const marker = useRef<L.Marker>(null);
  const [problem, setProblem] = useState('');
  const [locating, setLocating] = useState(false);

  const pick = (lat: number, lng: number) => {
    if (!inTashkent(lat, lng)) return setProblem(t.cart.outside);
    setProblem('');
    onPick({ lat, lng });
  };
  const pickRef = useRef(pick);
  useEffect(() => void (pickRef.current = pick));

  useEffect(() => {
    const created = L.map(box.current!, {
      center: pin ?? [41.311, 69.28], zoom: pin ? 16 : 12, minZoom: 10, maxBounds: L.latLngBounds([south, west], [north, east]).pad(0.3),
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(created);
    created.on('click', (event) => pickRef.current(event.latlng.lat, event.latlng.lng));
    map.current = created;
    return () => {
      created.remove();
      map.current = null;
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the map is created once
  }, []);

  useEffect(() => {
    if (!map.current) return;
    if (!pin) {
      marker.current?.remove();
      marker.current = null;
    } else if (marker.current) marker.current.setLatLng(pin);
    else marker.current = L.marker(pin, { icon, keyboard: false }).addTo(map.current);
  }, [pin]);

  function locate() {
    if (!navigator.geolocation) return setProblem(t.cart.locateFailed);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        pick(coords.latitude, coords.longitude);
        if (inTashkent(coords.latitude, coords.longitude)) map.current?.setView([coords.latitude, coords.longitude], 17);
      },
      () => {
        setLocating(false);
        setProblem(t.cart.locateFailed);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="map">
      <p className="field-hint">{t.cart.mapHint}</p>
      <div ref={box} className="map-box" />
      <button type="button" className="button secondary" onClick={locate} disabled={locating}>
        <LocateFixed aria-hidden="true" />{t.cart.locate}
      </button>
      {problem && <p className="field-error" role="alert">{problem}</p>}
    </div>
  );
}
