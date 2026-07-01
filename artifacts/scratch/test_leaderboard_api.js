async function testAPI() {
  const res = await fetch('http://localhost:3000/api/gamification/leaderboard');
  const body = await res.json();
  console.log('Status:', res.status);
  console.log('Body:', JSON.stringify(body, null, 2).substring(0, 500));
}

testAPI().catch(console.error);


