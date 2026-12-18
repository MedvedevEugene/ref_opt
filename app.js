const $ = selector => document.querySelector(selector);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const escapeHtml = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function dateKey(date) {
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
}
function dayLabel(key) {
  return new Date(key + 'T12:00:00').toLocaleDateString('ru-RU', {day:'numeric', month:'long'});
}
function canTrain(key) {
  const today = new Date();
  const earliest = new Date(today);
  earliest.setDate(today.getDate() - 2);
  return key >= dateKey(earliest) && key <= dateKey(today);
}

let month = new Date();
month.setDate(1);
let selected = null;
let trainingView = false;
let records = new Map();
const grid = $('#grid');
const panel = $('#panel');
const annual = () => trainingView && $('#range').selectedIndex === 1;
const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('reftrack', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('events', {keyPath:'date'});
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function refresh() {
  const db = await database;
  const query = db.transaction('events').objectStore('events').getAll();
  query.onsuccess = () => {
    records = new Map(query.result.map(item => [item.date, item]));
    render();
  };
  query.onerror = unavailableStorage;
}
let sessionOnly = false;
function unavailableStorage() {
  sessionOnly = true;
  const alert = $('[role=alert]');
  alert.hidden = false;
  alert.textContent = 'Хранилище браузера недоступно. Записи сохранятся только до закрытия или обновления страницы.';
  render();
}
function storageError() {
  const alert = $('[role=alert]');
  alert.hidden = false;
  alert.textContent = 'Ошибка локального хранилища. Проверьте доступ и свободное место в браузере.';
}
async function updateRecord(date, item) {
  function showChanges() {
    if (item) records.set(date, item);
    else records.delete(date);
    if (selected === date && !trainingView) openDay(item ? date : null);
    else render();
  }
  if (sessionOnly) return showChanges();
  try {
    const db = await database;
    const tx = db.transaction('events', 'readwrite');
    const events = tx.objectStore('events');
    if (!item) events.delete(date);
    else if (records.has(date)) events.put(item);
    else events.add(item);
    tx.onabort = storageError;
    tx.oncomplete = () => {
      $('[role=alert]').hidden = true;
      showChanges();
    };
  } catch {
    storageError();
  }
}

function render() {
  $('h1').textContent = trainingView ? 'Тренировки' : 'Календарь';
  $('#range').hidden = !trainingView;
  $('#calendar-tab').classList.toggle('active', !trainingView);
  $('#training-tab').classList.toggle('active', trainingView);
  $('#month').textContent = annual() ? month.getFullYear()
    : month.toLocaleString('ru', {month:'long'}) + ' ' + month.getFullYear();
  $('#month').title = 'К текущей дате';
  if (trainingView) return renderTraining();
  const year = month.getFullYear();
  const number = month.getMonth();
  const offset = (month.getDay() + 6) % 7;
  const count = new Date(year, number+1, 0).getDate();
  const today = dateKey(new Date());
  let cells = '';
  for (let day = 1; day <= count; day++) {
    const key = dateKey(new Date(year, number, day));
    const event = records.get(key);
    const label = event ? (event.type === 'match' ? 'Матч' : 'Тренировка') : '';
    cells += `<button class="day ${key === selected ? 'active' : ''}" data-date="${key}"
      aria-label="${dayLabel(key)} ${label}" aria-pressed="${key === selected}"
      ${day === 1 ? 'style="grid-column:' + (offset+1) + '"' : ''}>
      <span>${day}</span><div>${key === today ? '<small>Сегодня</small>' : ''}
      ${event ? icon(event.type) : ''}</div></button>`;
  }
  grid.innerHTML = `<div class="week">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d => '<span>'+d+'</span>').join('')}</div>
    <div class="days" style="--weeks:${Math.ceil((offset+count)/7)}">${cells}</div>`;
}

function score(rows) {
  const decisions = rows.flat().filter(Boolean);
  if (!decisions.length) return '—';
  const percent = 100 * decisions.filter(value => value === '+').length / decisions.length;
  return percent.toLocaleString('ru', {maximumFractionDigits:1}) + '%';
}
function renderTraining() {
  const prefix = dateKey(month).slice(0, annual() ? 4 : 7);
  const items = [...records.values()].filter(item => item.type === 'training' && item.date.startsWith(prefix))
    .sort((a,b) => b.date.localeCompare(a.date));
  const current = items.find(item => item.date === selected) || items[0];
  if (!current) {
    grid.innerHTML = '<div class="card empty">За этот период тренировок пока нет</div>';
    return;
  }
  selected = current.date;
  const attempts = Math.max(...current.rows.map(row => row.length));
  grid.innerHTML = `<div class="card">
    <div class="summary"><span>Дата</span><span>Yo-Yo</span><span>Решения</span></div>
    ${items.map(item => `<button class="summary ${item === current ? 'active' : ''}" data-date="${item.date}">
      <span>${dayLabel(item.date)}</span><span>${escapeHtml(item.yoyo || '—')}</span><span>${score(item.rows)}</span></button>`).join('')}
    </div>
    <div class="card results"><h2>Результаты · ${dayLabel(selected)}</h2>
    <div class="scroll"><table><thead><tr><th>Упражнение</th>
    ${Array.from({length:attempts}, (_,i) => `<th>${i+1}</th>`).join('')}<th>Итог</th></tr></thead>
    <tbody>${current.rows.map((row,i) => `<tr><td>Упражнение ${i+1}</td>
      ${Array.from({length:attempts}, (_,j) => `<td class="${row[j] === '+' ? 'good' : 'bad'}">${row[j] || ''}</td>`).join('')}
      <td>${score([row])}</td></tr>`).join('')}</tbody></table></div>
    <div class="row footer"><b>Правильные решения</b><strong>${score(current.rows)}</strong>
    <button id="edit-training">Редактировать</button></div></div>`;
  $('#edit-training').onclick = () => {
    trainingView = false;
    month = new Date(current.date.slice(0,7) + '-01T12:00:00');
    openDay(current.date);
    trainingForm(current);
  };
}
function openDay(key) {
  selected = key;
  $('aside').hidden = !key;
  render();
  if (!key) return;
  $('aside h2').textContent = dayLabel(key);
  const event = records.get(key);
  if (event) {
    const match = event.type === 'match';
    panel.innerHTML = `<div class="card event"><h3>${icon(event.type)}${escapeHtml(event.title)}</h3>
      ${event.link ? `<a href="${escapeHtml(event.link)}" target="_blank" rel="noopener">${icon('link')}Ссылка на матч</a>` : ''}
      ${match ? '' : `<p>Правильные решения · ${score(event.rows)}</p><button id="results">Результаты</button>`}
      <button id="edit" class="footer">Редактировать</button></div>`;
    $('#edit').onclick = () => match ? matchForm(event) : trainingForm(event);
    if (!match) $('#results').onclick = () => switchView(true, key);
  } else if (key > dateKey(new Date())) {
    panel.innerHTML = '<button class="active wide" id="new">＋ Добавить матч</button>';
    $('#new').onclick = () => matchForm();
  } else if (canTrain(key)) {
    panel.innerHTML = '<button class="active wide" id="new">＋ Добавить тренировку</button>';
    $('#new').onclick = () => trainingForm();
  } else panel.textContent = 'За этот день записей нет';
}
function switchView(training, key = null) {
  trainingView = training;
  selected = key;
  $('aside').hidden = true;
  render();
}
grid.onclick = event => {
  const button = event.target.closest('[data-date]');
  if (!button) return;
  const key = button.dataset.date;
  if (trainingView) switchView(true, key);
  else openDay(selected === key ? null : key);
};
$('#calendar-tab').onclick = () => switchView(false);
$('#training-tab').onclick = () => switchView(true);
$('#close').onclick = () => openDay(null);
$('#range').onchange = () => switchView(true);
function moveMonth(delta) {
  month.setMonth(month.getMonth() + delta * (annual() ? 12 : 1));
  switchView(trainingView);
}
$('#prev').onclick = () => moveMonth(-1);
$('#next').onclick = () => moveMonth(1);
$('#month').onclick = () => {
  month = new Date();
  month.setDate(1);
  switchView(trainingView);
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('dialog').open && !$('aside').hidden) openDay(null);
});
refresh().catch(unavailableStorage);
