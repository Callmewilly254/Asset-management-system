import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Layout from "../components/layout/Layout";
import { getAssets } from "../services/assetsApi";
import { getAuthHeaders } from "../services/authHeaders";

const API = "http://localhost:5051";

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...getAuthHeaders(),
    },
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const text = await res.text();
      if (text) {
        try {
          const j = JSON.parse(text);
          message = j.message || j.detail || j.title || text;
        } catch {
          message = text;
        }
      }
    } catch {}
    throw new Error(message);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const asUtc = (v) => new Date(String(v).endsWith("Z") ? v : v + "Z");

const EMPTY_FORM = { assetId: "", deviceType: "Phone", imei1: "", imei2: "", iccid: "" };

const box = { background: "#fff", padding: 20, borderRadius: 12 };
const input = { padding: 8, border: "1px solid #D1D5DB", borderRadius: 6 };
const btn = {
  padding: "8px 16px", border: "none", borderRadius: 8,
  background: "#C8102E", color: "#fff", cursor: "pointer",
};

export default function DeviceTracker() {
  const mapEl = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  const [devices, setDevices] = useState([]);
  const [assets, setAssets] = useState([]);
  const [deviceId, setDeviceId] = useState("");
  const [pings, setPings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [searchMsg, setSearchMsg] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [createdKey, setCreatedKey] = useState("");

  const assetById = Object.fromEntries(assets.map((a) => [a.id, a]));
  const deviceLabel = (d) =>
    `#${d.id} ${assetById[d.assetId]?.name ?? "Asset"} (${d.assetSerialNumber}) - ${d.deviceType} - ${d.status}`;
  const selectedDevice = devices.find((d) => String(d.id) === deviceId);

  // Create the map once
  useEffect(() => {
    map.current = L.map(mapEl.current).setView([-1.2921, 36.8219], 12); // Nairobi
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);

    return () => {
      map.current.remove();
      map.current = null;
    };
  }, []);

  async function loadDevices(selectId) {
    try {
      const list = await apiRequest("/api/devices");
      setDevices(list);
      if (selectId) setDeviceId(String(selectId));
      else if (list.length > 0) setDeviceId((cur) => cur || String(list[0].id));
    } catch (e) {
      setError(e.message);
    }
  }

  // Load devices and assets
  useEffect(() => {
    loadDevices();
    getAssets().then(setAssets).catch(() => {});
  }, []);

  // Load pings and alerts for the selected device, refreshing every 10 seconds
  useEffect(() => {
    if (!deviceId) return;
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        const [p, a] = await Promise.all([
          apiRequest(`/api/devices/${deviceId}/locations?limit=200`),
          apiRequest(`/api/devices/${deviceId}/alerts`),
        ]);
        if (cancelled) return;
        setPings(p);
        setAlerts(a);
        setError("");
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    const timer = setInterval(load, 10000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [deviceId]);

  // Redraw the trail and latest position
  useEffect(() => {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    if (pings.length === 0) return;

    // API returns newest first; the trail should run oldest to newest
    const points = [...pings].reverse().map((p) => [p.latitude, p.longitude]);
    L.polyline(points, { color: "#C8102E", weight: 3 }).addTo(layer.current);

    const latest = pings[0];
    const flagged =
      selectedDevice && (selectedDevice.status === "Lost" || selectedDevice.status === "Stolen");

    L.circleMarker([latest.latitude, latest.longitude], {
      radius: 9,
      color: flagged ? "#dc2626" : "#16a34a",
      fillOpacity: 0.8,
    })
      .bindPopup(
        `Last seen: ${asUtc(latest.recordedAt).toLocaleString()}<br/>` +
          `Accuracy: ${latest.accuracyMeters ?? "unknown"} m`
      )
      .addTo(layer.current);

    map.current.fitBounds(L.latLngBounds(points).pad(0.3), { maxZoom: 16 });
  }, [pings, devices, deviceId]);

  async function handleSearch(e) {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    setSearchMsg("");
    try {
      const results = await apiRequest(`/api/devices/search?q=${encodeURIComponent(q)}`);
      if (!results || results.length === 0) {
        setSearchMsg("No tracked device found for that serial number or IMEI.");
        return;
      }
      setDeviceId(String(results[0].id));
      if (results.length > 1) {
        setSearchMsg(`${results.length} devices match. Showing the first one; the others are in the dropdown.`);
      }
    } catch (err) {
      setSearchMsg(err.message);
    }
  }

  function openForm() {
    setForm(EMPTY_FORM);
    setFormError("");
    setCreatedKey("");
    setShowForm(true);
  }

  async function handleRegister(e) {
    e.preventDefault();
    if (!form.assetId) return setFormError("Please choose an asset.");
    if (form.deviceType === "Phone" && !form.imei1.trim())
      return setFormError("A phone needs its IMEI. Dial *#06# on the phone to see it.");

    const asset = assetById[Number(form.assetId)];
    setSaving(true);
    setFormError("");
    try {
      const created = await apiRequest("/api/devices", {
        method: "POST",
        body: JSON.stringify({
          assetId: Number(form.assetId),
          deviceType: form.deviceType,
          imei1: form.imei1.trim() || null,
          imei2: form.imei2.trim() || null,
          serialNumber: asset?.serialNumber ?? null,   // taken from the asset
          iccid: form.iccid.trim() || null,
        }),
      });
      setCreatedKey(created.apiKey || "");
      await loadDevices(created.id);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const open = alerts.filter((a) => !a.resolvedAt);

  return (
    <Layout>
      <div style={box}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0 }}>Device Tracker</h2>
          <button style={btn} onClick={openForm}>+ Register Device</button>
        </div>

        <form onSubmit={handleSearch} style={{ display: "flex", gap: 8, margin: "16px 0 4px", flexWrap: "wrap" }}>
          <input
            style={{ ...input, flex: 1, minWidth: 220 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find by serial number or IMEI"
          />
          <button type="submit" style={btn}>Search</button>
        </form>
        {searchMsg && <p style={{ color: "#C8102E", margin: "4px 0" }}>{searchMsg}</p>}

        <div style={{ margin: "12px 0" }}>
          <label>
            Device:{" "}
            <select style={input} value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{deviceLabel(d)}</option>
              ))}
            </select>
          </label>
          {loading && <span style={{ marginLeft: 8 }}>Refreshing...</span>}
        </div>

        {selectedDevice && (
          <div style={{ background: "#F5F7FA", borderRadius: 8, padding: 12, marginBottom: 12, lineHeight: 1.7 }}>
            <strong>{assetById[selectedDevice.assetId]?.name ?? "Asset"}</strong>
            {" · "}Asset serial: {selectedDevice.assetSerialNumber}
            {" · "}Type: {selectedDevice.deviceType}
            <br />
            IMEI 1: {selectedDevice.imei1 || "-"} {" · "} IMEI 2: {selectedDevice.imei2 || "-"}
            {" · "}Status: {selectedDevice.status}
            {" · "}Last seen: {selectedDevice.lastSeenAt ? asUtc(selectedDevice.lastSeenAt).toLocaleString() : "never"}
          </div>
        )}

        {error && <p style={{ color: "#dc2626" }}>{error}</p>}
        {devices.length === 0 && !error && (
          <p>No devices registered yet. Click "Register Device" to link a device to an asset.</p>
        )}

        {open.length > 0 && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: 8, marginBottom: 12 }}>
            <strong>{open.length} open alert(s)</strong>
            <ul>
              {open.map((a) => (
                <li key={a.id}>{a.type}: {a.details}</li>
              ))}
            </ul>
          </div>
        )}

        <div ref={mapEl} style={{ height: 500, width: "100%" }} />
        <p>{pings.length} location point(s) loaded. Updates every 10 seconds.</p>
      </div>

      {showForm && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 1000,
          display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
        }}>
          <form onSubmit={handleRegister} style={{
            background: "#fff", borderRadius: 12, borderTop: "5px solid #C8102E",
            padding: 24, width: 460, maxWidth: "100%", maxHeight: "90vh", overflowY: "auto",
            display: "flex", flexDirection: "column", gap: 12, boxSizing: "border-box",
          }}>
            <h3 style={{ margin: 0, color: "#C8102E" }}>Register Device</h3>

            {formError && <p style={{ color: "#C8102E", margin: 0 }}>{formError}</p>}

            {createdKey ? (
              <>
                <p style={{ margin: 0 }}>
                  <strong>Device registered.</strong> Copy this key now. It is shown only once,
                  and the device needs it to send its location:
                </p>
                <textarea readOnly value={createdKey} style={{ ...input, height: 80, fontFamily: "monospace" }} />
                <div style={{ textAlign: "right" }}>
                  <button type="button" style={btn} onClick={() => setShowForm(false)}>Done</button>
                </div>
              </>
            ) : (
              <>
                <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  Asset
                  <select style={input} value={form.assetId}
                          onChange={(e) => setForm({ ...form, assetId: e.target.value })}>
                    <option value="">Select an asset</option>
                    {assets.filter((a) => a.status !== "Disposed").map((a) => (
                      <option key={a.id} value={a.id}>{a.name} ({a.serialNumber})</option>
                    ))}
                  </select>
                </label>

                {form.assetId && (
                  <p style={{ margin: 0, fontSize: 13, color: "#6B7280" }}>
                    Serial number (from the asset): <b>{assetById[Number(form.assetId)]?.serialNumber}</b>
                  </p>
                )}

                <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  Device type
                  <select style={input} value={form.deviceType}
                          onChange={(e) => setForm({ ...form, deviceType: e.target.value })}>
                    <option value="Phone">Phone</option>
                    <option value="GpsTracker">GPS tracker</option>
                    <option value="BleTag">Bluetooth tag</option>
                  </select>
                </label>

                <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  IMEI 1 {form.deviceType === "Phone" ? "" : "(optional)"}
                  <input style={input} maxLength={15} value={form.imei1}
                         onChange={(e) => setForm({ ...form, imei1: e.target.value })}
                         placeholder="15 digits (dial *#06# on the phone)" />
                </label>

                <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  IMEI 2 (optional, dual-SIM phones)
                  <input style={input} maxLength={15} value={form.imei2}
                         onChange={(e) => setForm({ ...form, imei2: e.target.value })} />
                </label>

                <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  SIM card number / ICCID (optional)
                  <input style={input} maxLength={25} value={form.iccid}
                         onChange={(e) => setForm({ ...form, iccid: e.target.value })} />
                </label>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                  <button type="button" style={{ ...btn, background: "#E5E7EB", color: "#1F1F1F" }}
                          onClick={() => setShowForm(false)}>Cancel</button>
                  <button type="submit" style={btn} disabled={saving}>
                    {saving ? "Saving..." : "Register"}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </Layout>
  );
}