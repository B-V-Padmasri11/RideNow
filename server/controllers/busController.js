import Bus from '../models/Bus.js';
import h from '../utils/h.js';

// Andariki: buses list
export const listBuses = h(async (req, res) => {
  const buses = await Bus.find().sort('date time');
  res.json({ success: true, data: buses });
});

// Operator / admin: kotha bus schedule add cheyadam
export const addBus = h(async (req, res) => {
  if (!['operator', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Operators only' });
  }

  const { name, from, to, date, time, price, seats } = req.body;
  if (!name || !from || !to || !date || !time || !price || !seats) {
    return res.status(400).json({ success: false, message: 'Fill all fields' });
  }

  const bus = await Bus.create({ name, from, to, date, time, price, seats, operator: req.user._id });
  res.status(201).json({ success: true, data: bus });
});

// Rider: seat book cheyadam
export const bookSeat = h(async (req, res) => {
  const seat = Number(req.body.seat);
  const bus = await Bus.findById(req.params.id);

  if (!bus || !Number.isInteger(seat) || seat < 1 || seat > bus.seats) {
    return res.status(400).json({ success: false, message: 'Invalid seat' });
  }

  // Okate query lo check + book, kabatti iddaru okate seat teesukoleru
  const updated = await Bus.findOneAndUpdate(
    { _id: bus._id, 'booked.seat': { $ne: seat } },
    { $push: { booked: { seat, user: req.user._id } } },
    { new: true }
  );

  if (!updated) {
    return res.status(400).json({ success: false, message: 'Seat already booked' });
  }
  res.json({ success: true, data: updated });
});