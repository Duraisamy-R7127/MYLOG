const mongoose = require('mongoose');

const dataStructureCategorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: 100,
    },
    description: { type: String, trim: true, default: '' },
    isDefault: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

dataStructureCategorySchema.index({ userId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('DataStructureCategory', dataStructureCategorySchema);
