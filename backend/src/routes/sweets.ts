import express from 'express';
import { SweetModel } from '../models/Sweet';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all sweets
router.get('/', authenticateToken, async (req, res) => {
  try {
    const sweets = await SweetModel.findAll();
    res.json(sweets);
  } catch (error) {
    console.error('Error fetching sweets:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Search sweets
router.get('/search', authenticateToken, async (req, res) => {
  try {
    const { q, category, minPrice, maxPrice } = req.query;
    
    if (!q) {
      return res.status(400).json({ message: 'Search query is required' });
    }
    
    const min = minPrice ? parseFloat(minPrice as string) : undefined;
    const max = maxPrice ? parseFloat(maxPrice as string) : undefined;
    
    const sweets = await SweetModel.search(
      q as string,
      category as string,
      min,
      max
    );
    
    res.json(sweets);
  } catch (error) {
    console.error('Error searching sweets:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add new sweet (admin only)
router.post('/', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { name, category, price, quantity } = req.body;
    
    if (!name || !category || price === undefined || quantity === undefined) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    const sweet = await SweetModel.create({
      name,
      category,
      price: parseFloat(price),
      quantity: parseInt(quantity)
    });
    
    res.status(201).json(sweet);
  } catch (error) {
    console.error('Error creating sweet:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update sweet (admin only)
router.put('/:id', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, category, price, quantity } = req.body;
    
    if (!name || !category || price === undefined || quantity === undefined) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    const sweet = await SweetModel.update(parseInt(id), {
      name,
      category,
      price: parseFloat(price),
      quantity: parseInt(quantity)
    });
    
    if (!sweet) {
      return res.status(404).json({ message: 'Sweet not found' });
    }
    
    res.json(sweet);
  } catch (error) {
    console.error('Error updating sweet:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete sweet (admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const success = await SweetModel.delete(parseInt(id));
    
    if (!success) {
      return res.status(404).json({ message: 'Sweet not found' });
    }
    
    res.json({ message: 'Sweet deleted successfully' });
  } catch (error) {
    console.error('Error deleting sweet:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Purchase sweet
router.post('/:id/purchase', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;
    
    if (!quantity || parseInt(quantity) <= 0) {
      return res.status(400).json({ message: 'Valid quantity is required' });
    }
    
    const sweet = await SweetModel.purchase(parseInt(id), parseInt(quantity));
    
    if (!sweet) {
      return res.status(400).json({ message: 'Insufficient stock or sweet not found' });
    }
    
    res.json({
      message: 'Purchase successful',
      sweet
    });
  } catch (error) {
    console.error('Error purchasing sweet:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Restock sweet (admin only)
router.post('/:id/restock', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;
    
    if (!quantity || parseInt(quantity) <= 0) {
      return res.status(400).json({ message: 'Valid quantity is required' });
    }
    
    const sweet = await SweetModel.restock(parseInt(id), parseInt(quantity));
    
    if (!sweet) {
      return res.status(404).json({ message: 'Sweet not found' });
    }
    
    res.json({
      message: 'Restock successful',
      sweet
    });
  } catch (error) {
    console.error('Error restocking sweet:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;