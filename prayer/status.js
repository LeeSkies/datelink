// Set to the deployed prayer Apps Script /exec URL.
const statusUrl = 'https://script.google.com/macros/s/AKfycbw-k6oApS82m7ktpQAmk8AMOZuPOdbrKNrA35pD-2hWc4J53lAOt17YzDfENFjzn24_/exec';
const panel = document.querySelector('[role=status]');
const form = document.querySelector('form');
async function checkRegistration() {
  if (!statusUrl) return;
  panel.textContent = 'בודקות אם ההרשמה פתוחה…';
  try {
    const response = await fetch(statusUrl, {cache:'no-store', signal:AbortSignal.timeout(10000)});
    const data = await response.json();
    if (!response.ok || typeof data.open !== 'boolean') throw Error();
    panel.textContent = 'ההרשמה נסגרה';
    panel.hidden = data.open;
    panel.style.display = data.open ? 'none' : '';
    form.hidden = !data.open;
    form.style.display = data.open ? '' : 'none';
  } catch {
    panel.textContent = 'לא ניתן לבדוק את מצב ההרשמה. נסי לרענן את הדף.';
  }
}
checkRegistration();
