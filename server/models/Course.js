const mongoose = require("mongoose");

const MAX_CLASSES_PER_DAY = 12;

const dayField = {
  type: Number,
  default: 0,
  min: 0,
  max: MAX_CLASSES_PER_DAY,
  validate: { validator: Number.isInteger, message: "Class count must be a whole number" },
};

const courseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    code: { type: String, required: true, trim: true, maxlength: 20 },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    schedule: {
      monday: dayField,
      tuesday: dayField,
      wednesday: dayField,
      thursday: dayField,
      friday: dayField,
      saturday: dayField,
      sunday: dayField,
    },
  },
  { timestamps: true }
);

courseSchema.statics.MAX_CLASSES_PER_DAY = MAX_CLASSES_PER_DAY;

module.exports = mongoose.model("Course", courseSchema);
