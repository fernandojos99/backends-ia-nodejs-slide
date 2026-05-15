import { Router } from 'express';

const router = Router();

// Datos mock
const users = [
  { id: 1, name: 'Juan Pérez', email: 'juan@test.com' },
  { id: 2, name: 'Ana López', email: 'ana@test.com' },
  { id: 3, name: 'Carlos García', email: 'carlos@test.com' }
];

// GET todos los usuarios
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: users
  });
});

// GET usuario por ID
router.get('/:id', (req, res) => {
  const user = users.find(u => u.id === Number(req.params.id));

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Usuario no encontrado'
    });
  }

  res.json({
    success: true,
    data: user
  });
});

// POST crear usuario (mock)
router.post('/', (req, res) => {
  const newUser = {
    id: users.length + 1,
    ...req.body
  };

  users.push(newUser);

  res.status(201).json({
    success: true,
    data: newUser
  });
});

export default router;