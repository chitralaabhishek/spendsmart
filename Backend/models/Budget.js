const mongoose = require('mongoose');
const schema = new mongoose.Schema({ amount: { type: Number, default: 8000 } }, { timestamps: true });
module.exports = mongoose.model('Budget', schema);