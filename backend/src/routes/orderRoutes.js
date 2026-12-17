import express from 'express';
import * as orderController from '../controllers/orderController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// Wszystkie endpointy wymagają autoryzacji
router.use(authenticate);

// POST /orders - Utwórz zamówienie
router.post('/', orderController.createOrder);

// GET /orders - Historia zamówień
router.get('/', orderController.getOrders);

// GET /orders/:orderId - Szczegóły zamówienia
router.get('/:orderId', orderController.getOrderById);

// GET /orders/:orderId/invoice - Faktura (HTML)
router.get('/:orderId/invoice', orderController.getInvoice);

export default router;

