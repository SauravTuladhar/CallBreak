const fs = require('fs');
const text = fs.readFileSync('src/main.js', 'utf8');
const lines = text.split('\n');
const imports = lines.filter(l => l.trim().startsWith('import'));
console.log('main.js imports:');
imports.forEach(i => console.log(' ', i.trim()));