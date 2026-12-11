const reservationInquiry = require('../lib/reservation-inquiry.cjs');

module.exports = (req, res) => reservationInquiry(req, res, process.env);
