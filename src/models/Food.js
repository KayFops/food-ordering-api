const mongoose = require('mongoose');

const foodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500 },
    price: { type: Number, required: true, min: 0.01 }, // in Naira
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    imageUrl: { type: String, trim: true },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

// Speeds up ?category= filters and the default "available meals" listing.
foodSchema.index({ category: 1, isAvailable: 1 });
foodSchema.index({ name: 1 });

module.exports = mongoose.model('Food', foodSchema);
