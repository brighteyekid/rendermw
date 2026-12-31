# Express example

A small Express app that serves complete HTML to bots and an app shell to everyone else.

```bash
npm install
npm start
```

Then compare the two responses:

```bash
curl -A Googlebot http://localhost:3000/products/trail-runner
curl http://localhost:3000/products/trail-runner
```
