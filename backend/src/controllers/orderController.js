import * as orderService from '../services/orderService.js';

/**
 * POST /orders
 * Utwórz zamówienie (finalizacja zakupu)
 */
export async function createOrder(req, res, next) {
  try {
    const userId = req.user.userId;
    const { courseIds, couponCode } = req.body;

    if (!courseIds || !Array.isArray(courseIds) || courseIds.length === 0) {
      return res.status(400).json({
        error: 'Lista kursów jest wymagana',
      });
    }

    const order = await orderService.createOrder(userId, { courseIds, couponCode });
    res.status(201).json({
      message: 'Zamówienie zostało utworzone pomyślnie',
      order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /orders
 * Historia zamówień
 */
export async function getOrders(req, res, next) {
  try {
    const userId = req.user.userId;
    const filters = req.query;

    const result = await orderService.getOrders(userId, filters);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /orders/:orderId
 * Szczegóły zamówienia
 */
export async function getOrderById(req, res, next) {
  try {
    const { orderId } = req.params;
    const userId = req.user.userId;

    const order = await orderService.getOrderById(orderId, userId);
    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /orders/:orderId/invoice
 * Faktura (HTML)
 */
export async function getInvoice(req, res, next) {
  try {
    const { orderId } = req.params;
    const userId = req.user.userId;

    const html = await orderService.generateInvoice(orderId, userId);
    res.setHeader('Content-Type', 'text/html');
    res.status(200).send(html);
  } catch (error) {
    next(error);
  }
}

