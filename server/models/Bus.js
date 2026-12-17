import mongoose from 'mongoose';

const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

const busSchema = new mongoose.Schema({
  operator: userRef,
  name: String,
  from: String,
  to: String,
  date: String,
  time: String,
  price: { type: Number, min: 1 },
  seats: { type: Number, min: 1, max: 60 },
  booked: [{ seat: Number, user: userRef, _id: false }]
});

export default mongoose.model('Bus', busSchema);