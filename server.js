require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const ImageKit = require('imagekit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ১. MongoDB কানেকশন
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB সফলভাবে কানেক্ট হয়েছে!');
    seedInitialProducts();
  })
  .catch((err) => console.error('MongoDB কানেকশন এরর:', err));

// ২. ImageKit কনফিগারেশন
const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
});

// ৩. ডাটাবেস মডেল (Product এবং Order)
const productSchema = new mongoose.Schema({
  name: String,
  category: String,
  price: Number,
  description: String,
  image: String
});
const Product = mongoose.model('Product', productSchema);

const orderSchema = new mongoose.Schema({
  orderId: String,
  customerName: String,
  address: String,
  items: Array,
  total: Number,
  date: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

// ডাটাবেস খালি থাকলে প্রাথমিক ৪টি প্রোডাক্ট অটো-অ্যাড করার ফাংশন
async function seedInitialProducts() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany([
      {
        name: "Aurelia Velvet Lounge Chair",
        category: "Seating",
        price: 1250,
        description: "হাতে তৈরি মখমলের লাক্সারি চেয়ার, যা আপনার লিভিং রুমে রাজকীয় আবহ তৈরি করবে।",
        image: "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=800&q=80"
      },
      {
        name: "Nocturne Brass Chandelier",
        category: "Lighting",
        price: 890,
        description: "আধুনিক শৈল্পিক নকশার পিতলের ঝাড়বাতি, যা ঘরে উষ্ণ ও স্নিগ্ধ আলো ছড়ায়।",
        image: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=800&q=80"
      },
      {
        name: "Sculptra Marble Coffee Table",
        category: "Tables",
        price: 1540,
        description: "ইতালীয় মার্বেল পাথরে তৈরি অনন্য ভাস্কর্যময় কফি টেবিল।",
        image: "https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=800&q=80"
      },
      {
        name: "Elysian Ceramic Vase",
        category: "Decor",
        price: 320,
        description: "সীমিত সংস্করণের হাতে আঁকা সিরামিক ফুলদানি।",
        image: "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=800&q=80"
      }
    ]);
    console.log('প্রাথমিক প্রোডাক্টগুলো MongoDB-তে যুক্ত হয়েছে!');
  }
}

// API ১: ImageKit থেকে ফ্রন্টএন্ড আপলোডের জন্য টোকেন দেওয়া
app.get('/api/imagekit-auth', (req, res) => {
  const result = imagekit.getAuthenticationParameters();
  res.send(result);
});

// API ২: MongoDB থেকে সব প্রোডাক্ট নিয়ে আসা
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'প্রোডাক্ট লোড করতে সমস্যা হয়েছে।' });
  }
});

// API ৩: নতুন প্রোডাক্ট যোগ করা (ImageKit-এর ছবির URL সহ)
app.post('/api/products', async (req, res) => {
  try {
    const newProduct = new Product(req.body);
    await newProduct.save();
    res.status(201).json({ message: 'নতুন প্রোডাক্ট যুক্ত হয়েছে!', product: newProduct });
  } catch (err) {
    res.status(400).json({ message: 'প্রোডাক্ট সেভ করা যায়নি।' });
  }
});

// API ৪: কাস্টমারের অর্ডার MongoDB-তে সেভ করা
app.post('/api/orders', async (req, res) => {
  try {
    const { customerName, address, items, total } = req.body;
    if (!customerName || !address || !items || items.length === 0) {
      return res.status(400).json({ message: "সব তথ্য সঠিকভাবে পূরণ করুন।" });
    }
    const newOrder = new Order({
      orderId: "ORD-" + Date.now(),
      customerName,
      address,
      items,
      total: Number(total)
    });
    await newOrder.save();
    res.status(201).json({ message: "আপনার অর্ডারটি স্থায়ীভাবে ডাটাবেসে সেভ হয়েছে!", order: newOrder });
  } catch (err) {
    res.status(500).json({ message: "অর্ডার সেভ করতে সমস্যা হয়েছে।" });
  }
});

app.listen(PORT, () => {
  console.log(`সার্ভার চলছে: http://localhost:${PORT}`);
});

module.exports = app;