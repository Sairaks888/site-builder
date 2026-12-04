const canvas = document.getElementById('canvas');
const props = document.getElementById('props');
const exportBtn = document.getElementById('exportBtn');
const pagesList = document.getElementById('pagesList');
const addPageBtn = document.getElementById('addPageBtn');

const buttonModal = document.getElementById('buttonModal');
const btnTextInput = document.getElementById('btnTextInput');
const btnActionInput = document.getElementById('btnActionInput');
const btnUrlInput = document.getElementById('btnUrlInput');
const linkUrlGroup = document.getElementById('linkUrlGroup');
const pageTargetGroup = document.getElementById('pageTargetGroup');
const btnPageInput = document.getElementById('btnPageInput');

let pages = [];
let activePageId = null;
let blockCounter = 0;
let selectedBlock = null;
let editingBtnElement = null;

// === Внедряем CSS-анимации для предпросмотра в конструкторе ===
const animStyle = document.createElement('style');
animStyle.innerHTML = `
  @keyframes bFadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes bSlideUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes bSlideDown { from { opacity: 0; transform: translateY(-40px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes bSlideLeft { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(0); } }
  @keyframes bSlideRight { from { opacity: 0; transform: translateX(-40px); } to { opacity: 1; transform: translateX(0); } }
  @keyframes bZoomIn { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }
  @keyframes bBounceIn { 0% { opacity: 0; transform: scale(0.3); } 50% { opacity: 1; transform: scale(1.05); } 70% { transform: scale(0.9); } 100% { transform: scale(1); } }
  
  @keyframes bSlideLoopLeftRight {
    0%, 100% { transform: translateX(0); opacity: 1; }
    25% { transform: translateX(-100vw); opacity: 0; }
    26% { transform: translateX(100vw); opacity: 0; }
    50% { transform: translateX(0); opacity: 1; }
  }
  @keyframes bSlideLoopRightLeft {
    0%, 100% { transform: translateX(0); opacity: 1; }
    25% { transform: translateX(100vw); opacity: 0; }
    26% { transform: translateX(-100vw); opacity: 0; }
    50% { transform: translateX(0); opacity: 1; }
  }
  
  .preview-bFadeIn { animation: bFadeIn 0.6s ease forwards; }
  .preview-bSlideUp { animation: bSlideUp 0.6s ease forwards; }
  .preview-bSlideDown { animation: bSlideDown 0.6s ease forwards; }
  .preview-bSlideLeft { animation: bSlideLeft 0.6s ease forwards; }
  .preview-bSlideRight { animation: bSlideRight 0.6s ease forwards; }
  .preview-bZoomIn { animation: bZoomIn 0.6s ease forwards; }
  .preview-bBounceIn { animation: bBounceIn 0.6s ease forwards; }
  .preview-bSlideLoopLeftRight { animation: bSlideLoopLeftRight 3s ease-in-out infinite; }
  .preview-bSlideLoopRightLeft { animation: bSlideLoopRightLeft 3s ease-in-out infinite; }
`;
document.head.appendChild(animStyle);


// Для сохранения выделения текста
let savedSelection = null;
document.addEventListener('selectionchange', () => {
  const sel = window.getSelection();
  if (sel.rangeCount > 0) {
    const range = sel.getRangeAt(0);
    if (canvas.contains(range.commonAncestorContainer)) {
      savedSelection = range.cloneRange();
    }
  }
});


function restoreSelection() {
  if (savedSelection) {
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedSelection);
  }
}


function initPages() {
  if (pages.length === 0) {
    const firstPage = createNewPage('Главная');
    activePageId = firstPage.id;
  }
  renderPagesList();
  loadPage(activePageId);
}


function createNewPage(name) {
  const page = { 
    id: 'page-' + Date.now(), 
    name: name, 
    blocks: [],
    bgColor: '#ffffff',
    bgImage: '',
    bgSize: 'cover'
  };
  pages.push(page);
  return page;
}


function renderPagesList() {
  pagesList.innerHTML = '';
  pages.forEach(page => {
    const li = document.createElement('li');
    if (page.id === activePageId) li.className = 'active';


    const nameSpan = document.createElement('span');
    nameSpan.textContent = page.name;
    nameSpan.ondblclick = (e) => {
      e.stopPropagation();
      const newName = prompt('Новое имя страницы:', page.name);
      if (newName && newName.trim()) {
        page.name = newName.trim();
        renderPagesList();
      }
    };
    li.appendChild(nameSpan);


    if (pages.length > 1) {
      const delBtn = document.createElement('span');
      delBtn.className = 'delete-page';
      delBtn.dataset.id = page.id;
      delBtn.textContent = '✕';
      delBtn.onclick = (e) => {
        e.stopPropagation();
        if (confirm(`Удалить страницу "${page.name}"?`)) {
          pages = pages.filter(p => p.id !== page.id);
          if (activePageId === page.id) activePageId = pages[0].id;
          renderPagesList();
          loadPage(activePageId);
        }
      };
      li.appendChild(delBtn);
    }


    li.onclick = (e) => {
      if (e.target.classList.contains('delete-page')) return;
      switchPage(page.id);
    };
    pagesList.appendChild(li);
  });
}


addPageBtn.onclick = () => {
  const name = prompt('Название новой страницы:', 'Новая страница');
  if (name && name.trim()) {
    const newPage = createNewPage(name.trim());
    renderPagesList();
    switchPage(newPage.id);
  }
};


function switchPage(pageId) {
  saveCurrentPageBlocks();
  activePageId = pageId;
  renderPagesList();
  loadPage(pageId);
}


function applyPageBackground(page) {
  canvas.style.backgroundColor = page.bgColor || '#ffffff';
  if (page.bgImage) {
    canvas.style.backgroundImage = `url('${page.bgImage}')`;
    canvas.style.backgroundSize = page.bgSize || 'cover';
    canvas.style.backgroundPosition = 'center';
    canvas.style.backgroundRepeat = 'no-repeat';
  } else {
    canvas.style.backgroundImage = 'none';
  }
}


function loadPage(pageId) {
  canvas.innerHTML = '';
  const page = pages.find(p => p.id === pageId);
  if (!page) return;


  applyPageBackground(page);


  if (page.blocks.length === 0) {
    canvas.innerHTML = `<p class="hint">Перетащи блоки сюда 👈<br><span style="font-size:14px; color:#cbd5e1;">(Кликни по пустому месту, чтобы настроить фон)</span></p>`;
  } else {
    page.blocks.forEach(blockData => {
      addBlockToCanvas(
        blockData.type,
        blockData.x,
        blockData.y,
        blockData.width,
        blockData.height,
        blockData.content,
        blockData.id,
        blockData.customStyles,
        blockData.redirectPageId || '',
        blockData.animation || '',
        blockData.togglePageId || '',
        blockData.imageLayout || 'row',
        blockData.showImage !== false,
        blockData.showTitle !== false,
        blockData.showText !== false
      );
    });
  }
  renderPageProps();
  selectedBlock = null;
}


function saveCurrentPageBlocks() {
  const page = pages.find(p => p.id === activePageId);
  if (!page) return;
  const blocks = canvas.querySelectorAll('.block');
  const blocksData = [];
  blocks.forEach(b => {
    const contentEl = b.querySelector('.block-content');
    blocksData.push({
      id: b.dataset.id,
      type: b.dataset.type,
      x: parseInt(b.style.left) || 0,
      y: parseInt(b.style.top) || 0,
      width: b.style.width || '300px',
      height: b.style.height || 'auto',
      content: contentEl ? contentEl.innerHTML : '',
      customStyles: b.dataset.customStyles || '{}',
      redirectPageId: b.dataset.redirectPageId || '',
      animation: b.dataset.animation || '',
      togglePageId: b.dataset.togglePageId || '',
      imageLayout: b.dataset.imageLayout || 'row',
      showImage: b.dataset.showImage !== '0',
      showTitle: b.dataset.showTitle !== '0',
      showText: b.dataset.showText !== '0'
    });
  });
  page.blocks = blocksData;
}


initPages();


document.querySelectorAll('.block-item').forEach(item => {
  item.addEventListener('dragstart', e => e.dataTransfer.setData('type', item.dataset.type));
});


canvas.addEventListener('dragover', e => e.preventDefault());
canvas.addEventListener('drop', e => {
  e.preventDefault();
  const type = e.dataTransfer.getData('type');
  if (type) {
    const rect = canvas.getBoundingClientRect();
    addBlockToCanvas(type, e.clientX - rect.left - 150, e.clientY - rect.top - 50);
  }
});


canvas.addEventListener('click', (e) => {
  if (e.target === canvas || e.target.classList.contains('hint')) {
    saveCurrentPageBlocks();
    document.querySelectorAll('.canvas .block').forEach(b => b.classList.remove('selected'));
    selectedBlock = null;
    renderPageProps();
  }
});


/**
 * Применяет расположение фото к карточке.
 * layout: 'top' | 'bottom' | 'left' | 'right'
 */
function applyCardImageLayout(block, layout) {
  const card = block.querySelector('.block-card');
  if (!card) return;

  const pos = layout || 'top';
  card.classList.remove(
    'card-layout-top',
    'card-layout-bottom',
    'card-layout-left',
    'card-layout-right'
  );
  card.classList.add('card-layout-' + pos);
  block.dataset.imageLayout = pos;
}


/**
 * Применяет видимость элементов карточки (фото / заголовок / описание).
 * Основано на dataset: showImage, showTitle, showText
 * Отсутствие (=undefined) или '1' — показывать, '0' — скрыть.
 */
function applyCardVisibility(block) {
  const card = block.querySelector('.block-card');
  if (!card) return;
  const showImage = block.dataset.showImage !== '0';
  const showTitle = block.dataset.showTitle !== '0';
  const showText  = block.dataset.showText  !== '0';
  card.classList.toggle('hide-image', !showImage);
  card.classList.toggle('hide-title', !showTitle);
  card.classList.toggle('hide-text',  !showText);
}


function addBlockToCanvas(
  type,
  x,
  y,
  width = '300px',
  height = 'auto',
  savedContent = null,
  savedId = null,
  customStyles = '{}',
  redirectPageId = '',
  animation = '',
  togglePageId = '',
  imageLayout = 'row',
  showImage = true,
  showTitle = true,
  showText = true
) {
  const hint = canvas.querySelector('.hint');
  if (hint) hint.remove();


  const div = document.createElement('div');
  div.className = 'block';
  div.dataset.type = type;
  div.dataset.id = savedId || ('block-' + (++blockCounter));
  div.dataset.customStyles = customStyles || '{}';
  div.dataset.redirectPageId = redirectPageId || '';
  div.dataset.animation = animation || '';
  div.dataset.togglePageId = togglePageId || '';
  div.dataset.imageLayout = imageLayout;
  div.dataset.showImage = showImage ? '1' : '0';
  div.dataset.showTitle = showTitle ? '1' : '0';
  div.dataset.showText  = showText  ? '1' : '0';
  div.style.left = Math.max(0, x) + 'px';
  div.style.top = Math.max(0, y) + 'px';
  div.style.width = width;
  div.style.height = height;


  let innerHTML = savedContent || getBlockHTML(type);


  if (type === 'image' && !innerHTML.includes('image-gallery')) {
    const oldImgMatch = innerHTML.match(/<img[^>]+>/);
    innerHTML = `<div class="block-image"><div class="image-gallery">${oldImgMatch ? oldImgMatch[0] : ''}</div></div>`;
  }
  
  // Адаптация старых карточек
  if (type === 'card' && !innerHTML.includes('card-image-wrap')) {
    innerHTML = `
      <div class="block-card card-layout-top">
        <div class="card-image-wrap"><div class="img-placeholder">Двойной клик для фото</div></div>
        <div class="card-text-wrap">
          <h3 contenteditable="true">Заголовок карточки</h3>
          <p contenteditable="true">Описание карточки...</p>
        </div>
      </div>`;
  }


  div.innerHTML = `
    <div class="block-content">${innerHTML}</div>
    <span class="remove" title="Удалить">✕</span>
    <div class="resize-handle" title="Изменить размер"></div>
  `;


  if (type === 'image') {
    const gallery = div.querySelector('.image-gallery');
    if (gallery) gallery.className = `image-gallery layout-${imageLayout}`;
  }

  // Применяем раскладку и видимость для карточки
  if (type === 'card') {
    const pos = (!imageLayout || imageLayout === 'row') ? 'top' : imageLayout;
    applyCardImageLayout(div, pos);
    applyCardVisibility(div);
  }


  try {
    const styles = JSON.parse(div.dataset.customStyles || '{}');
    if (styles.bgColor) div.style.backgroundColor = styles.bgColor;
  } catch (e) {}


  div.querySelector('.remove').onclick = (e) => {
    e.stopPropagation();
    div.remove();
    if (selectedBlock === div) {
      selectedBlock = null;
      renderPageProps();
    }
    saveCurrentPageBlocks();
  };


  div.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('remove') || e.target.classList.contains('resize-handle')) return;


    if (selectedBlock !== div) {
      selectBlock(div);
    }


    if (e.target.isContentEditable || e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' || e.target.tagName === 'SELECT') {
      return;
    }


    if (e.target.classList.contains('form-toggle')) {
      e.preventDefault();
      return;
    }


    e.preventDefault();
    const startX = e.clientX, startY = e.clientY;
    const startLeft = parseInt(div.style.left) || 0;
    const startTop = parseInt(div.style.top) || 0;
    function onMouseMove(moveEvent) {
      div.style.left = (startLeft + (moveEvent.clientX - startX)) + 'px';
      div.style.top = (startTop + (moveEvent.clientY - startY)) + 'px';
    }
    function onMouseUp() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      saveCurrentPageBlocks();
    }
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });


  if (type === 'button') {
    div.ondblclick = (e) => {
      if (e.target.tagName === 'BUTTON') {
        e.preventDefault();
        openButtonConfig(div);
      }
    };
  }


  if (type === 'image') {
    const imgWrap = div.querySelector('.block-image');
    if (imgWrap) {
      imgWrap.ondblclick = (e) => {
        e.stopPropagation();
        selectBlock(div);
        const fileInput = props.querySelector('#imgFileInput');
        if (fileInput) fileInput.click();
      };
    }
  }


  // Двойной клик по картинке карточки
  if (type === 'card') {
    const imgWrap = div.querySelector('.card-image-wrap');
    if (imgWrap) {
      imgWrap.ondblclick = (e) => {
        e.stopPropagation();
        selectBlock(div);
        const fileInput = props.querySelector('#cardImgFileInput');
        if (fileInput) fileInput.click();
      };
    }
  }


  const resizer = div.querySelector('.resize-handle');
  resizer.onmousedown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    selectBlock(div);
    const startX = e.clientX, startY = e.clientY;
    const startWidth = div.offsetWidth, startHeight = div.offsetHeight;
    function onMouseMove(moveEvent) {
      div.style.width = (startWidth + (moveEvent.clientX - startX)) + 'px';
      div.style.height = (startHeight + (moveEvent.clientY - startY)) + 'px';
    }
    function onMouseUp() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      saveCurrentPageBlocks();
    }
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };


  canvas.appendChild(div);
  saveCurrentPageBlocks();
}


function getBlockHTML(type) {
  switch (type) {
    case 'header': return `<div class="block-header"><h2 contenteditable="true">Мой Сайт</h2></div>`;
    case 'hero': return `<div class="block-hero"><h2 contenteditable="true">Добро пожаловать!</h2><p contenteditable="true">Этот сайт создан в конструкторе</p></div>`;
    case 'text': return `<div class="block-text" contenteditable="true">Здесь будет твой текст. Кликни и редактируй, выделяй фрагменты и форматируй справа.</div>`;
    case 'card': return `
      <div class="block-card card-layout-top">
        <div class="card-image-wrap"><div class="img-placeholder">Двойной клик для фото</div></div>
        <div class="card-text-wrap">
          <h3 contenteditable="true">Заголовок карточки</h3>
          <p contenteditable="true">Описание карточки...</p>
        </div>
      </div>`;
    case 'button': return `<div class="block-button"><button data-action="alert">Нажми меня</button></div>`;
    case 'image': return `<div class="block-image"><div class="image-gallery"><div class="img-placeholder">Двойной клик или загрузка в свойствах</div></div></div>`;
    case 'footer': return `<div class="block-footer"><p contenteditable="true">© 2025 Мой сайт. Все права защищены.</p></div>`;
    case 'auth': return `
      <div class="block-auth">
        <h3 class="auth-title" contenteditable="true">Создать аккаунт</h3>
        <div class="auth-fields-container">
           <input type="text" placeholder="Логин" disabled>
           <input type="password" placeholder="Пароль" disabled>
           <input type="password" placeholder="Повторите пароль" disabled>
        </div>
        <button class="auth-btn-text">Зарегистрироваться</button>
        <div class="form-toggle">Уже есть аккаунт? Войти</div>
      </div>`;
    case 'login': return `
      <div class="block-login">
        <h3 class="auth-title" contenteditable="true">С возвращением!</h3>
        <div class="auth-fields-container">
           <input type="text" placeholder="Логин" disabled>
           <input type="password" placeholder="Пароль" disabled>
        </div>
        <button class="auth-btn-text">Войти</button>
        <div class="form-toggle">Нет аккаунта? Зарегистрироваться</div>
      </div>`;
    default: return `<div contenteditable="true">Блок</div>`;
  }
}


function selectBlock(block) {
  saveCurrentPageBlocks();
  document.querySelectorAll('.canvas .block').forEach(b => b.classList.remove('selected'));
  block.classList.add('selected');
  selectedBlock = block;
  renderProps(block);
}


function pageFilename(page) {
  if (!page) return 'index.html';
  return page.id === pages[0].id ? 'index.html' : page.id + '.html';
}


function renderPageProps() {
  const page = pages.find(p => p.id === activePageId);
  if (!page) return;


  let html = `<h3>Свойства страницы</h3>
    <p style="font-size:12px; color:#64748b; margin-bottom:12px;">Настройки применяются ко всему холсту.</p>
    
    <h4 style="margin-top:15px; font-size:13px; color:#1e293b; border-bottom:1px solid #e2e8f0; padding-bottom:5px;">Фон страницы</h4>
    
    <label>Цвет фона:</label>
    <input type="color" id="pageBgColor" value="${page.bgColor || '#ffffff'}">
    
    <label>URL картинки фона:</label>
    <input type="text" id="pageBgImage" value="${page.bgImage || ''}" placeholder="https://...">
    
    <label>Размер фона:</label>
    <select id="pageBgSize" style="margin-bottom:15px;">
      <option value="cover" ${page.bgSize === 'cover' ? 'selected' : ''}>Заполнить (cover)</option>
      <option value="contain" ${page.bgSize === 'contain' ? 'selected' : ''}>Вместить (contain)</option>
      <option value="auto" ${page.bgSize === 'auto' ? 'selected' : ''}>Оригинальный (auto)</option>
    </select>
  `;


  props.innerHTML = html;


  props.querySelector('#pageBgColor').oninput = (e) => {
    page.bgColor = e.target.value;
    applyPageBackground(page);
  };


  props.querySelector('#pageBgImage').onchange = (e) => {
    page.bgImage = e.target.value.trim();
    applyPageBackground(page);
  };


  props.querySelector('#pageBgSize').onchange = (e) => {
    page.bgSize = e.target.value;
    applyPageBackground(page);
  };
}


function renderProps(block) {
  const type = block.dataset.type;
  let styles = {};
  try { styles = JSON.parse(block.dataset.customStyles || '{}'); } catch (e) {}


  let html = `<h3>Свойства (${type})</h3>
    <p style="font-size:12px; color:#64748b; margin-bottom:12px;">Размеры настраиваются мышкой за угол.</p>
  `;


  html += `
    <h4 style="margin-top:15px; font-size:13px; color:#1e293b; border-bottom:1px solid #e2e8f0; padding-bottom:5px;">Стили Блока</h4>
    <label>Фон блока:</label>
    <input type="color" id="styleBgColor" value="${styles.bgColor || '#ffffff'}">
  `;


  const hasEditableText = block.querySelector('[contenteditable="true"]') !== null;
  
  if (hasEditableText) {
    html += `
      <h4 style="margin-top:15px; font-size:13px; color:#1e293b; border-bottom:1px solid #e2e8f0; padding-bottom:5px;">Форматирование текста</h4>
      <p style="font-size:11px; color:#64748b; margin-bottom:5px;">Выдели текст в блоке и примени стиль:</p>
      <div class="text-toolbar" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px;">
        <button type="button" data-cmd="bold" title="Жирный" style="width:28px;height:28px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer;font-weight:bold;">B</button>
        <button type="button" data-cmd="italic" title="Курсив" style="width:28px;height:28px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer;font-style:italic;">I</button>
        <button type="button" data-cmd="underline" title="Подчеркнутый" style="width:28px;height:28px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer;text-decoration:underline;">U</button>
        <button type="button" data-cmd="strikeThrough" title="Зачеркнутый" style="width:28px;height:28px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer;text-decoration:line-through;">S</button>
        <button type="button" data-cmd="justifyLeft" title="Слева" style="width:28px;height:28px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer;">⬅</button>
        <button type="button" data-cmd="justifyCenter" title="По центру" style="width:28px;height:28px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer;">⬌</button>
        <button type="button" data-cmd="justifyRight" title="Справа" style="width:28px;height:28px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer;">➡</button>
        <button type="button" data-cmd="removeFormat" title="Очистить стиль" style="width:28px;height:28px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer;">✕</button>
      </div>
      
      <label>Шрифт:</label>
      <select id="textFontFamily" style="margin-bottom:8px;">
        <option value="system-ui">Системный</option>
        <option value="Arial, sans-serif">Arial</option>
        <option value="'Times New Roman', serif">Times New Roman</option>
        <option value="'Courier New', monospace">Courier New</option>
        <option value="Georgia, serif">Georgia</option>
        <option value="Verdana, sans-serif">Verdana</option>
      </select>


      <label>Размер шрифта:</label>
      <select id="textFontSize" style="margin-bottom:8px;">
        <option value="1">Маленький</option>
        <option value="2">Уменьшенный</option>
        <option value="3">Обычный</option>
        <option value="4">Средний</option>
        <option value="5">Крупный</option>
        <option value="6">Большой</option>
        <option value="7">Огромный</option>
      </select>


      <label>Цвет текста:</label>
      <input type="color" id="textColorPicker" value="#333333" style="margin-bottom:8px;">
      
      <label>Фон текста:</label>
      <input type="color" id="textBgColorPicker" value="#ffffff" style="margin-bottom:8px;">
    `;
  }


  if (['image', 'footer', 'card', 'text'].includes(type)) {
    const currentAnim = block.dataset.animation || '';
    
    let animOptions = `
      <option value="">Нет анимации</option>
      <option value="fadeIn" ${currentAnim === 'fadeIn' ? 'selected' : ''}>Плавное появление</option>
      <option value="slideUp" ${currentAnim === 'slideUp' ? 'selected' : ''}>Выезд снизу</option>
      <option value="slideDown" ${currentAnim === 'slideDown' ? 'selected' : ''}>Выезд сверху</option>
      <option value="slideLeft" ${currentAnim === 'slideLeft' ? 'selected' : ''}>Выезд слева</option>
      <option value="slideRight" ${currentAnim === 'slideRight' ? 'selected' : ''}>Выезд справа</option>
      <option value="zoomIn" ${currentAnim === 'zoomIn' ? 'selected' : ''}>Увеличение</option>
      <option value="bounceIn" ${currentAnim === 'bounceIn' ? 'selected' : ''}>Пружинка</option>
    `;


    if (type === 'text' || type === 'image') {
      animOptions += `
        <option value="slideLoopLeftRight" ${currentAnim === 'slideLoopLeftRight' ? 'selected' : ''}>Уход влево и выезд справа (цикл)</option>
        <option value="slideLoopRightLeft" ${currentAnim === 'slideLoopRightLeft' ? 'selected' : ''}>Уход вправо и выезд слева (цикл)</option>
      `;
    }


    html += `
      <h4 style="margin-top:15px; font-size:13px; color:#1e293b; border-bottom:1px solid #e2e8f0; padding-bottom:5px;">Анимация появления</h4>
      <label>Выберите эффект:</label>
      <select id="blockAnimationSelect" style="margin-bottom:8px;">
        ${animOptions}
      </select>
      <button id="previewAnimBtn" style="width:100%; padding:8px; background:#e2e8f0; border:none; border-radius:6px; cursor:pointer; font-size:13px; font-weight:bold; margin-bottom:15px;">▶ Проверить эффект</button>
    `;
  }


  if (type === 'button') {
    html += `<button id="openBtnConfig" style="width: 100%; padding: 8px; background: #3b82f6; color: white; border: none; border-radius: 6px; cursor: pointer; margin-top:15px;">Настроить действие кнопки</button>`;
  }


  if (type === 'image') {
    let gallery = block.querySelector('.image-gallery');
    if (!gallery) {
      const blockImgWrap = block.querySelector('.block-image');
      if (blockImgWrap) {
        const oldContent = blockImgWrap.innerHTML;
        blockImgWrap.innerHTML = `<div class="image-gallery">${oldContent}</div>`;
        gallery = blockImgWrap.querySelector('.image-gallery');
      }
    }
    
    const currentLayout = block.dataset.imageLayout || 'row';
    const imgs = gallery ? gallery.querySelectorAll('img') : [];
    
    let imgListHtml = '';
    imgs.forEach((img, idx) => {
      imgListHtml += `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px; background:#f8fafc; padding:5px; border-radius:4px; border:1px solid #e2e8f0;">
          <span style="font-size:11px; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:130px;">Фото ${idx + 1}</span>
          <button class="del-img-btn" data-idx="${idx}" style="background:#ef4444; color:white; border:none; border-radius:4px; cursor:pointer; padding:2px 6px; font-size:10px;">✕</button>
        </div>
      `;
    });


    html += `
      <h4 style="margin-top:15px; font-size:13px; color:#1e293b; border-bottom:1px solid #e2e8f0; padding-bottom:5px;">Галерея картинок</h4>
      
      <label>Расположение фото:</label>
      <select id="imgLayoutSelect" style="margin-bottom:10px;">
        <option value="row" ${currentLayout === 'row' ? 'selected' : ''}>В ряд (горизонтально)</option>
        <option value="column" ${currentLayout === 'column' ? 'selected' : ''}>В столбик (вертикально)</option>
        <option value="grid-2" ${currentLayout === 'grid-2' ? 'selected' : ''}>Сетка (2 колонки)</option>
        <option value="grid-3" ${currentLayout === 'grid-3' ? 'selected' : ''}>Сетка (3 колонки)</option>
        <option value="grid-4" ${currentLayout === 'grid-4' ? 'selected' : ''}>Сетка (4 колонки)</option>
      </select>


      <div style="max-height: 150px; overflow-y: auto; margin-bottom:10px;">
        ${imgListHtml || '<p style="font-size:12px; color:#94a3b8;">Нет добавленных фото</p>'}
      </div>
      <label>Загрузить файлы (можно несколько):</label>
      <input type="file" id="imgFileInput" accept="image/*" multiple style="margin-bottom:10px;">
      <label>Или добавить по URL:</label>
      <div style="display:flex; gap:5px;">
        <input type="text" id="imgUrlInput" placeholder="https://..." style="flex:1;">
        <button id="addImgUrlBtn" style="padding:0 10px; background:#3b82f6; color:white; border:none; border-radius:4px; cursor:pointer;">+</button>
      </div>
    `;
  }


  // Настройки КАРТОЧКИ: видимость элементов + фото + расположение
  if (type === 'card') {
    const cardImg = block.querySelector('.card-image-wrap img');
    const currentUrl = cardImg && !cardImg.src.startsWith('data:') ? cardImg.getAttribute('src') : '';
    const currentPos = block.dataset.imageLayout || 'top';
    const showImage = block.dataset.showImage !== '0';
    const showTitle = block.dataset.showTitle !== '0';
    const showText  = block.dataset.showText  !== '0';

    html += `
      <h4 style="margin-top:15px; font-size:13px; color:#1e293b; border-bottom:1px solid #e2e8f0; padding-bottom:5px;">Содержимое карточки</h4>

      <div style="margin:10px 0; padding:10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px;">
        <p style="font-size:12px; color:#64748b; margin-bottom:6px;">Что показывать в карточке:</p>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:400; margin:4px 0; cursor:pointer; color:#1e293b;">
          <input type="checkbox" id="cardShowImage" ${showImage ? 'checked' : ''} style="width:16px; height:16px; margin:0; cursor:pointer;">
          Фото
        </label>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:400; margin:4px 0; cursor:pointer; color:#1e293b;">
          <input type="checkbox" id="cardShowTitle" ${showTitle ? 'checked' : ''} style="width:16px; height:16px; margin:0; cursor:pointer;">
          Заголовок
        </label>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:400; margin:4px 0; cursor:pointer; color:#1e293b;">
          <input type="checkbox" id="cardShowText" ${showText ? 'checked' : ''} style="width:16px; height:16px; margin:0; cursor:pointer;">
          Описание
        </label>
      </div>

      <label>Расположение фото:</label>
      <select id="cardImgPosSelect" style="margin-bottom:10px;">
        <option value="top" ${currentPos === 'top' ? 'selected' : ''}>Сверху (над текстом)</option>
        <option value="bottom" ${currentPos === 'bottom' ? 'selected' : ''}>Снизу (под текстом)</option>
        <option value="left" ${currentPos === 'left' ? 'selected' : ''}>Слева от текста</option>
        <option value="right" ${currentPos === 'right' ? 'selected' : ''}>Справа от текста</option>
      </select>

      <label>URL картинки:</label>
      <input type="text" id="cardImgUrlInput" value="${currentUrl}" placeholder="https://...">
      <label>Или загрузить файл:</label>
      <input type="file" id="cardImgFileInput" accept="image/*">
      <button id="removeCardImgBtn" style="margin-top: 5px; background: #ef4444; color: white; border: none; padding: 6px; border-radius: 6px; cursor: pointer; width: 100%; font-size: 12px;">Удалить фото</button>
    `;
  }


  if (type === 'auth' || type === 'login') {
    const titleEl = block.querySelector('.auth-title');
    const btnEl = block.querySelector('.auth-btn-text');
    
    const afterLabel = type === 'auth' ? 'После регистрации перейти на:' : 'После входа перейти на:';
    const currentRedirect = block.dataset.redirectPageId || '';
    
    const toggleLabel = type === 'auth' ? 'Ссылка "Уже есть аккаунт? Войти" ведет на:' : 'Ссылка "Нет аккаунта? Зарегистрироваться" ведет на:';
    const currentToggle = block.dataset.togglePageId || '';


    let pageOptions = `<option value="">Никуда (остаться на странице)</option>`;
    pages.forEach(p => {
      pageOptions += `<option value="${p.id}" ${p.id === currentRedirect ? 'selected' : ''}>${p.name}</option>`;
    });


    let toggleOptions = `<option value="">Никуда (не кликабельно)</option>`;
    pages.forEach(p => {
      toggleOptions += `<option value="${p.id}" ${p.id === currentToggle ? 'selected' : ''}>${p.name}</option>`;
    });


    html += `
      <h4 style="margin-top:15px; font-size:13px; color:#1e293b; border-bottom:1px solid #e2e8f0; padding-bottom:5px;">Настройка формы</h4>
      <label>Заголовок формы:</label>
      <input type="text" id="formTitleInput" value="${titleEl ? titleEl.innerText : ''}">
      <label>Текст на кнопке:</label>
      <input type="text" id="formBtnInput" value="${btnEl ? btnEl.innerText : ''}">
      
      <label>${afterLabel}</label>
      <select id="redirectPageSelect" style="margin-bottom:10px;">${pageOptions}</select>


      <label>${toggleLabel}</label>
      <select id="togglePageSelect" style="margin-bottom:10px;">${toggleOptions}</select>


      <label>Поля формы:</label>
      <div id="formFieldsContainer"></div>
      <button id="addFieldBtn" style="width:100%; padding:6px; margin-top:5px; background:#e2e8f0; border:none; border-radius:4px; cursor:pointer; font-size:12px;">+ Добавить поле</button>
    `;
  }


  props.innerHTML = html;


  const applyStyles = () => {
    const s = { bgColor: props.querySelector('#styleBgColor').value };
    block.dataset.customStyles = JSON.stringify(s);
    block.style.backgroundColor = s.bgColor;
    saveCurrentPageBlocks();
  };
  props.querySelector('#styleBgColor').oninput = applyStyles;


  if (['image', 'footer', 'card', 'text'].includes(type)) {
    const animSelect = props.querySelector('#blockAnimationSelect');
    animSelect.onchange = (e) => {
      block.dataset.animation = e.target.value;
      saveCurrentPageBlocks();
    };


    const previewBtn = props.querySelector('#previewAnimBtn');
    previewBtn.onclick = () => {
      const anim = block.dataset.animation;
      if (!anim) return alert('Сначала выберите анимацию в списке!');
      
      Array.from(block.classList).forEach(c => {
        if (c.startsWith('preview-b')) block.classList.remove(c);
      });
      
      void block.offsetWidth;
      
      const previewClass = 'preview-b' + anim.charAt(0).toUpperCase() + anim.slice(1);
      block.classList.add(previewClass);
      
      if (anim.startsWith('slideLoop')) {
        setTimeout(() => { block.classList.remove(previewClass); }, 6000);
      } else {
        block.addEventListener('animationend', () => {
          block.classList.remove(previewClass);
        }, { once: true });
      }
    };
  }


  if (hasEditableText) {
    const applyCmd = (cmd, val = null) => {
      restoreSelection();
      if (cmd === 'fontSize' || cmd === 'fontName') {
        document.execCommand('styleWithCSS', false, false);
      } else {
        document.execCommand('styleWithCSS', false, true);
      }
      document.execCommand(cmd, false, val);
      saveCurrentPageBlocks();
    };


    props.querySelectorAll('.text-toolbar button').forEach(btn => {
      btn.onmousedown = (e) => e.preventDefault();
      btn.onclick = () => applyCmd(btn.dataset.cmd);
    });


    const fontFamilySelect = props.querySelector('#textFontFamily');
    if (fontFamilySelect) {
      fontFamilySelect.onchange = (e) => {
        applyCmd('fontName', e.target.value);
        e.target.value = 'system-ui';
      };
    }


    const fontSizeSelect = props.querySelector('#textFontSize');
    if (fontSizeSelect) {
      fontSizeSelect.onchange = (e) => {
        applyCmd('fontSize', e.target.value);
        e.target.value = '3';
      };
    }


    const colorPicker = props.querySelector('#textColorPicker');
    if (colorPicker) {
      colorPicker.oninput = (e) => applyCmd('foreColor', e.target.value);
    }


    const bgColorPicker = props.querySelector('#textBgColorPicker');
    if (bgColorPicker) {
      bgColorPicker.oninput = (e) => applyCmd('hiliteColor', e.target.value);
    }
  }


  if (type === 'button') {
    const btnConfig = props.querySelector('#openBtnConfig');
    if (btnConfig) btnConfig.onclick = () => openButtonConfig(block);
  }


  // Логика для галереи ФОТО
  if (type === 'image') {
    const urlInput = props.querySelector('#imgUrlInput');
    const addUrlBtn = props.querySelector('#addImgUrlBtn');
    const fileInput = props.querySelector('#imgFileInput');
    const gallery = block.querySelector('.image-gallery');
    
    const layoutSelect = props.querySelector('#imgLayoutSelect');
    if (layoutSelect) {
      layoutSelect.onchange = (e) => {
        const newLayout = e.target.value;
        block.dataset.imageLayout = newLayout;
        gallery.className = `image-gallery layout-${newLayout}`;
        saveCurrentPageBlocks();
      };
    }


    props.querySelectorAll('.del-img-btn').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.dataset.idx);
        const imgs = block.querySelectorAll('.image-gallery img');
        if (imgs[idx]) imgs[idx].remove();
        saveCurrentPageBlocks();
        renderProps(block);
      };
    });


    if (addUrlBtn && urlInput) {
      addUrlBtn.onclick = () => {
        const url = urlInput.value.trim();
        if (!url) return;
        
        const placeholder = gallery.querySelector('.img-placeholder');
        if (placeholder) placeholder.remove();
        
        const img = document.createElement('img');
        img.src = url;
        img.alt = 'photo';
        gallery.appendChild(img);
        
        urlInput.value = '';
        saveCurrentPageBlocks();
        renderProps(block);
      };
    }
    
    if (fileInput) {
      fileInput.onchange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;
        
        const placeholder = gallery.querySelector('.img-placeholder');
        if (placeholder) placeholder.remove();


        let loadedCount = 0;
        files.forEach(file => {
          const reader = new FileReader();
          reader.onload = () => {
            const img = document.createElement('img');
            img.src = reader.result;
            img.alt = 'photo';
            gallery.appendChild(img);
            
            loadedCount++;
            if (loadedCount === files.length) {
              saveCurrentPageBlocks();
              renderProps(block);
            }
          };
          reader.readAsDataURL(file);
        });
      };
    }
  }


  // Логика для КАРТОЧКИ: видимость + фото + расположение
  if (type === 'card') {
    const urlInput = props.querySelector('#cardImgUrlInput');
    const fileInput = props.querySelector('#cardImgFileInput');
    const removeBtn = props.querySelector('#removeCardImgBtn');
    const posSelect = props.querySelector('#cardImgPosSelect');
    const imgWrap = block.querySelector('.card-image-wrap');

    const cbImage = props.querySelector('#cardShowImage');
    const cbTitle = props.querySelector('#cardShowTitle');
    const cbText  = props.querySelector('#cardShowText');

    if (cbImage) {
      cbImage.onchange = (e) => {
        block.dataset.showImage = e.target.checked ? '1' : '0';
        applyCardVisibility(block);
        saveCurrentPageBlocks();
      };
    }
    if (cbTitle) {
      cbTitle.onchange = (e) => {
        block.dataset.showTitle = e.target.checked ? '1' : '0';
        applyCardVisibility(block);
        saveCurrentPageBlocks();
      };
    }
    if (cbText) {
      cbText.onchange = (e) => {
        block.dataset.showText = e.target.checked ? '1' : '0';
        applyCardVisibility(block);
        saveCurrentPageBlocks();
      };
    }

    if (posSelect) {
      posSelect.onchange = (e) => {
        applyCardImageLayout(block, e.target.value);
        saveCurrentPageBlocks();
      };
    }

    if (urlInput) {
      urlInput.onchange = () => {
        const url = urlInput.value.trim();
        if (url) imgWrap.innerHTML = `<img src="${url}" alt="card">`;
        else imgWrap.innerHTML = `<div class="img-placeholder">Двойной клик для фото</div>`;
        saveCurrentPageBlocks();
      };
    }

    if (fileInput) {
      fileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          imgWrap.innerHTML = `<img src="${reader.result}" alt="card">`;
          saveCurrentPageBlocks();
          renderProps(block);
        };
        reader.readAsDataURL(file);
      };
    }

    if (removeBtn) {
      removeBtn.onclick = () => {
        imgWrap.innerHTML = `<div class="img-placeholder">Двойной клик для фото</div>`;
        saveCurrentPageBlocks();
        renderProps(block);
      };
    }
  }


  if (type === 'auth' || type === 'login') {
    const titleInput = props.querySelector('#formTitleInput');
    const btnInput = props.querySelector('#formBtnInput');
    const redirectSelect = props.querySelector('#redirectPageSelect');
    const toggleSelect = props.querySelector('#togglePageSelect');


    titleInput.oninput = (e) => {
      const el = block.querySelector('.auth-title');
      if (el) el.innerText = e.target.value;
      saveCurrentPageBlocks();
    };
    btnInput.oninput = (e) => {
      const el = block.querySelector('.auth-btn-text');
      if (el) el.innerText = e.target.value;
      saveCurrentPageBlocks();
    };
    redirectSelect.onchange = (e) => {
      block.dataset.redirectPageId = e.target.value;
      saveCurrentPageBlocks();
    };
    toggleSelect.onchange = (e) => {
      block.dataset.togglePageId = e.target.value;
      saveCurrentPageBlocks();
    };


    const fieldsContainer = props.querySelector('#formFieldsContainer');


    function renderFieldsList() {
      fieldsContainer.innerHTML = '';
      const inputs = block.querySelectorAll('.auth-fields-container input');
      inputs.forEach((input) => {
        const row = document.createElement('div');
        row.className = 'form-field-row';
        row.innerHTML = `
          <input type="text" value="${input.placeholder || ''}" placeholder="Название поля">
          <select class="field-type-select" style="width: 70px; margin-bottom:0;">
            <option value="text" ${input.type === 'text' ? 'selected' : ''}>Текст</option>
            <option value="password" ${input.type === 'password' ? 'selected' : ''}>Пароль</option>
            <option value="email" ${input.type === 'email' ? 'selected' : ''}>Email</option>
          </select>
          <button class="del-field" title="Удалить">✕</button>
        `;
        row.querySelector('input[type="text"]').oninput = (e) => {
          input.placeholder = e.target.value;
          saveCurrentPageBlocks();
        };
        row.querySelector('.field-type-select').onchange = (e) => {
          input.type = e.target.value;
          saveCurrentPageBlocks();
        };
        row.querySelector('.del-field').onclick = () => {
          input.remove();
          saveCurrentPageBlocks();
          renderProps(block);
        };
        fieldsContainer.appendChild(row);
      });
    }


    renderFieldsList();


    props.querySelector('#addFieldBtn').onclick = () => {
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = 'Новое поле';
      input.disabled = true;
      const box = block.querySelector('.auth-fields-container');
      if (box) box.appendChild(input);
      saveCurrentPageBlocks();
      renderProps(block);
    };
  }
}


function openButtonConfig(block) {
  editingBtnElement = block.querySelector('button');
  if (!editingBtnElement) return;
  btnTextInput.value = editingBtnElement.innerText;
  btnActionInput.value = editingBtnElement.dataset.action || 'alert';
  btnUrlInput.value = editingBtnElement.dataset.url || '';
  updatePageSelect(editingBtnElement.dataset.pageId);
  toggleButtonModalFields(btnActionInput.value);
  buttonModal.style.display = 'flex';
}


function toggleButtonModalFields(action) {
  linkUrlGroup.style.display = action === 'link' ? 'block' : 'none';
  pageTargetGroup.style.display = action === 'page' ? 'block' : 'none';
}
btnActionInput.onchange = () => toggleButtonModalFields(btnActionInput.value);


function updatePageSelect(selectedId) {
  btnPageInput.innerHTML = '';
  pages.forEach(page => {
    if (page.id === activePageId) return;
    const opt = document.createElement('option');
    opt.value = page.id;
    opt.textContent = page.name;
    if (page.id === selectedId) opt.selected = true;
    btnPageInput.appendChild(opt);
  });
}


document.getElementById('cancelBtnConfig').onclick = () => { buttonModal.style.display = 'none'; };
document.getElementById('saveBtnConfig').onclick = () => {
  if (!editingBtnElement) return;
  editingBtnElement.innerText = btnTextInput.value;
  editingBtnElement.dataset.action = btnActionInput.value;
  editingBtnElement.dataset.url = btnUrlInput.value;
  editingBtnElement.dataset.pageId = btnPageInput.value;
  buttonModal.style.display = 'none';
  saveCurrentPageBlocks();
};


// === ЭКСПОРТ ===
exportBtn.onclick = async () => {
  saveCurrentPageBlocks();
  if (pages.every(p => p.blocks.length === 0)) return alert('Добавь хотя бы один блок!');


  try {
    const dirHandle = await window.showDirectoryPicker();
    const siteDir = await dirHandle.getDirectoryHandle('my-site', { create: true });
    const publicDir = await siteDir.getDirectoryHandle('public', { create: true });


    await prepareImagesForExport(publicDir);


    const siteType = document.getElementById('siteTypeSelect') ? document.getElementById('siteTypeSelect').value : 'multi';
    const isSpa = siteType === 'spa';
    let hasAuth = false;


    if (isSpa) {
      const { html, pageHasAuth } = generateSpaHTML();
      hasAuth = pageHasAuth;
      await writeFile(publicDir, 'index.html', html);
    } else {
      for (const page of pages) {
        const { html, pageHasAuth } = generatePageHTML(page);
        if (pageHasAuth) hasAuth = true;
        const filename = pageFilename(page);
        await writeFile(publicDir, filename, html);
      }
    }


    await writeFile(publicDir, 'style.css', generateSiteCSS());
    await writeFile(publicDir, 'script.js', generateClientScript(hasAuth, isSpa));
    await writeFile(siteDir, 'server.js', generateServerJS(hasAuth));


    const pkgJson = JSON.stringify({
      name: 'my-site', version: '1.0.0', main: 'server.js',
      scripts: { start: 'node server.js' },
      dependencies: { express: '^4.18.2', sqlite3: '^5.1.6', cors: '^2.8.5', 'express-session': '^1.17.3' }
    }, null, 2);
    await writeFile(siteDir, 'package.json', pkgJson);


    alert(`✅ ${isSpa ? 'Одностраничный сайт (SPA)' : 'Многостраничный сайт'} успешно создан!\n\nЧтобы запустить его, зайди в папку my-site и выполни:\nnpm install\nnpm start`);
  } catch (err) {
    if (err.name !== 'AbortError') alert('Ошибка: ' + err.message);
  }
};


async function writeFile(dirHandle, filename, content) {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}


async function prepareImagesForExport(publicDir) {
  const imagesDir = await publicDir.getDirectoryHandle('images', { create: true });
  for (const page of pages) {
    for (const blockData of page.blocks) {
      const doc = new DOMParser().parseFromString(blockData.content, 'text/html');
      
      if (blockData.type === 'image') {
        const gallery = doc.querySelector('.image-gallery');
        if (gallery) {
          gallery.className = `image-gallery layout-${blockData.imageLayout || 'row'}`;
        }
      }
      
      const imgs = doc.querySelectorAll('img');
      for (let i = 0; i < imgs.length; i++) {
        const img = imgs[i];
        const src = img.getAttribute('src') || '';
        if (!src.startsWith('data:image/')) continue;
        
        const match = src.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (!match) continue;
        
        let ext = match[1].split('+')[0];
        if (ext === 'jpeg') ext = 'jpg';
        if (ext === 'svg+xml') ext = 'svg';
        if (ext === 'x-icon') ext = 'ico';
        
        const base64 = match[2];
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let j = 0; j < binary.length; j++) bytes[j] = binary.charCodeAt(j);
        
        const filename = `img-${blockData.id}-${i}-${Date.now()}.${ext}`;
        const fileHandle = await imagesDir.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(new Blob([bytes]));
        await writable.close();
        
        img.setAttribute('src', 'images/' + filename);
      }
      blockData.content = doc.body.innerHTML;
    }
  }
}


function generateBlockHTML(blockData, isSpa) {
  let inner = blockData.content || '';
  inner = inner.replace(/contenteditable="true"/g, '');
  let pageHasAuth = false;


  if (blockData.type === 'button') {
    const btn = new DOMParser().parseFromString(inner, 'text/html').querySelector('button');
    if (btn) {
      const action = btn.dataset.action || 'alert';
      const url = btn.dataset.url || '';
      const pageId = btn.dataset.pageId || '';
      const text = btn.innerText;
      if (action === 'alert') inner = `<button onclick="alert('Привет!')">${text}</button>`;
      else if (action === 'link' && url) inner = `<button onclick="window.location.href='${url}'">${text}</button>`;
      else if (action === 'page' && pageId) {
        if (isSpa) {
          inner = `<button onclick="window.location.hash='${pageId}'">${text}</button>`;
        } else {
          const targetPage = pages.find(p => p.id === pageId);
          inner = `<button onclick="window.location.href='${pageFilename(targetPage)}'">${text}</button>`;
        }
      } else if (action === 'auth') {
        pageHasAuth = true;
        inner = `<button onclick="openAuthModal()">${text}</button>`;
      }
    }
  }


  if (blockData.type === 'auth' || blockData.type === 'login') {
    pageHasAuth = true;
    const parsed = new DOMParser().parseFromString(inner, 'text/html');
    const title = parsed.querySelector('.auth-title') ? parsed.querySelector('.auth-title').innerText : '';
    const btnText = parsed.querySelector('.auth-btn-text') ? parsed.querySelector('.auth-btn-text').innerText : '';
    const suffix = blockData.id;


    let redirectStr = '';
    if (blockData.redirectPageId) {
      if (isSpa) {
        redirectStr = '#' + blockData.redirectPageId;
      } else {
        const targetPage = pages.find(p => p.id === blockData.redirectPageId);
        if (targetPage) redirectStr = pageFilename(targetPage);
      }
    }
    const redirectEsc = String(redirectStr).replace(/'/g, "\\'");


    let inputsHTML = '';
    const tempDiv = parsed.querySelector('.auth-fields-container');
    if (tempDiv) {
      const inputs = tempDiv.querySelectorAll('input');
      inputs.forEach((inp, i) => {
        const inputType = inp.type || 'text';
        const placeholder = inp.placeholder || ('Поле ' + (i + 1));
        inputsHTML += `<input type="${inputType}" class="auth-input-${suffix}" placeholder="${placeholder}">`;
      });
    }


    const mode = blockData.type === 'auth' ? 'register' : 'login';
    
    let toggleOnClick = '';
    let toggleStyle = '';
    if (blockData.togglePageId) {
      if (isSpa) {
        toggleOnClick = `onclick="window.location.hash='${blockData.togglePageId}'"`;
      } else {
        const targetTogglePage = pages.find(p => p.id === blockData.togglePageId);
        if (targetTogglePage) {
          toggleOnClick = `onclick="window.location.href='${pageFilename(targetTogglePage)}'"`;
        }
      }
    } else {
      toggleStyle = `style="cursor: default; text-decoration: none;"`;
    }


    const toggleHtml = blockData.type === 'auth'
      ? `<div class="form-toggle" ${toggleOnClick} ${toggleStyle}>Уже есть аккаунт? Войти</div>`
      : `<div class="form-toggle" ${toggleOnClick} ${toggleStyle}>Нет аккаунта? Зарегистрироваться</div>`;


    inner = `
      <div class="auth-form" style="display:flex; flex-direction:column; height:100%;">
        <h3 class="auth-title">${title}</h3>
        ${inputsHTML}
        <button onclick="handleAuth('${mode}', '${suffix}', '${redirectEsc}')">${btnText}</button>
        ${toggleHtml}
      </div>
    `;
  }


  // ✨ Применяем видимость элементов КАРТОЧКИ для экспорта
  if (blockData.type === 'card') {
    const doc = new DOMParser().parseFromString(inner, 'text/html');
    const card = doc.querySelector('.block-card');
    if (card) {
      const showImage = blockData.showImage !== false;
      const showTitle = blockData.showTitle !== false;
      const showText  = blockData.showText  !== false;
      // Если фото не загружено — скрываем область фото, чтобы на сайте не было плейсхолдера
      const hasImg = card.querySelector('.card-image-wrap img');
      card.classList.toggle('hide-image', !showImage || !hasImg);
      card.classList.toggle('hide-title', !showTitle);
      card.classList.toggle('hide-text',  !showText);
      inner = doc.body.innerHTML;
    }
  }


  let customStyles = {};
  try { customStyles = blockData.customStyles ? JSON.parse(blockData.customStyles) : {}; } catch (e) {}
  let styleStr = `position: absolute; left: ${blockData.x}px; top: ${blockData.y}px; width: ${blockData.width}; height: ${blockData.height};`;
  if (customStyles.bgColor) styleStr += ` background-color: ${customStyles.bgColor};`;


  let animAttr = blockData.animation ? ` data-anim="${blockData.animation}"` : '';


  return { 
    html: `<div class="block-${blockData.type}" ${animAttr} style="${styleStr}">\n${inner}\n</div>\n`,
    pageHasAuth 
  };
}


function generatePageHTML(page) {
  let htmlBody = '';
  let pageHasAuth = false;


  page.blocks.forEach(blockData => {
    const res = generateBlockHTML(blockData, false);
    htmlBody += res.html;
    if (res.pageHasAuth) pageHasAuth = true;
  });


  let bodyStyle = `position: relative; min-height: 100vh; margin: 0; background-color: ${page.bgColor || '#ffffff'};`;
  if (page.bgImage) {
    bodyStyle += ` background-image: url('${page.bgImage}'); background-size: ${page.bgSize || 'cover'}; background-position: center; background-repeat: no-repeat;`;
  }


  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${page.name}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body style="${bodyStyle}">
${htmlBody}
  <script src="script.js"></script>
</body>
</html>`;


  return { html, pageHasAuth };
}


function generateSpaHTML() {
  let htmlBody = '';
  let pageHasAuth = false;


  pages.forEach((page, index) => {
    let pageBlocksHtml = '';
    page.blocks.forEach(blockData => {
      const res = generateBlockHTML(blockData, true);
      pageBlocksHtml += res.html;
      if (res.pageHasAuth) pageHasAuth = true;
    });


    const isFirst = index === 0;
    const displayStyle = isFirst ? 'block' : 'none';
    
    let pageStyle = `position: relative; min-height: 100vh; display: ${displayStyle}; background-color: ${page.bgColor || '#ffffff'};`;
    if (page.bgImage) {
      pageStyle += ` background-image: url('${page.bgImage}'); background-size: ${page.bgSize || 'cover'}; background-position: center; background-repeat: no-repeat;`;
    }


    htmlBody += `<div id="${page.id}" class="spa-page" style="${pageStyle}">\n${pageBlocksHtml}\n</div>\n`;
  });


  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SPA Сайт</title>
  <link rel="stylesheet" href="style.css">
</head>
<body style="margin: 0;">
${htmlBody}
  <script src="script.js"></script>
</body>
</html>`;
  return { html, pageHasAuth };
}


function generateSiteCSS() {
  return `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: system-ui, sans-serif; color: #333; overflow-x: hidden; }


font[size="1"] { font-size: 10px; }
font[size="2"] { font-size: 13px; }
font[size="3"] { font-size: 16px; }
font[size="4"] { font-size: 18px; }
font[size="5"] { font-size: 24px; }
font[size="6"] { font-size: 32px; }
font[size="7"] { font-size: 48px; }


.block-header { background: #1e293b; color: white; padding: 20px; display: flex; align-items: center; justify-content: center; height: 100%; }
.block-hero { background: linear-gradient(135deg,#667eea,#764ba2); color: white; padding: 20px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; height: 100%; }
.block-text { padding: 20px; height: 100%; overflow-y: auto; }


/* Карточка с фото */
.block-card { background: #ffffff; border: 1px solid #e2e8f0; display: flex; flex-direction: column; height: 100%; overflow: hidden; border-radius: 8px; }
.card-image-wrap { width: 100%; height: 160px; background: #e2e8f0; display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; }
.card-image-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
.card-text-wrap { padding: 15px; flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
.card-text-wrap h3 { margin-bottom: 8px; font-size: 18px; }
.card-text-wrap p { font-size: 14px; color: #475569; line-height: 1.5; }


/* ✨ Расположение фото в карточке */
.block-card.card-layout-top { flex-direction: column; }
.block-card.card-layout-bottom { flex-direction: column-reverse; }
.block-card.card-layout-left { flex-direction: row; align-items: stretch; }
.block-card.card-layout-right { flex-direction: row-reverse; align-items: stretch; }


.block-card.card-layout-top .card-image-wrap,
.block-card.card-layout-bottom .card-image-wrap {
  width: 100%;
  height: 160px;
  flex: 0 0 160px;
}


.block-card.card-layout-left .card-image-wrap,
.block-card.card-layout-right .card-image-wrap {
  width: 42%;
  flex: 0 0 42%;
  height: auto;
  min-height: 120px;
}


.block-card.card-layout-left .card-text-wrap,
.block-card.card-layout-right .card-text-wrap {
  flex: 1;
  min-width: 0;
}


/* ✨ Видимость элементов карточки */
.block-card.hide-image .card-image-wrap { display: none; }
.block-card.hide-title .card-text-wrap h3 { display: none; }
.block-card.hide-text  .card-text-wrap p  { display: none; }


.block-button { display: flex; align-items: center; justify-content: center; padding: 20px; height: 100%; }
.block-button button { background: #3b82f6; color: white; border: none; padding: 12px 28px; border-radius: 8px; cursor: pointer; font-size: 16px; }
.block-footer { background: #1e293b; color: #cbd5e1; display: flex; align-items: center; justify-content: center; height: 100%; }


.block-image { display: flex; align-items: center; justify-content: center; height: 100%; padding: 10px; overflow: hidden; box-sizing: border-box; width: 100%; }
.image-gallery { display: flex; gap: 10px; width: 100%; height: 100%; overflow: hidden; box-sizing: border-box; }
.image-gallery.layout-row { flex-direction: row; flex-wrap: wrap; align-content: flex-start; justify-content: center; }
.image-gallery.layout-column { flex-direction: column; flex-wrap: nowrap; align-items: center; justify-content: flex-start; overflow-y: auto; }
.image-gallery.layout-grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); grid-auto-rows: minmax(0, 1fr); justify-items: center; align-items: center; }
.image-gallery.layout-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: minmax(0, 1fr); justify-items: center; align-items: center; }
.image-gallery.layout-grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: minmax(0, 1fr); justify-items: center; align-items: center; }
.image-gallery img { max-width: 100%; max-height: 100%; object-fit: cover; border-radius: 6px; flex-shrink: 1; }


.block-auth, .block-login { background: #ffffff; display: flex; flex-direction: column; justify-content: center; padding: 20px; height: 100%; border: 1px solid #e2e8f0; border-radius: 8px; }
.block-auth h3, .block-login h3 { text-align: center; margin-bottom: 15px; color: #1e293b; }
.block-auth input, .block-login input, .auth-form input { width: 100%; margin-bottom: 10px; padding: 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-family: inherit; }
.block-auth button, .block-login button, .auth-form button { width: 100%; padding: 10px; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; font-family: inherit; transition: 0.2s; }
.block-auth button, .auth-form button { background: #22c55e; color: white; }
.block-auth button:hover, .auth-form button:hover { background: #16a34a; }
.block-login button { background: #3b82f6; color: white; }
.block-login button:hover { background: #2563eb; }


.form-toggle { text-align: center; font-size: 13px; color: #64748b; margin-top: 10px; cursor: pointer; text-decoration: underline; }
.form-toggle:hover { color: #3b82f6; }


[data-anim] { opacity: 0; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes slideUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
@keyframes slideDown { from { opacity: 0; transform: translateY(-40px); } to { opacity: 1; transform: translateY(0); } }
@keyframes slideLeft { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(0); } }
@keyframes slideRight { from { opacity: 0; transform: translateX(-40px); } to { opacity: 1; transform: translateX(0); } }
@keyframes zoomIn { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }
@keyframes bounceIn { 
  0% { opacity: 0; transform: scale(0.3); } 
  50% { opacity: 1; transform: scale(1.05); } 
  70% { transform: scale(0.9); } 
  100% { transform: scale(1); } 
}


@keyframes slideLoopLeftRight {
  0%, 100% { transform: translateX(0); opacity: 1; }
  25% { transform: translateX(-100vw); opacity: 0; }
  26% { transform: translateX(100vw); opacity: 0; }
  50% { transform: translateX(0); opacity: 1; }
}
@keyframes slideLoopRightLeft {
  0%, 100% { transform: translateX(0); opacity: 1; }
  25% { transform: translateX(100vw); opacity: 0; }
  26% { transform: translateX(-100vw); opacity: 0; }
  50% { transform: translateX(0); opacity: 1; }
}


.anim-fadeIn { animation: fadeIn 1s ease forwards; }
.anim-slideUp { animation: slideUp 1s ease forwards; }
.anim-slideDown { animation: slideDown 1s ease forwards; }
.anim-slideLeft { animation: slideLeft 1s ease forwards; }
.anim-slideRight { animation: slideRight 1s ease forwards; }
.anim-zoomIn { animation: zoomIn 1s ease forwards; }
.anim-bounceIn { animation: bounceIn 1s ease forwards; }
.anim-slideLoopLeftRight { animation: slideLoopLeftRight 3s ease-in-out infinite; }
.anim-slideLoopRightLeft { animation: slideLoopRightLeft 3s ease-in-out infinite; }
`;
}


function generateClientScript(hasAuth, isSpa) {
  let script = `
document.addEventListener('DOMContentLoaded', () => {
  const animObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const anim = entry.target.dataset.anim;
        if (anim) {
          entry.target.classList.add('anim-' + anim);
          animObserver.unobserve(entry.target);
        }
      }
    });
  }, { threshold: 0.1 });


  function observeAnims() {
    document.querySelectorAll('[data-anim]:not([data-anim-observed])').forEach(el => {
      el.dataset.animObserved = 'true';
      animObserver.observe(el);
    });
  }


  observeAnims();


  if (${isSpa}) {
    window.addEventListener('hashchange', () => {
      setTimeout(observeAnims, 50);
    });
  }
});
`;


  if (isSpa) {
    script += `
function showPage(id) {
  document.querySelectorAll('.spa-page').forEach(p => p.style.display = 'none');
  const target = document.getElementById(id);
  if (target) target.style.display = 'block';
}


window.addEventListener('DOMContentLoaded', () => {
  const hash = window.location.hash.substring(1);
  if (hash) showPage(hash);
});


window.addEventListener('hashchange', () => {
  const hash = window.location.hash.substring(1);
  if (hash) showPage(hash);
});
`;
  }


  if (hasAuth) {
    script += `
async function handleAuth(mode, suffix, redirect) {
  const inputs = document.querySelectorAll('.auth-input-' + suffix);
  const values = Array.from(inputs).map(inp => inp.value.trim());
  const passwordInputs = Array.from(inputs).filter(inp => inp.type === 'password');


  if (mode === 'register' && passwordInputs.length >= 2) {
    const p1 = passwordInputs[0].value;
    const p2 = passwordInputs[1].value;
    if (p1 !== p2) return alert('Пароли не совпадают!');
  }


  const username = values[0];
  const password = passwordInputs.length > 0 ? passwordInputs[0].value : values[values.length - 1];


  if (!username || !password) return alert('Заполни логин и пароль!');


  try {
    const res = await fetch('/api/' + mode, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, allFields: values })
    });
    const data = await res.json();
    if (res.ok) {
      alert('Успешно! ' + (mode === 'login' ? 'Вы вошли.' : 'Вы зарегистрированы!'));
      if (redirect) window.location.href = redirect;
    } else {
      alert(data.error || 'Ошибка!');
    }
  } catch (e) {
    alert('Сервер недоступен.');
  }
}
function openAuthModal() { alert('Форма уже на сайте!'); }
`;
  }
  return script;
}


function generateServerJS(hasAuth) {
  if (!hasAuth) {
    return `const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => {
  const filePath = req.path === '/' ? 'index.html' : req.path.slice(1);
  res.sendFile(path.join(__dirname, 'public', filePath));
});
app.listen(PORT, () => {
  console.log('Сайт успешно запущен!');
  console.log('Перейдите по ссылке: http://localhost:' + PORT);
});`;
  }


  return `const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const session = require('express-session');
const app = express();
const PORT = 3000;
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({ secret: 'my-site-secret', resave: false, saveUninitialized: true }));


const db = new sqlite3.Database('./users.db');
db.run(\`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE, password TEXT)\`);


app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Введи логин и пароль' });
  db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, password], function(err) {
    if (err) return res.status(400).json({ error: 'Пользователь уже существует' });
    req.session.user = { username };
    res.json({ success: true });
  });
});


app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  db.get('SELECT * FROM users WHERE username = ? AND password = ?', [username, password], (err, row) => {
    if (err || !row) return res.status(401).json({ error: 'Неверный логин или пароль' });
    req.session.user = { username: row.username };
    res.json({ success: true });
  });
});


app.get('/api/me', (req, res) => {
  if (req.session.user) res.json({ loggedIn: true, username: req.session.user.username });
  else res.json({ loggedIn: false });
});


app.get('/api/logout', (req, res) => { req.session.destroy(); res.json({ success: true }); });


app.get('*', (req, res) => {
  const filePath = req.path === '/' ? 'index.html' : req.path.slice(1);
  res.sendFile(path.join(__dirname, 'public', filePath));
});


app.listen(PORT, () => {
  console.log('Сайт с БД успешно запущен!');
  console.log('Перейдите по ссылке: http://localhost:' + PORT);
});`;
}