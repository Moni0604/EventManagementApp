import React, { useState, useEffect } from "react";
import axios from "axios";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

function MapUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2 && center[0] !== 0 && center[1] !== 0) {
      map.setView(center, map.getZoom() > 10 ? map.getZoom() : 12);
    }
  }, [center, map]);
  return null;
}

const DEFAULT_CENTER = [13.0827, 80.2707];

export default function App() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({
    title: "",
    date: "",
    location: "",
    description: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [formCoordinates, setFormCoordinates] = useState(DEFAULT_CENTER);

  const API = "http://localhost:5000/events";

  const fetchCoordinates = async (address) => {
    if (!address) return DEFAULT_CENTER;
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`
      );
      const data = await response.json();
      if (data && data.length > 0) {
        return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      }
      return DEFAULT_CENTER;
    } catch (error) {
      console.error("Error fetching coordinates:", error);
      return DEFAULT_CENTER;
    }
  };

  const fetchEvents = async () => {
    try {
      const res = await axios.get(API);
      setEvents(res.data);
    } catch (err) {
      console.error("Error fetching events:", err);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (form.location.trim() !== "") {
        const updateFormCoords = async () => {
          const coords = await fetchCoordinates(form.location);
          setFormCoordinates(coords);
        };
        updateFormCoords();
      } else {
        setFormCoordinates(DEFAULT_CENTER);
      }
    }, 800);

    return () => clearTimeout(delayDebounceFn);
  }, [form.location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, lat: formCoordinates[0], lon: formCoordinates[1] };

      if (editingId) {
        await axios.put(`${API}/${editingId}`, payload);
        setEditingId(null);
      } else {
        await axios.post(API, payload);
      }

      setForm({ title: "", date: "", location: "", description: "" });
      setFormCoordinates(DEFAULT_CENTER);

      fetchEvents();
    } catch (err) {
      console.error("Error saving event:", err);
    }
  };

  const handleEdit = async (event) => {
    setForm(event);
    setEditingId(event._id);
    const coords = [event.lat, event.lon];
    setFormCoordinates(coords);
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/${id}`);

      if (editingId === id) {
        setForm({ title: "", date: "", location: "", description: "" });
        setEditingId(null);
        setFormCoordinates(DEFAULT_CENTER);
      }

      fetchEvents();
    } catch (err) {
      console.error("Error deleting event:", err);
    }
  };

  return (
    <>
      <style>{`
        body {
          background: #fef6e4;
          margin: 0;
          padding: 0;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        input, button {
          transition: all 0.3s ease;
        }
        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: invert(38%) sepia(84%) saturate(470%) hue-rotate(170deg) brightness(95%) contrast(85%);
          cursor: pointer;
        }
        input[type="date"] {
          background-color: #fff;
          border: 1.8px solid #a2d2ff;
          color: #034078;
        }
        input[type="text"], input[type="date"] {
          border-radius: 8px;
          padding: 9px 12px;
          font-size: 15px;
          box-shadow: 0 0 15px #caf0f8a3;
        }
        input[type="text"]:focus, input[type="date"]:focus {
          outline: none;
          border-color: #0077b6;
          box-shadow: 0 0 15px #0096c7;
          background-color: #e0f7fa;
          color: #023e8a;
        }
        button {
          padding: 10px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(45deg, #90e0ef, #00b4d8);
          color: white;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 4px 12px #0077b6aa;
        }
        button:hover {
          background: linear-gradient(45deg, #48cae4, #016795);
          transform: scale(1.05);
          box-shadow: 0 6px 15px #0096c7cc;
        }
        h1 {
          color: #0077b6;
          text-align: center;
          font-size: 24px;
          margin-bottom: 18px;
          letter-spacing: 0.1em;
          text-shadow: 0 1px 4px #ade8f4cc;
        }
        ul {
          padding: 0;
          margin-top: 20px;
        }
        li {
          list-style: none;
          margin-bottom: 15px;
          background-color: #caf0f8;
          padding: 14px 18px;
          border-radius: 14px;
          box-shadow: 0 4px 10px #90e0efcc;
          color: #0077b6;
          font-size: 15px;
        }
        li h3 {
          margin: 0 0 6px 0;
          font-weight: 700;
          color: #0077b6;
        }
        li p {
          margin: 0 0 5px 0;
          font-weight: 500;
          color: #023e8a;
        }
        .button-edit, .button-delete {
          padding: 6px 14px;
          border-radius: 10px;
          border: none;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.3s ease;
          margin-right: 10px;
          font-size: 14px;
        }
        .button-edit {
          background: #90e0ef;
          color: #0077b6;
          box-shadow: 0 3px 8px #72c9e7cc;
        }
        .button-edit:hover {
          background: #48cae4;
          transform: scale(1.06);
          box-shadow: 0 6px 14px #48cae4cc;
        }
        .button-delete {
          background: #ef4565;
          color: white;
          box-shadow: 0 3px 8px #d6334ecc;
        }
        .button-delete:hover {
          background: #c42c4e;
          transform: scale(1.06);
          box-shadow: 0 6px 14px #c42c4ecc;
        }
        .form-container {
          max-width: 600px;
          margin: 15px auto;
          padding: 20px;
          background: white;
          border-radius: 16px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.1);
        }
        .map-container {
          height: 300px;
          width: 100%;
          margin-bottom: 25px;
          border-radius: 16px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.15);
        }
      `}</style>

      <div className="form-container">
        <h1>Event Management</h1>

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}
        >
          <input
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
          <input
            placeholder="Location (e.g. Mumbai)"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            required
          />
          <input
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          <button type="submit">{editingId ? "Update Event" : "Add Event"}</button>
        </form>

        <MapContainer center={formCoordinates} zoom={7} className="map-container">
          <MapUpdater center={formCoordinates} />
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          {form.location.trim() && formCoordinates[0] !== DEFAULT_CENTER[0] && (
            <Marker position={formCoordinates}>
              <Popup>
                <b>Preview:</b> {form.location}
              </Popup>
            </Marker>
          )}
          {events.map((event) => (
            <Marker key={event._id} position={[event.lat, event.lon]}>
              <Popup>
                <b>{event.title}</b>
                <br />
                {event.location} on {event.date}
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        <ul>
          {events.map((event) => (
            <li key={event._id}>
              <h3>{event.title}</h3>
              <p>
                Date: {event.date} | Location: {event.location}
              </p>
              <p>{event.description}</p>
              <div>
                <button
                  onClick={() => handleEdit(event)}
                  className="button-edit"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(event._id)}
                  className="button-delete"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
