'use strict';

// Runs the whole site on one port without Docker or MongoDB. Data is lost on restart.
const path = require('node:path');
const express = require('express');
const { createApp } = require('../src/app');
const { createMemoryStore } = require('../src/memoryStore');

const port = Number(process.env.PORT) || 3000;
const site = express();
site.disable('x-powered-by');
site.use(express.static(path.join(__dirname, '../../frontend/public')));
site.use(createApp(createMemoryStore()));
site.listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
