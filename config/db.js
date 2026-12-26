
const mongoose = require('mongoose');

const cached = global._mongooseCache || {
    conn: null,
    promise: null,
};

global._mongooseCache = cached;

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI is missing from environment variables');
    }

    if (mongoose.connection.readyState === 1 && cached.conn) {
        return cached.conn;
    }

    if (!cached.promise) {
        cached.promise = mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 15000,
            maxPoolSize: 10,
        })
        .then((mongooseInstance) => {
            cached.conn = mongooseInstance;
            console.log('MongoDB Connected:', mongooseInstance.connection.host);
            return mongooseInstance;
        })
        .catch((error) => {
            cached.promise = null;
            cached.conn = null;
            throw error;
        });
    }

    return await cached.promise;
};

module.exports = connectDB;
