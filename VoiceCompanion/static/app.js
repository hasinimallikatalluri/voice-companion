const $ = id => document.getElementById(id);
const panel = $('panel');
let reminders = [];
try { reminders = JSON.parse(localStorage.getItem('vc-reminders') || '[]'); } catch {}
function say(text) {
  $('reply').textContent = text;
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = 'en-IN';
    speechSynthesis.speak(speech);
  }
}
function element(tag, text, parent = panel) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function button(text, fn, parent = panel) {
  const node = element('button', text, parent);
  node.type = 'button';
  node.onclick = fn;
  return node;
}
function field(label, type, value = '') {
  const wrap = element('label', label);
  const input = document.createElement('input');
  input.type = type;
  input.value = value;
  wrap.append(document.createElement('br'), input);
  return input;
}
function openPanel(title) {
  panel.replaceChildren();
  panel.hidden = false;
  element('h2', title);
  button('Close', () => { panel.hidden = true; });
}
function save() {
  localStorage.setItem('vc-reminders', JSON.stringify(reminders));
  renderReminders();
}
function renderReminders() {
  const list = $('reminders');
  list.replaceChildren();
  for (const item of reminders) {
    const li = element('li', `${item.task} — ${new Date(item.time).toLocaleString()}${item.done ? ' (notified)' : ''}`, list);
    button('Delete', () => { reminders = reminders.filter(r => r.id !== item.id); save(); }, li);
  }
  if (!reminders.length) element('li', 'No reminders yet.', list);
}
function showAction(intent, command = '') {
  if (intent === 'call') {
    openPanel('Call a trusted contact');
    const name = field('Contact name', 'text', command.replace(/^call\s+/i, ''));
    const number = field('Phone number', 'tel');
    button('Confirm and open dialer', () => {
      const phone = number.value.replace(/[\s()-]/g, '');
      if (!/^\+?\d{7,15}$/.test(phone)) return say('Please enter a valid phone number.');
      say(`Opening the dialer for ${name.value || 'your contact'}.`);
      location.href = `tel:${phone}`;
    });
  } else if (intent === 'share') {
    openPanel('Share a file');
    const file = field('Select a file', 'file');
    button('Confirm and share', async () => {
      const selected = file.files[0];
      if (!selected) return say('Please select a file first.');
      if (navigator.canShare?.({files:[selected]})) {
        try { await navigator.share({files:[selected]}); say('Sharing interface completed. Delivery is not verified.'); }
        catch { say('Sharing was cancelled or unavailable.'); }
      } else say('File sharing is not supported in this browser. Try a compatible mobile browser.');
    });
  } else if (intent === 'reminder') {
    openPanel('Create a reminder');
    const task = field('Reminder', 'text', command.replace(/^remind me to\s+/i, ''));
    const time = field('Date and time', 'datetime-local');
    button('Save reminder', () => {
      const date = new Date(time.value).getTime();
      if (!task.value.trim() || !Number.isFinite(date) || date <= Date.now()) return say('Enter a task and a future time.');
      reminders.push({id: Date.now(), task:task.value.trim(), time:date, done:false});
      save();
      say('Reminder saved. Keep this app open to receive it.');
      panel.hidden = true;
    });
  } else if (intent === 'messages') {
    openPanel('Sample messages — demo only');
    const message = 'Your daughter says: I will visit you tomorrow.';
    element('p', message);
    button('Read aloud', () => say(message));
  } else if (intent === 'emergency') {
    openPanel('Emergency assistance — simulation');
    element('p', 'No real emergency call or message will be sent. In a real emergency use your phone to contact 112 in India.');
    button('Cancel', () => { panel.hidden = true; say('Emergency workflow cancelled.'); });
    button('Confirm simulation', () => {
      element('p', '1. Trusted contact alert prepared (simulated).');
      element('p', '2. SOS message prepared (simulated).');
      element('p', '3. Emergency call option prepared (simulated).');
      say('Emergency simulation completed. No alerts or calls were sent.');
    });
  }
}
async function submit(text) {
  if (!text.trim()) return;
  try {
    const response = await fetch('/api/command', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({text})});
    if (!response.ok) throw new Error('Request failed');
    const result = await response.json();
    say(result.reply);
    if (result.intent !== 'clarify') showAction(result.intent, text);
    else panel.hidden = true;
  } catch { say('The command service is unavailable. Try a quick action below.'); }
}
$('command').onsubmit = event => { event.preventDefault(); submit($('text').value); };
document.querySelectorAll('[data-action]').forEach(node => node.onclick = () => showAction(node.dataset.action));
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let listening = false;
$('mic').onclick = () => {
  if (!Recognition) return say('Speech recognition is unavailable. Please type a command.');
  if (listening) return;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const recognition = new Recognition();
  recognition.lang = $('language').value;
  recognition.interimResults = false;
  recognition.onstart = () => { listening = true; $('status').textContent = 'Listening…'; };
  recognition.onend = () => { listening = false; $('status').textContent = 'Tap to speak'; };
  recognition.onerror = () => say('I could not hear you clearly. Please try again or type.');
  recognition.onresult = event => {
    const result = event.results[0][0];
    $('text').value = result.transcript;
    if (result.confidence > 0 && result.confidence < 0.5) return say('Please check the recognized words and press Ask.');
    submit(result.transcript);
  };
  try { recognition.start(); } catch { say('Microphone could not start.'); }
};
renderReminders();
setInterval(() => {
  const due = reminders.filter(r => !r.done && r.time <= Date.now());
  if (!due.length) return;
  due.forEach(r => r.done = true);
  save();
  say('Reminder: ' + due.map(r => r.task).join('. '));
}, 1000);
