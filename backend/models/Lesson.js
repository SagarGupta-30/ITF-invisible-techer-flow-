import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema({
  userId: {
    type: String,
    default: null,
    index: true
  },
  contentHash: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  title: {
    type: String,
    default: "SmartBoard Lesson"
  },
  topic: {
    type: String,
    default: "Physics Kinematics"
  },
  imageUrl: {
    type: String,
    required: true
  },
  audioUrl: {
    type: String,
    required: true
  },
  imageDataUrl: {
    type: String,
    default: ""
  },
  source: {
    type: String,
    default: "mock-backend-core"
  },
  totalDuration: {
    type: Number,
    default: 55
  },
  actions: {
    type: Array,
    default: []
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Avoid OverwriteModelError in watch / dev mode
const Lesson = mongoose.models.Lesson || mongoose.model('Lesson', lessonSchema);

export default Lesson;
