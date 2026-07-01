const vm = require('vm');

/**
 * Grades a coding submission based on provided test cases and structural benchmarks.
 * Follows SEKTi Tabel 1 Specs:
 * - Correctness (5): Exact test case match
 * - Logic (3): Code logic / output similarity
 * - Structure (2): Static analysis / formatting
 * 
 * @param {string} code - The user's code content.
 * @param {Array} testCases - Array of { input, expectedOutput } objects.
 * @returns {Object} { score_correctness, score_logic, score_structure, total_score, feedback }
 */
async function gradeSubmission(code, testCases = []) {
  const results = {
    score_correctness: 0,
    score_logic: 0,
    score_structure: 0,
    total_score: 0,
    feedback: "",
    details: []
  };

  if (!code || code.trim().length < 5) {
    results.feedback = "Kode terlalu pendek atau kosong.";
    return results;
  }

  const isJava = code.includes('public class') || code.includes('System.out.println') || code.includes('static void main');

  // --- 1. CORRECTNESS (Max 5) ---
  let totalPointsPossible = testCases.length * 5;
  let totalPointsEarned = 0;

  if (testCases.length === 0) {
      // Fallback if no test cases
      totalPointsPossible = 5;
  }

  for (const tc of testCases) {
    let output = "";
    let error = null;

    try {
      if (isJava) {
        // --- Simulated Java Execution ---
        // We simulate basic System.out.println and string concatenation
        let simulatedOutput = [];
        
        // Extract string variables (e.g., String nama = "Nama";)
        const varMap = {};
        const varMatches = code.matchAll(/(?:String|var|int|double)\s+(\w+)\s*=\s*(?:"([^"]*)"|(\d+(?:\.\d+)?))/g);
        for (const m of varMatches) {
          varMap[m[1]] = m[2] !== undefined ? m[2] : m[3];
        }

        // Extract print statements
        const printLines = code.matchAll(/System\.out\.println\s*\(([^)]+)\)/g);
        for (const m of printLines) {
          let content = m[1].trim();
          // Simple concatenation handling: "Text " + var + " Text"
          let parts = content.split('+').map(p => p.trim());
          let resolvedLine = parts.map(p => {
             if (p.startsWith('"') && p.endsWith('"')) return p.slice(1, -1);
             return varMap[p] || "";
          }).join('');
          simulatedOutput.push(resolvedLine);
        }
        output = simulatedOutput.join('\n');
      } else {
        // --- Javascript Execution ---
        const sandbox = { console: { log: (...args) => { output += args.join(' ') + '\n'; } }, result: null };
        vm.createContext(sandbox);
        const wrappedCode = `(function() { ${code}; if (typeof main === 'function') return main(${JSON.stringify(tc.input || {})}); return null; })()`;
        const result = vm.runInContext(wrappedCode, sandbox, { timeout: 1000 });
        if (result !== null && result !== undefined) output += String(result);
      }
    } catch (err) {
      error = err.message;
    }

    // --- Scoring Logic ---
    let passed = false;
    let points = 0;

    if (!error) {
        const actualStr = output.toLowerCase().trim();
        
        if (tc.expected_contains && Array.isArray(tc.expected_contains)) {
            // Check keywords
            let foundCount = 0;
            tc.expected_contains.forEach(kw => {
                if (actualStr.includes(kw.toLowerCase())) foundCount++;
            });
            const ratio = foundCount / tc.expected_contains.length;
            points = ratio * 5;
            passed = ratio === 1;
        } else if (tc.expectedOutput) {
            // Strict match
            const expectedStr = String(tc.expectedOutput).toLowerCase().trim();
            passed = actualStr === expectedStr;
            points = passed ? 5 : 0;
            // Partial credit if includes
            if (!passed && actualStr.includes(expectedStr)) points = 3;
        } else {
            // If no expectation but code runs
            passed = true;
            points = 5;
        }
    }

    totalPointsEarned += points;
    results.details.push({
      input: tc.input,
      expected: tc.expected_contains ? tc.expected_contains.join(', ') : tc.expectedOutput,
      actual: output,
      error: error,
      passed: passed
    });
  }

  const correctnessRatio = testCases.length > 0 ? (totalPointsEarned / totalPointsPossible) : 1;
  results.score_correctness = Number((correctnessRatio * 5).toFixed(2));

  // --- 2. LOGIC (Max 3) ---
  // Award logic points based on how close the output was
  results.score_logic = Number((correctnessRatio * 3).toFixed(2));

  // --- 3. STRUCTURE (Max 2) ---
  let structurePoints = 0;
  const hasComments = /\/\/|\/\*/.test(code);
  const isIndented = code.includes('    ') || code.includes('\t');
  const hasKeywords = isJava ? /class|public|static|void/.test(code) : /const|let|function/.test(code);
  
  if (hasComments) structurePoints += 0.5;
  if (isIndented) structurePoints += 1.0;
  if (hasKeywords) structurePoints += 0.5;
  
  results.score_structure = Math.min(structurePoints, 2);

  // --- TOTAL CALCULATION ---
  results.total_score = Number((results.score_correctness + results.score_logic + results.score_structure).toFixed(2));
  
  // Feedback generation
  if (results.total_score >= 9) results.feedback = "Luar biasa! Solusi Anda sangat efisien dan terstruktur dengan baik.";
  else if (results.total_score >= 7) results.feedback = "Bagus! Solusi Anda sudah benar secara logika dasar.";
  else if (results.total_score >= 5) results.feedback = "Cukup baik, tapi perhatikan detail output dan standarisasi penulisan kode.";
  else results.feedback = "Terus mencoba! Periksa kembali alur logika dan pastikan semua test case terpenuhi.";

  return results;
}

module.exports = { gradeSubmission };

