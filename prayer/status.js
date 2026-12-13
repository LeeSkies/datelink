// Set to the deployed prayer Apps Script /exec URL.
const statusUrl = 'https://script.google.com/macros/s/AKfycbw-k6oApS82m7ktpQAmk8AMOZuPOdbrKNrA35pD-2hWc4J53lAOt17YzDfENFjzn24_/exec';
const panel = document.querySelector('[role=status]');
const registration = document.querySelector('#register');
function showRegistration(open, visible) {
  panel.hidden = open || visible;
  panel.textContent = "ההרשמה נסגרה. השיבוצים עדיין לא פורסמו.";
  document.querySelector('#lookup').hidden = !visible;
  registration.hidden = !open;
}
async function request(body) {
  const response = await fetch(statusUrl, {
    method: body ? 'POST' : 'GET', body, cache:'no-store',
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw Error();
  return response.json();
}
request().then(data => {
  if (typeof data.open !== 'boolean') throw Error();
  showRegistration(data.open, data.visible === true);
}).catch(() => {
  panel.textContent = 'לא ניתן לבדוק את מצב ההרשמה. נסי לרענן את הדף.';
});
const messages = {
  saved:'נרשמת בהצלחה! חזרי לכאן לאחר סגירת ההרשמה והזיני את מספר הטלפון שלך לבדיקת השיבוץ.',
  duplicate:'המספר כבר רשום. תוכלי לבדוק את השיבוץ לאחר סגירת ההרשמה.',
  missing:'לא נמצאה הרשמה למספר הזה. בדקי שהמספר נכון.',
  pending:'נרשמת בהצלחה. השיבוץ עדיין לא מוכן.',
  invalid:'בדקי את הפרטים. יש להזין מספר נייד ישראלי תקין.',
  error:'לא ניתן להשלים את הבקשה כרגע. נסי שוב בעוד רגע.'
};
for (const form of document.forms) {
  const output = form.querySelector('output');
  const button = form.querySelector('button');
  form.oninput = () => { output.textContent = ''; };
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    const body = new URLSearchParams(new FormData(form));
    body.set('action',form.id);
    button.disabled = true;
    for (const input of form.querySelectorAll('input')) input.readOnly = true;
    output.textContent = '';
    button.setAttribute('aria-busy', 'true');
    try {
      const data = await request(body);
      if (data.status === "closed" || data.status === "hidden") return location.reload();
      if (data.status === 'saved') form.reset();
      output.textContent = data.status === 'matched'
        ? 'השיבוץ שלך לתפילה\n' + data.names.join('\n')
        : messages[data.status] || messages.error;
    } catch {
      output.textContent = messages.error;
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      for (const input of form.querySelectorAll('input')) input.readOnly = false;
    }
  };
}
