const express = require('express');
const router = express.Router();

const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const complaintUpload = require("../middleware/complaintUploadMiddleware");

const { getResidentDashboardCounts } = require('../controllers/resident/dashboardController');
const { registerResidentSelf } = require('../controllers/resident/registrationController');
const { getAnnouncement } = require('../controllers/resident/announcementController');
const { submitComplaint, getMyComplaint, updateComplaint, addResidentComment, submitFeedback } = require('../controllers/resident/complaintController');
// const { makePayment, getPaymentHistory} = require('../controllers/resident/paymentController');
const { bookAminity, cancelBooking, getMyBooking, getAmenitiesByResident } = require('../controllers/resident/amenityController');
const { getProfile, updateProfile} = require('../controllers/resident/profileController');
const { getDocuments, downloadDocument } = require('../controllers/resident/documentcontoller');
const { getMeetingsByResident, rsvpMeeting, joinMeeting } = require('../controllers/resident/meetingController');
const { getMyInvoices, initiatePayment, paymentSuccess, downloadReceipt, getPaymentHistory, cancelPayment } = require("../controllers/resident/paymentController");
const { getFinancialLedger, exportFinancialLedger } = require("../controllers/resident/expenseController");
const { getNotification, getUnreadCount, markAsRead, markAllAsRead } = require('../controllers/resident/notificationController');
const {votePoll, getPolls } = require('../controllers/resident/pollController');

//-----------------Register-------------------
router.post("/register", registerResidentSelf);

//----------------------Dashboard-----------------
router.get('/dashboard/counts', protect, authorizeRoles("resident"), getResidentDashboardCounts);

//----------Announcement-----------------
router.get("/getannouncements", protect, authorizeRoles("resident"), getAnnouncement);

//--------------Complaints--------------------
router.post("/submitcomplaint", protect, authorizeRoles("resident"), complaintUpload.array("images", 4), submitComplaint);
router.get("/getmycomplaint", protect, authorizeRoles("resident"), getMyComplaint);
router.put("/updatecompalint/:id", protect, authorizeRoles("resident"), updateComplaint);
router.post("/complaints/:id/comments", protect, authorizeRoles("resident"), complaintUpload.array("images", 4), addResidentComment);
router.put("/complaints/:id/feedback", protect, authorizeRoles("resident"), submitFeedback);

// //------------------Payment--------------
// router.post("/makepayment", makePayment);

//-----------------Amenities-----------------
router.post("/bookamenity",protect, authorizeRoles("resident"), bookAminity);
router.put("/cancelbooking/:id", protect, authorizeRoles("resident"), cancelBooking);
router.get("/getmybookamenity",protect, authorizeRoles("resident"), getMyBooking);
router.get('/getamenitiesbyresident',protect, authorizeRoles("resident"), getAmenitiesByResident);

//-----------------Profile-----------------
router.put("/updateprofile",protect, authorizeRoles("resident"), updateProfile);
router.get("/getmyprofile",protect, authorizeRoles("resident"), getProfile);

//-----------------Document-----------------
router.get("/documents",protect, authorizeRoles("resident"), getDocuments);
router.get("/downloaddocument/:id",protect, authorizeRoles("resident"), downloadDocument);

//-----------------Meeting-----------------
router.get("/getmeetingbyresident",protect, authorizeRoles("resident"), getMeetingsByResident);
router.put("/meetings/rsvp/:id",protect, authorizeRoles("resident"), rsvpMeeting);
router.get("/meetings/join/:id",protect, authorizeRoles("resident"), joinMeeting);

//--------------------Payment & Financial Ledger------------------
router.get("/financial-ledger", protect, authorizeRoles("resident"), getFinancialLedger);
router.get("/financial-ledger/export", protect, authorizeRoles("resident"), exportFinancialLedger);
router.get("/invoices", protect, authorizeRoles("resident"), getMyInvoices);
router.post("/payment/initiate",protect, authorizeRoles("resident"), initiatePayment);
router.put("/payment/:id/success",protect, authorizeRoles("resident"), paymentSuccess);
router.get("/payment/receipt/:transactionId",protect, authorizeRoles("resident"), downloadReceipt);   
router.get("/getpaymenthistory",protect, authorizeRoles("resident"), getPaymentHistory);
router.put("/payment/:id/cancel", protect, authorizeRoles("resident"), cancelPayment);

//--------------------Notification----------------------
router.get("/getnotification", protect, authorizeRoles("resident"), getNotification);
router.get("/notifications/unread-count", protect, authorizeRoles("resident"), getUnreadCount);
router.put("/notifications/read-all", protect, authorizeRoles("resident"), markAllAsRead);
router.put("/notifications/:id/read", protect, authorizeRoles("resident"), markAsRead);

//----------------------Poll Vote------------------------
router.get('/getpolls', protect, authorizeRoles("resident"), getPolls);
router.post('/votepoll/:id', protect, authorizeRoles("resident"), votePoll);

module.exports = router;