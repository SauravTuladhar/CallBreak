const fs = require('fs');
const text = fs.readFileSync('src/ui/BiddingUI.js', 'utf8');
const withNewline = text.endsWith('\n') ? text : text + '\n';
console.log('Ends with newline:', withNewline.endsWith('\n'));
console.log('Last 20 chars:', JSON.stringify(withNewline.slice(-20)));
console.log('Char codes:', [...withNewline.slice(-20)].map(c => c.charCodeAt(0)));