import { Router } from 'express';
import {
  getCart, addItem, addItemsBatch, updateItem, removeItem, clearCart,
  toggleSelectItem, selectAllItems, previewOrder,
} from '../controller/cart.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getCart);
router.post('/items/batch', addItemsBatch);
router.post('/items', addItem);
router.put('/items/:itemId', updateItem);
router.delete('/items/:itemId', removeItem);
router.delete('/items', clearCart);
router.patch('/items/:itemId/select', toggleSelectItem);
router.patch('/items/select-all', selectAllItems);
router.post('/preview', previewOrder);

export default router;
