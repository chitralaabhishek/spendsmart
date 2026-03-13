const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name:   { type: String, required: true },
  target: { type: Number, required: true },
  saved:  { type: Number, default: 0 }
}, { timestamps: true });
module.exports = mongoose.model('Savings', schema);