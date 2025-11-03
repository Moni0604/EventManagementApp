const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const axios = require("axios");
const Event = require("./models/Event");

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect("mongodb://localhost:27017/eventdb", {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log("MongoDB connected"))
.catch(err => console.error("MongoDB connection error:", err));

// Default coords in case parsing fails
const DEFAULT_COORDS = { lat: 13.0827, lon: 80.2707 };

// Helper: geocode address (OpenStreetMap Nominatim)
async function fetchCoordinates(address) {
  if (!address || address.trim() === "") {
    return DEFAULT_COORDS;
  }
  try {
    const response = await axios.get(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`
    );
    if (response.data && response.data.length > 0) {
      return {
        lat: parseFloat(response.data[0].lat),
        lon: parseFloat(response.data[0].lon)
      };
    }
    return DEFAULT_COORDS;
  } catch (error) {
    console.error("Error fetching coordinates:", error.message);
    return DEFAULT_COORDS;
  }
}

// Routes

app.get("/events", async (req, res) => {
  try {
    const events = await Event.find().sort({ createdAt: -1 });
    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

app.post("/events", async (req, res) => {
  try {
    const { location, ...rest } = req.body;
    // Try to parse lat/lon from the location string if GitHub maps url
    let lat, lon;
    // If the client already computed lat/lon, trust it
    if (req.body.lat != null && req.body.lon != null) {
      lat = req.body.lat;
      lon = req.body.lon;
    } else {
      const coords = await fetchCoordinates(location);
      lat = coords.lat;
      lon = coords.lon;
    }
    const newEvent = new Event({
      ...rest,
      location,
      lat,
      lon
    });
    await newEvent.save();
    res.status(201).json(newEvent);
  } catch (err) {
    console.error("Error creating event:", err);
    res.status(400).send("Bad request");
  }
});

app.put("/events/:id", async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (req.body.location) {
      // If location changed or no lat/lon provided, re-geocode
      if (req.body.lat == null || req.body.lon == null) {
        const coords = await fetchCoordinates(req.body.location);
        updateData.lat = coords.lat;
        updateData.lon = coords.lon;
      }
    }
    const updated = await Event.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json(updated);
  } catch (err) {
    console.error("Error updating event:", err);
    res.status(400).send("Bad request");
  }
});

app.delete("/events/:id", async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    console.error("Error deleting event:", err);
    res.status(500).send("Server error");
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
