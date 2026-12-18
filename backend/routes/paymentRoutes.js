const express = require('express');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createPaymentSchema, analyseReleveSchema, confirmerReleveSchema } = require('../validators/paymentValidators');
const controller = require('../controllers/paymentController');
const pdfController = require('../controllers/pdfController');
const router = express.Router();

router.use(auth);

router.get('/stats', controller.getPaymentsStats);
router.get('/', controller.getPayments);
router.post('/', validate(createPaymentSchema), controller.createPayment);
router.post('/reconcile/analyse', validate(analyseReleveSchema), controller.analyseReleve);
router.post('/reconcile/confirm', validate(confirmerReleveSchema), controller.confirmerReleve);
router.delete('/:id', controller.deletePayment);
router.get('/:paymentId/recu', pdfController.paymentReceiptPdf);

module.exports = router;
