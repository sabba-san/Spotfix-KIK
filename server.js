const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const app = express();

// 1. SETUP & MIDDLEWARE
app.use(cors());
app.use(express.json()); // Allow JSON data
app.use(express.static('public')); // Serve your HTML files from 'public' folder
app.use('/uploads', express.static('uploads')); // Make images viewable

// 2. DATABASE CONNECTION (Connects to your existing XAMPP MySQL)
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      // Default XAMPP user
    password: '',      // Default XAMPP password (empty)
    database: 'uum_spotfix'
});

db.connect(err => {
    if (err) console.error('❌ Database Connection Failed:', err);
    else console.log('✅ Connected to MySQL Database');
});

// 3. IMAGE UPLOAD CONFIGURATION (Multer)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // Save in 'uploads' folder
    },
    filename: (req, file, cb) => {
        // Name file: timestamp_originalName.jpg
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// ==========================================
// 🚀 API ROUTES (The "Brains" of the App)
// ==========================================

// ROUTE 1: Submit User Complaint
// ROUTE 1: Submit User Complaint
app.post('/api/report', upload.single('photo'), (req, res) => {
    // ADDED: 'priority' variable
    const { location, issue_type, priority, description, latitude, longitude } = req.body;
    const ticket_id = "TKT-" + Math.floor(1000 + Math.random() * 9000);
    const photo_path = req.file ? `uploads/${req.file.filename}` : null;

    // ADDED: 'priority' to SQL Insert
    const sql = "INSERT INTO user_reports (ticket_id, location, issue_type, priority, description, photo_path, latitude, longitude, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')";
    
    db.query(sql, [ticket_id, location, issue_type, priority || 'Medium', description, photo_path, latitude, longitude], (err, result) => {
        if (err) return res.status(500).json({ status: 'error', message: err.message });
        res.json({ status: 'success', ticket_id: ticket_id, message: 'Report Received' });
    });
});

// ROUTE 2: Submit Cleaner Task
app.post('/api/clean', upload.single('photo'), (req, res) => {
    const { cleaner_name, location, status, latitude, longitude } = req.body;
    const photo_path = req.file ? `uploads/${req.file.filename}` : null;

    const sql = "INSERT INTO cleaning_assignments (cleaner_name, location, status, photo_path, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?)";

    db.query(sql, [cleaner_name, location, status, photo_path, latitude, longitude], (err, result) => {
        if (err) return res.status(500).json({ status: 'error', message: err.message });
        res.json({ status: 'success', message: 'Task Logged' });
    });
});

// ROUTE 3: Get Dashboard Data (User Reports)
app.get('/api/dashboard/reports', (req, res) => {
    db.query("SELECT * FROM user_reports ORDER BY created_at DESC LIMIT 6", (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// ROUTE 4: Get Dashboard Data (Cleaner Logs)
app.get('/api/dashboard/cleaning', (req, res) => {
    db.query("SELECT * FROM cleaning_assignments ORDER BY created_at DESC LIMIT 6", (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// START SERVER
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});