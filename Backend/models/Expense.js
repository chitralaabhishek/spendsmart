const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  amount:   { type: Number, required: true },
  category: { type: String, required: true, enum: ['Food','Transport','Books','Entertainment','Medical','Shopping','Others'] },
  mode:     { type: String, required: true, enum: ['Cash','UPI','Card'] },
  note:     { type: String, default: '' },
  date:     { type: String, required: true }
}, { timestamps: true });
module.exports = mongoose.model('Expense', schema);