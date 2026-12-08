const express = require('express');
const { authMiddleware } = require('../authMiddleware.js');
const { Client } = require('../db/clients.entity');
const { myDataSource } = require('../db/app-data-source');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });
const router = express.Router();



router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Файл не передан' });
  }

  res.json({
    file: req.file,
  });
});
















module.exports = router;