function addDeleteButton(item) {
  if (!item) return;
  const button = document.createElement('button');
  button.className = 'danger footer wide';
  button.textContent = item.type === 'match' ? 'Удалить матч' : 'Удалить тренировку';
  button.onclick = () => {
    const dialog = $('dialog');
    $('#delete-title').textContent = dayLabel(item.date) + ' · ' + item.title;
    dialog.returnValue = '';
    dialog.onclose = () => {
      if (dialog.returnValue === 'delete') updateRecord(item.date, null);
    };
    dialog.showModal();
  };
  panel.append(button);
}

function matchForm(item) {
  const date = selected;
  $('aside h2').textContent = item ? 'Редактировать матч' : 'Добавить матч';
  panel.innerHTML = `<form>
    <label>Название матча<input required maxlength="120" name="title" list="leagues"
      placeholder="МФЛ-А ЦСКА – Спартак" value="${escapeHtml(item?.title || '')}"></label>
    <datalist id="leagues">${['МФЛ-А','МФЛ','ЮФЛ-1','ЮФЛ-2','ЮФЛ-3','МЮФЛ-1','МЮФЛ-2','МЮФЛ-3','КФК'].map(name => `<option value="${name}">`).join('')}</datalist>
    <label>Ссылка на матч<input type="url" pattern="https?://.+" name="link"
      placeholder="https://" value="${escapeHtml(item?.link || '')}"></label>
    <button class="active wide">Сохранить</button>
  </form>`;
  addDeleteButton(item);
  const title = $('#panel input');
  title.focus();
  title.oninput = () => title.setCustomValidity('');
  $('#panel form').onsubmit = event => {
    event.preventDefault();
    if (!title.value.trim()) {
      title.setCustomValidity('Введите название матча');
      return title.reportValidity();
    }
    if (!item && date <= dateKey(new Date())) return openDay(date);
    updateRecord(date, {date, type:'match', title:title.value.trim(), link:event.target.elements.link.value.trim()});
  };
}

let fileUrls = [];
function releaseUrls() {
  fileUrls.forEach(url => URL.revokeObjectURL(url));
  fileUrls = [];
}
new MutationObserver(() => {
  if ($('aside').hidden) releaseUrls();
}).observe($('aside'), {attributes:true, attributeFilter:['hidden']});

function trainingForm(item) {
  const date = selected;
  const files = item ? [...item.files] : [null, null, null];
  const rows = item ? item.rows.map(row => [...row]) : [Array(4).fill(''), Array(4).fill('')];
  let yoyo = item?.yoyo || '';
  function uploads() {
    releaseUrls();
    $('aside h2').textContent = 'Тренировка · ' + dayLabel(date);
    panel.innerHTML = files.map((file, i) => {
      const title = i ? 'Упражнение ' + i : 'Видео Yo-Yo';
      if (file) fileUrls[i] = URL.createObjectURL(file);
      return `<div class="upload"><div class="row"><b>${icon('file')}${title}</b>
        <button data-upload="${i}">${file ? 'Заменить' : 'Загрузить'}</button>
        <input hidden type="file" accept="video/*,.pdf,.doc,.docx" aria-label="${title}"></div>
        ${file ? `<a href="${fileUrls[i]}" target="_blank" rel="noopener">${escapeHtml(file.name)}</a>` : ''}</div>`;
    }).join('') + `<div class="row">
      ${rows.length < 4 ? '<button id="add">＋ Добавить упражнение</button>' : ''}
      ${rows.length > 1 ? '<button id="remove" aria-label="Убрать последнее упражнение">−</button>' : ''}</div>
      <button class="active wide" id="analyse">Анализ тренировки</button>`;
    panel.querySelectorAll('[data-upload]').forEach(button => {
      const input = button.nextElementSibling;
      button.onclick = () => input.click();
      input.onchange = () => {
        if (input.files.length) {
          files[button.dataset.upload] = input.files[0];
          uploads();
        }
      };
    });
    if ($('#add')) $('#add').onclick = () => {
      rows.push(Array(4).fill(''));
      files.push(null);
      uploads();
    };
    if ($('#remove')) $('#remove').onclick = () => {
      rows.pop();
      files.pop();
      uploads();
    };
    $('#analyse').onclick = analyse;
    addDeleteButton(item);
  }
  function analyse() {
    releaseUrls();
    $('aside h2').textContent = 'Анализ тренировки';
    panel.innerHTML = `<label>Результат Yo-Yo<input maxlength="8" inputmode="decimal" placeholder="19.2" value="${escapeHtml(yoyo)}"></label>
      ${rows.map((row,i) => `<div class="exercise">
        <div class="row"><b>Упражнение ${i+1}</b>
          <div class="step"><button aria-label="Уменьшить число повторений">−</button>
          ${row.length}<button aria-label="Добавить повторение">+</button></div></div>
        <div class="attempts">${row.map((value,j) => `<button aria-label="Попытка ${j+1}: ${value || 'без оценки'}" class="${value === '+' ? 'good' : value ? 'bad' : ''}">${value || j+1}</button>`).join('')}</div>
      </div>`).join('')}
      <div class="row"><span>Правильные решения</span><b>${score(rows)}</b></div>
      <button class="wide active" id="save">Сохранить тренировку</button>
      <button class="wide" id="back">Назад к файлам</button>`;
    $('#panel input').oninput = event => { yoyo = event.target.value; };
    panel.querySelectorAll('.exercise').forEach((section,i) => {
      const row = rows[i];
      const [minus, plus] = section.querySelectorAll('.step button');
      minus.disabled = row.length === 1;
      minus.onclick = () => { row.pop(); analyse(); };
      plus.onclick = () => { row.push(''); analyse(); };
      section.querySelectorAll('.attempts button').forEach((button,j) => {
        button.onclick = () => {
          row[j] = row[j] === '+' ? '−' : row[j] ? '' : '+';
          analyse();
        };
      });
    });
    $('#back').onclick = uploads;
    $('#save').disabled = rows.some(row => row.includes(''));
    $('#save').onclick = () => {
      if (!item && !canTrain(date)) return openDay(date);
      updateRecord(date, {date, type:'training', title:'Тренировка', files, rows, yoyo});
    };
  }
  uploads();
}
