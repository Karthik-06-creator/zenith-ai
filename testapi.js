const fs = require('fs');
const key = 'AIzaSyCuI3pwjUJ50AbxYigGsDGHj2BaxutqiVk';
const models = ['gemini-2.0-flash', 'gemini-1.5-flash-latest', 'gemini-1.5-flash', 'gemini-pro', 'gemini-1.5-pro-latest'];

async function test() {
  let log = '';
  for (const model of models) {
    log += 'Testing ' + model + '...\n';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'hi' }] }] })
    });
    const data = await res.json();
    if (!res.ok) {
      log += 'Error: ' + JSON.stringify(data.error?.message) + '\n';
    } else {
      log += 'Success! ' + JSON.stringify(data.candidates?.[0]?.content?.parts?.[0]?.text) + '\n';
      break;
    }
  }
  fs.writeFileSync('test_output_utf8.txt', log, 'utf8');
}
test();
