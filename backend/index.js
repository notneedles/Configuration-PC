const express = require('express');
const rateLimit = require('express-rate-limit')
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();

require("dotenv").config({ path: './.env' });
const db = require('./db');
const productRouter = require('./routes/product-router');
const userRouter = require('./routes/user-router');
const { ensureToken } = require('./methods');
const whitelist = ['*'];
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || whitelist.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(null, true);
      //callback(new Error("Not allowed by CORS"));
    }
    optionsSuccessStatus: 200
  }
}

app.use(express.json());
app.use(cors(corsOptions));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 60 * 1000,
  max: 10000,
  message: {
    success: false,
    message: "trop de requêtes créés à partir de cette IP, veuillez réessayer dans 1 minute. L'api est limité à 10000 requêtes par heure",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/', apiLimiter, userRouter, productRouter);

const serv = app.listen(process.env.PORT || 3001, () => console.log("Connecté sur le port :", serv.address().port));