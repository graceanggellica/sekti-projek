const code = `
public class Main {
    private String username
    private String password;
}
`;

const codeWithLineNumbers = code
  .split("\n")
  .map((line, i) => `${i + 1}: ${line}`)
  .join("\n");

async function test() {
  try {
    const res = await fetch("http://localhost:3000/api/ai/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "inline",
        code: codeWithLineNumbers,
        filename: "Main.java",
        language: "java"
      })
    });
    
    const text = await res.text();
    console.log("Response Status:", res.status);
    console.log("Response Body:", text);
  } catch (err) {
    console.error("Fetch Error:", err);
  }
}

test();
