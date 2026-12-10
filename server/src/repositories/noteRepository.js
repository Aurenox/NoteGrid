import Note from '../models/Note.js';

export const noteRepository = {
  list() {
    return Note.find().sort({ updatedAt: -1 });
  },
  get(id) {
    return Note.findById(id);
  },
  create(data) {
    return Note.create(data);
  },
  update(id, data) {
    return Note.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
  },
  remove(id) {
    return Note.findByIdAndDelete(id);
  },
};
