const mongoose = require('mongoose');
const dns = require('dns');

// Fix Windows Node.js c-ares DNS resolution bug for MongoDB Atlas SRV records
if (process.platform === 'win32') {
    try {
        dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
    } catch (e) {
        // fallback if custom DNS cannot be set
    }
}

// Connect to MongoDB database
const connectDB = async () => {
    const uri = process.env.MONGO_URI ||
        (process.env.NODE_ENV === 'production'
            ? ''
            : 'mongodb://localhost:27017/freelance-app');
    if (!uri) {
        throw new Error('MONGO_URI is required');
    }
    try {
        const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
        console.log(`[Database] MongoDB Connected Successfully: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        throw new Error(`MongoDB connection failed: ${error.message}`);
    }
};

module.exports = connectDB;
