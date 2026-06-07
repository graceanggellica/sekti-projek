const fs = require('fs');
let content = fs.readFileSync('./src/components/dashboard/workspace/editor/AiPanel.jsx', 'utf8');
content = content.replace(/\\"/g, '"');
fs.writeFileSync('./src/components/dashboard/workspace/editor/AiPanel.jsx', content);
