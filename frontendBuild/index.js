const express = require('express');
const path = require('path');
const app = express();

app.use(express.static(path.join(__dirname, 'build')));

app.get('/{*splat}', function (req, res) {
  res.sendFile('index.html', { root: path.join(__dirname, 'build') });
});

app.listen(9000, () => console.log("connecté port 9000"));
