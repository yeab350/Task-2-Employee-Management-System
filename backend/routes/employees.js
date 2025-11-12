const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const {
  createEmployee,
  getEmployees,
  getEmployee,
  updateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');

// Validators
const createValidators = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('position').trim().notEmpty().withMessage('Position is required'),
  body('salary').isFloat({ min: 0 }).withMessage('Salary must be a positive number'),
  body('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),
];

const updateValidators = [
  body('name').optional().trim().notEmpty(),
  body('email').optional().isEmail().normalizeEmail(),
  body('department').optional().trim().notEmpty(),
  body('position').optional().trim().notEmpty(),
  body('salary').optional().isFloat({ min: 0 }),
  body('status').optional().isIn(['active', 'inactive']),
];

// Routes
router.get('/', auth, getEmployees);
router.get('/:id', auth, param('id').isMongoId(), getEmployee);
router.post('/', auth, authorize('admin'), createValidators, createEmployee);
router.put('/:id', auth, authorize('admin'), param('id').isMongoId(), updateValidators, updateEmployee);
router.patch('/:id', auth, authorize('admin'), param('id').isMongoId(), updateValidators, updateEmployee);
router.delete('/:id', auth, authorize('admin'), param('id').isMongoId(), deleteEmployee);

module.exports = router;
