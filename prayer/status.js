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
  if (!reveal.hidden || !invite.hidden) return;
  if (typeof data.open !== 'boolean') throw Error();
  showRegistration(data.open, data.visible === true);
}).catch(() => {
  panel.textContent = 'לא ניתן לבדוק את מצב ההרשמה. נסי לרענן את הדף.';
});
const messages = {
  saved:'נרשמת בהצלחה!',
  duplicate:'המספר כבר רשום',
  missing:'לא נמצאה הרשמה למספר הזה. בדקי שהמספר נכון.',
  pending:'נרשמת בהצלחה. השיבוץ עדיין לא מוכן.',
  invalid:'בדקי את הפרטים ונסי שוב.',
  error:'לא ניתן להשלים את הבקשה כרגע. נסי שוב בעוד רגע.'
};
const invite = document.querySelector(".group-invite");
const invitationText = invite.querySelector('p').textContent;
const correctPhone = document.querySelector("#correct-phone");
async function loadGroupLink() {
  try {
    const response = await fetch('whatsapp.txt', {cache:'no-store', signal:AbortSignal.timeout(5000)});
    if (!response.ok) return null;
    const url = new URL((await response.text()).trim());
    if (url.origin === 'https://chat.whatsapp.com' && !url.username && !url.password &&
        /^\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return url.href;
  } catch {
    // Registration remains successful even if the invitation is unavailable.
  }
  return null;
}
async function showInvite(status, link) {
  const button = invite.querySelector('a');
  const image = invite.querySelector('img');
  const caption = invite.querySelector('small');
  const description = invite.querySelector('p');
  description.textContent = link ? invitationText : 'הקישור לקבוצה אינו זמין כרגע. נסי שוב מאוחר יותר.';
  button.hidden = !link;
  image.hidden = caption.hidden = true;
  if (link) {
    button.href = link;
    try {
      image.src = await QRCode.toDataURL(link, {scale: 8, margin: 4});
      image.hidden = caption.hidden = false;
    } catch {
      // The join button works independently of QR generation.
    }
  }
  if (status === "saved") registration.reset();
  registration.hidden = true;
  correctPhone.hidden = status !== "duplicate";
  const title = document.querySelector("#invite-title");
  title.textContent = messages[status];
  invite.hidden = false;
  title.focus();
}
correctPhone.onclick = () => {
  invite.hidden = true;
  registration.hidden = false;
  registration.elements.phone.select();
};
const reveal = document.querySelector('#reveal');
const names = document.querySelector('#names');
function showMatch(form, partners) {
  names.replaceChildren(...partners.map(name => {
    const line = document.createElement('p');
    line.textContent = name;
    return line;
  }));
  form.reset();
  form.hidden = true;
  reveal.hidden = false;
  document.querySelector('#reveal-title').focus();
}
document.querySelector('#back').onclick = () => {
  names.replaceChildren();
  reveal.hidden = true;
  const lookup = document.querySelector('#lookup');
  lookup.hidden = false;
  lookup.elements.phone.focus();
};
for (const form of document.forms) {
  const output = form.querySelector('output');
  const button = form.querySelector('button');
  form.oninput = event => {
    event.target.removeAttribute('aria-invalid');
    output.textContent = '';
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    const body = new URLSearchParams(new FormData(form));
    const errors = [];
    for (const input of form.querySelectorAll('input')) {
      const value = input.value.trim();
      let error = '';
      if (input.name === 'phone') {
        const phone = value.replace(/[\s()-]/g,'').replace(/^(?:00|\+)?9720?/,'0');
        if (!/^0?5\d{8}$/.test(phone)) error = 'יש להזין מספר נייד ישראלי תקין.';
      } else if (!/^[\p{L}][\p{L}\p{M} '"׳״־-]{0,59}$/u.test(value)) {
        const field = input.name === 'mother' ? 'שם אמך' : 'שמך הפרטי';
        error = field + ' – יש להזין שם ללא ספרות או סימנים מיוחדים.';
      }
      if (error) {
        input.setAttribute('aria-invalid', 'true');
        errors.push(error);
      } else input.removeAttribute('aria-invalid');
    }
    if (errors.length) {
      output.textContent = errors.join('\n');
      form.querySelector('[aria-invalid]').focus();
      return;
    }
    body.set('action',form.id);
    button.disabled = true;
    for (const input of form.querySelectorAll('input')) input.readOnly = true;
    output.textContent = '';
    button.setAttribute('aria-busy', 'true');
    try {
      const groupLink = form === registration && loadGroupLink();
      const data = await request(body);
      if (data.status === "closed" || data.status === "hidden") return location.reload();
      if (data.status === 'saved' || data.status === 'duplicate') return await showInvite(data.status, await groupLink);
      if (data.status === 'matched') return showMatch(form, data.names);
      output.textContent = messages[data.status] || messages.error;
    } catch {
      output.textContent = messages.error;
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      for (const input of form.querySelectorAll('input')) input.readOnly = false;
    }
  };
}
