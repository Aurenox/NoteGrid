import mongoose from 'mongoose';

export const categories = ['Personal', 'Work', 'Study'];

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  content: { type: String, default: '', maxlength: 20000 },
  category: { type: String, enum: categories, default: 'Personal', index: true },
  tags: { type: [String], default: [] },
  pinned: { type: Boolean, default: false },
}, { timestamps: true, versionKey: false });

noteSchema.index({ pinned: -1, updatedAt: -1 });

noteSchema.set('toJSON', {
  transform(_doc, result) {
    result.id = result._id.toString();
    delete result._id;
    return result;
  }
});

export default mongoose.model('Note', noteSchema);
