const mongoose = require('mongoose');

mongoose
    .connect(process.env.MONGODB_URL, { useNewUrlParser: true, useUnifiedTopology: true, tls: true })
    .then(() => console.log("MongoDB connecté..."))
    .catch(e => {
        console.error('MongoDB connection error:', e.message)
    });

const db = mongoose.connection
module.exports = db