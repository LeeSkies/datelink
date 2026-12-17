const reading = document.querySelector('#reading');
const chapters = document.querySelector('#chapters');
const gloss = document.querySelector('#gloss');
let generation = 0;
let fontSize = 24;
function resizeText(delta) {
  fontSize = Math.max(18, Math.min(36, fontSize + delta));
  reading.style.setProperty('--reading-size', fontSize + 'px');
  reading.querySelector('#smaller').disabled = fontSize === 18;
  reading.querySelector('#larger').disabled = fontSize === 36;
}
reading.querySelector('#smaller').onclick = () => resizeText(-2);
reading.querySelector('#larger').onclick = () => resizeText(2);
gloss.querySelector('button').onclick = () => gloss.close();
gloss.onclick = event => {
  if (event.target !== gloss) return;
  const rect = gloss.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) gloss.close();
};
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function chapter([title, verses]) {
  const article = document.createElement('article');
  article.append(element('h3', title));
  const paragraph = document.createElement('p');
  for (const [number, verse, notes] of verses) {
    paragraph.append(element('small',number), '\u00a0');
    for (const part of verse.split(/([א-ת\u05b0-\u05bd\u05bf\u05c1-\u05c2\u05c7]+)/u)) {
      const note = notes[part.replace(/[^א-ת]/gu,'')];
      if (!note) {
        paragraph.append(part);
        continue;
      }
      const word = element('button',part);
      word.setAttribute('aria-haspopup','dialog');
      word.onclick = () => {
        gloss.querySelector('h2').textContent = part;
        gloss.querySelector('p').textContent = note;
        gloss.querySelector('small').textContent = 'מצודת ציון · ' + title + ' · פסוק ' + number;
        gloss.showModal();
      };
      paragraph.append(word);
    }
    paragraph.append(' ');
  }
  article.append(paragraph);
  return article;
}
function hideReadings() {
  generation++;
  gloss.close();
  reading.hidden = true;
  chapters.replaceChildren();
}
async function showReadings(ids) {
  const current = ++generation;
  reading.hidden = false;
  chapters.textContent = 'טוען את הפרקים…';
  try {
    const data = await Promise.all(ids.map(async id => {
      if (!Number.isInteger(id) || id < 1 || id > 171) throw Error();
      const response = await fetch('psalms/' + id + '.json', {signal: AbortSignal.timeout(15000)});
      if (!response.ok) throw Error();
      return response.json();
    }));
    if (current === generation) chapters.replaceChildren(...data.map(chapter));
  } catch {
    if (current !== generation) return;
    const retry = element('button','נסי שוב');
    retry.onclick = () => showReadings(ids);
    chapters.replaceChildren('לא ניתן לטעון את הפרקים. ', retry);
  }
}
