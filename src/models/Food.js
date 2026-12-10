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

// Text index powers ?search=; category index speeds up ?category= filters.
foodSchema.index({ name: 'text', description: 'text' });
foodSchema.index({ category: 1 });

module.exports = mongoose.model('Food', foodSchema);
