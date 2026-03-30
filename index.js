/**
 * خادم Express + MongoDB (Mongoose) لتخزين تسجيلات النماذج وخدمة الداشبورد.
 * شغّل من مجلد server: npm install && npm start
 * ثم افتح الموقع من: http://localhost:3000/ (الملفات الثابتة تُخدم من جذر المشروع)
 */
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/yasmeen';

const submissionSchema = new mongoose.Schema(
    {},
    { strict: false, timestamps: true, collection: 'submissions' }
);
const Submission = mongoose.model('Submission', submissionSchema);

function serialize(doc) {
    const o = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    if (o._id != null) {
        o.id = String(o._id);
        delete o._id;
    }
    delete o.__v;
    return o;
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '512kb' }));

const publicDir = path.join(__dirname, '..');
app.use(express.static(publicDir));

app.get('/api/health', (req, res) => {
    const ok = mongoose.connection.readyState === 1;
    res.status(ok ? 200 : 503).json({ ok, mongo: ok });
});

app.get('/api/submissions', async (req, res) => {
    try {
        const docs = await Submission.find().sort({ createdAt: -1 }).lean();
        res.json(docs.map(serialize));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'فشل قراءة التسجيلات' });
    }
});

app.post('/api/submissions', async (req, res) => {
    try {
        const body = { ...req.body };
        delete body.id;
        delete body._id;
        const doc = await Submission.create(body);
        res.status(201).json(serialize(doc));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'فشل حفظ التسجيل' });
    }
});

app.delete('/api/submissions/:id', async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ error: 'معرّف غير صالح' });
        }
        await Submission.findByIdAndDelete(req.params.id);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'فشل الحذف' });
    }
});

app.delete('/api/submissions', async (req, res) => {
    try {
        await Submission.deleteMany({});
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'فشل حذف الكل' });
    }
});

async function start() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('متصل بـ MongoDB');
    } catch (err) {
        console.error('فشل الاتصال بـ MongoDB:', err.message);
        console.error('تأكد من MONGODB_URI في ملف .env داخل مجلد server');
        process.exit(1);
    }

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`الخادم يعمل على المنفذ ${PORT}`);
        console.log(`الملفات من: ${publicDir}`);
    });
}

start();
