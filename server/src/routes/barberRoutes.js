const express = require('express');
const {
  getBarbers,
  getBarber,
  createBarber,
  updateBarber,
  deleteBarber,
} = require('../controllers/barberController');
const { getBarberReviews, createBarberReview } = require('../controllers/reviewController');
const { protect, authorize } = require('../middlewares/auth');
const { validate, createBarberSchema, updateBarberSchema, createReviewSchema } = require('../middlewares/validators');

const router = express.Router();

router.route('/')
  .get(getBarbers)
  .post(protect, authorize('admin'), validate(createBarberSchema), createBarber);

router.route('/:id/reviews')
  .get(getBarberReviews)
  .post(protect, validate(createReviewSchema), createBarberReview);

router.route('/:id')
  .get(getBarber)
  .put(protect, authorize('admin'), validate(updateBarberSchema), updateBarber)
  .delete(protect, authorize('admin'), deleteBarber);

module.exports = router;

