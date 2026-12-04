const express = require('express');
const rateLimit = require('express-rate-limit')
const cors = require('cors');
const app = express();

require("dotenv").config({ path: './.env', quiet: true });
require('./db');
const productRouter = require('./routes/product-router');
const userRouter = require('./routes/user-router');

// The API is called with a token in the x-access-token header, not with
// cookies, so every origin is allowed (the request's origin is echoed back).
const corsOptions = {
  origin: true,
};

app.use(express.json());
app.use(cors(corsOptions));
app.use(express.urlencoded({ extended: false }));

const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  limit: 10000,
  message: {
    success: false,
    message: "trop de requêtes créés à partir de cette IP, veuillez réessayer dans 1 minute. L'api est limité à 10000 requêtes par heure",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/', apiLimiter, userRouter, productRouter);

const serv = app.listen(process.env.PORT || 3001, (err) => {
  if (err) throw err;
  console.log("Connecté sur le port :", serv.address().port);
});