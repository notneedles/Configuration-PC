# frontendBuild

Deployable copy of the site: `build/` is the output of `npm run build` in `frontend/`, served by a small Express server (`index.js`) that sends `index.html` for every path that is not a file.

To start it: `npm ci`, then `node index.js` (listens on port 9000).
