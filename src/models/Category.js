const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 50 },
    description: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true, versionKey: false },
);

module.exports = mongoose.model('Category', categorySchema);
