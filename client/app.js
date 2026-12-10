let editor;
let currentLanguage = "javascript";
let lastOutput = "";   // remembers the last run result, used by "Fix Error"
const API_BASE = "http://localhost:3000";
require.config({ paths: { vs: 'https://unpkg.com/monaco-editor/min/vs' } });

const languageExamples = {
  javascript: `console.log("Hello PreetIDE ");`,
  python: `print("Hello PreetIDE ")`
};

const languageModes = {
  javascript: "javascript",
  python: "python"
};

require(["vs/editor/editor.main"], function () {
  editor = monaco.editor.create(document.getElementById("editor"), {
    value: languageExamples[currentLanguage],
    language: languageModes[currentLanguage],
    theme: "vs-dark"
  });
});

function changeLanguage() {
  const newLanguage = document.getElementById("language").value;
  currentLanguage = newLanguage;
  monaco.editor.setModelLanguage(editor.getModel(), languageModes[newLanguage]);
  editor.setValue(languageExamples[newLanguage]);
}

function runCode() {
  const code = editor.getValue();
  const runBtn = document.getElementById('runBtn');
  const status = document.getElementById('status');
  runBtn.disabled = true;
  status.innerText = 'Running...';

  fetch("http://localhost:3000/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ code, language: currentLanguage })
  })
    .then(res => res.json())
        .then(data => {
      lastOutput = data.output || '';
      document.getElementById("output").innerText = lastOutput;
    })
    .catch(err => {
      lastOutput = String(err);
      document.getElementById("output").innerText = lastOutput;
    })
    .finally(() => {
      runBtn.disabled = false;
      status.innerText = 'Ready';
    });
}

function clearOutput(){
  document.getElementById('output').innerText = '';
}

async function askAI(mode) {
  const panel = document.getElementById('aiPanel');
  const buttons = [document.getElementById('explainBtn'), document.getElementById('fixBtn')];

  if (mode === 'fix' && !lastOutput.trim()) {
    panel.innerText = 'Run your code first so I can see the error.';
    return;
  }

  buttons.forEach(b => b.disabled = true);
  panel.innerText = 'Thinking...';

  try {
    const res = await fetch(`${API_BASE}/api/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        code: editor.getValue(),
        language: currentLanguage,
        error: mode === 'fix' ? lastOutput : ''
      })
    });
    const data = await res.json();
    panel.innerText = data.answer || data.error || 'No response.';
  } catch (err) {
    panel.innerText = 'Could not reach the server.';
  } finally {
    buttons.forEach(b => b.disabled = false);
  }
}