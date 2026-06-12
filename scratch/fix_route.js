const fs = require('fs');

const file = 'd:/sekti-projek-main/src/app/api/mahasiswa/dashboard-stats/route.js';
let content = fs.readFileSync(file, 'utf8');

const target1 = 'let codingScore = 0;';
const endTarget = 'return {';

const startIndex = content.indexOf(target1);
const endIndex = content.indexOf(endTarget, startIndex);

if (startIndex === -1 || endIndex === -1) {
  console.log('Targets not found');
  process.exit(1);
}

const before = content.slice(0, startIndex);
const after = content.slice(endIndex);

const newLogic = `let codingScore = 0;
      if (w.codingTaskDefinition) {
        const qIds = w.codingTaskDefinition.questions.map(q => q.id);
        if (qIds.length > 0) {
          const submittedQIds = new Set(
            codingSubmissions
              .filter(s => qIds.includes(s.question_id) && ["SUBMITTED", "GRADED"].includes(s.status))
              .map(s => s.question_id)
          );
          codingScore = Math.round((submittedQIds.size / qIds.length) * 100);
        }
      }

      `;

fs.writeFileSync(file, before + newLogic + after);
console.log('Replaced successfully');
