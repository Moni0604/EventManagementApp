const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
  title: String,
  date: String,
  location: String,
  description: String,
  lat: Number,
  lon: Number
}, { timestamps: true });

module.exports = mongoose.model("Event", eventSchema);
