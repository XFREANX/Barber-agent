const Barber = require('../models/Barber');
const Review = require('../models/Review');

// Public shape: never expose the reviewer's user id
const toPublic = (r) => ({
  _id: r._id,
  userName: r.userName,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.createdAt,
});

// @desc    List reviews for a barber
// @route   GET /api/barbers/:id/reviews
exports.getBarberReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ barber: req.params.id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: reviews.length, data: reviews.map(toPublic) });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a review for a barber (one per user per barber)
// @route   POST /api/barbers/:id/reviews
exports.createBarberReview = async (req, res, next) => {
  try {
    const barber = await Barber.findById(req.params.id);
    if (!barber) {
      return res.status(404).json({ success: false, error: 'Barber not found' });
    }

    const existing = await Review.findOne({ barber: barber._id, user: req.user._id });
    if (existing) {
      return res.status(409).json({ success: false, error: 'You have already reviewed this barber' });
    }

    const { rating, comment } = req.body;
    const review = await Review.create({
      barber: barber._id,
      user: req.user._id,
      userName: req.user.name,
      rating,
      comment,
    });

    res.status(201).json({ success: true, data: toPublic(review) });
  } catch (error) {
    next(error);
  }
};
