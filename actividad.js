'use strict';

const panel = document.querySelector('#exercise');
const symbols = [
  ['Sol', '☀'], ['Luna', '☾'], ['Flor', '✿'],
  ['Hoja', '❧'], ['Estrella', '★'], ['Corazón', '♥']
];

function newGame(focusFirst = false) {
  const deck = [...symbols, ...symbols];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  panel.replaceChildren(document.querySelector('#game-template').content.cloneNode(true));
  const board = panel.querySelector('.memory-grid');
  const message = panel.querySelector('.turn-message');
  let selected = [];
  let attempts = 0;
  let pairs = 0;

  function setCard(index, state) {
    const card = board.children[index];
    card.dataset.state = state;
    const label = state === 'hidden' ? 'boca abajo' : deck[index][0];
    const matched = state === 'matched';
    card.setAttribute('aria-label', 'Tarjeta ' + (index + 1) + ', ' + label + (matched ? ', pareja encontrada' : ''));
    card.setAttribute('aria-disabled', String(state !== 'hidden'));
  }

  function reveal(index) {
    if (selected.length === 2 || board.children[index].dataset.state !== 'hidden') return;
    selected.push(index);
    setCard(index, 'open');
    if (selected.length === 1) {
      message.textContent = deck[index][0] + '. Voltea otra tarjeta.';
      return;
    }

    attempts++;
    panel.querySelector('#attempt-count').textContent = attempts + (attempts === 1 ? ' intento' : ' intentos');
    const [first, second] = selected;
    if (deck[first][0] !== deck[second][0]) {
      message.textContent = deck[first][0] + ' y ' + deck[second][0] + '. Se voltearán en dos segundos.';
      window.setTimeout(() => {
        setCard(first, 'hidden');
        setCard(second, 'hidden');
        selected = [];
        message.textContent = 'Nuevo turno. Elige dos tarjetas.';
      }, 2000);
      return;
    }

    selected.forEach(i => setCard(i, 'matched'));
    selected = [];
    pairs++;
    panel.querySelector('#pair-count').textContent = pairs + ' de 6 parejas';
    message.textContent = '¡Pareja de ' + deck[first][0].toLowerCase() + '! Has encontrado ' + pairs + ' de 6.';
    if (pairs === symbols.length) {
      const result = panel.querySelector('#game-result');
      panel.querySelector('#last-match').textContent = 'Completaste las seis parejas en ' + attempts + ' intentos. En tu último turno reuniste las dos tarjetas de ' + deck[first][0].toLowerCase() + ' en las casillas ' + (first + 1) + ' y ' + (second + 1) + '.';
      result.hidden = false;
      result.querySelector('h3').focus();
    }
  }

  deck.forEach(([name, glyph], index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'memory-card';
    card.innerHTML = '<span class="card-turn" aria-hidden="true"><span class="card-back"><b>✧</b><small></small></span><span class="card-face"><b></b><small></small></span></span>';
    card.querySelector('.card-back small').textContent = index + 1;
    card.querySelector('.card-face b').textContent = glyph;
    card.querySelector('.card-face small').textContent = name;
    card.addEventListener('click', () => reveal(index));
    board.append(card);
    setCard(index, 'hidden');
  });

  panel.querySelector('#replay').addEventListener('click', () => newGame(true));
  if (focusFirst) board.firstElementChild.focus();
}
newGame();

// La copia descargada conserva los medios dentro del HTML, sin un servidor.
const definitions = [
  ['video', 'Mi video', 'Muestra una jugada y explica cómo elegiste la segunda tarjeta.', 'video/mp4,video/webm'],
  ['mapa', 'Mapa de los procesos', 'Relaciones entre memoria, motivación y pensamiento.', 'image/jpeg,image/png,image/webp'],
  ['diagrama', 'Diagrama del caso', 'Representa cómo una ubicación recordada orienta el próximo intento.', 'image/jpeg,image/png,image/webp'],
  ['reflexion', 'Mi reflexión manuscrita · Página 1', 'La memoria, la motivación y el pensamiento en el juego de parejas.', 'image/jpeg,image/png,image/webp'],
  ['reflexion2', 'Mi reflexión manuscrita · Página 2', 'La importancia de estos procesos en mi formación como futura psicóloga.', 'image/jpeg,image/png,image/webp']
];
const embedded = document.querySelector('#media-data');
const media = JSON.parse(embedded.textContent);
const grid = document.querySelector('#media-grid');
const status = document.querySelector('#media-status');
const exportButton = document.querySelector('#export');
const originalPage = document.documentElement.cloneNode(true);
originalPage.querySelector('#exercise').replaceChildren();
let pendingFiles = 0;

const viewer = document.createElement('dialog');
viewer.className = 'diagram-viewer';
viewer.setAttribute('aria-labelledby', 'viewer-title');
viewer.innerHTML = `<div class="viewer-tools">
  <h2 id="viewer-title"></h2>
  <button type="button" class="viewer-zoom">Ampliar</button>
  <button type="button" class="viewer-close" autofocus>Cerrar</button>
</div>
<div class="viewer-scroll" tabindex="0" role="region" aria-label="Imagen ampliable"><img alt=""></div>`;
document.body.append(viewer);
const viewerImage = viewer.querySelector('img');
const viewerZoom = viewer.querySelector('.viewer-zoom');
const viewerScroll = viewer.querySelector('.viewer-scroll');
viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
viewerZoom.addEventListener('click', () => {
  const enlarged = viewerScroll.classList.toggle('enlarged');
  viewerZoom.textContent = enlarged ? 'Ajustar a la ventana' : 'Ampliar';
  viewerScroll.scrollTo(0, 0);
});
viewer.addEventListener('close', () => viewerImage.removeAttribute('src'));

function openImage(title, source) {
  viewer.querySelector('h2').textContent = title;
  viewerImage.alt = title;
  viewerImage.src = source;
  viewerScroll.classList.remove('enlarged');
  viewerZoom.textContent = 'Ampliar';
  viewer.showModal();
  viewerScroll.scrollTo(0, 0);
}

function refreshExport() {
  exportButton.hidden = !Object.keys(media).length;
  exportButton.disabled = pendingFiles > 0;
}

for (const [key, title, description, accepted] of definitions) {
  const card = document.createElement('article');
  card.className = 'resource';
  card.id = 'material-' + key;
  const heading = document.createElement('h3');
  heading.textContent = title;
  const caption = document.createElement('p');
  caption.textContent = description;
  const preview = document.createElement('div');
  const label = document.createElement('label');
  label.className = 'file-label';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accepted;
  input.setAttribute('aria-label', 'Seleccionar archivo para ' + title);
  const labelText = document.createElement('span');
  label.append(labelText, input);
  card.append(heading, caption, preview, label);
  grid.append(card);

  function display() {
    preview.replaceChildren();
    labelText.textContent = media[key] ? 'Cambiar archivo' : 'Seleccionar archivo';
    if (!media[key]) return;
    const element = document.createElement(key === 'video' ? 'video' : 'img');
    if (key === 'video') {
      element.controls = true;
      element.preload = 'metadata';
      element.setAttribute('aria-label', title);
    } else {
      element.alt = title;
    }
    element.src = media[key];
    preview.append(element);
    if (key !== 'video') {
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'button diagram-preview';
      open.textContent = 'Vista previa';
      open.setAttribute('aria-label', 'Vista previa: ' + title);
      open.setAttribute('aria-haspopup', 'dialog');
      open.addEventListener('click', () => openImage(title, media[key]));
      preview.append(open);
    }
  }
  display();

  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    if (!accepted.split(',').includes(file.type)) {
      status.textContent = 'Selecciona un archivo con uno de estos formatos: ' + accepted.replaceAll('image/', '').replaceAll('video/', '').replaceAll(',', ', ') + '.';
      input.value = '';
      return;
    }
    input.disabled = true;
    pendingFiles++;
    refreshExport();
    status.textContent = 'Leyendo el archivo…';
    const reader = new FileReader();
    reader.onload = () => {
      media[key] = reader.result;
      display();
      status.textContent = 'Archivo incorporado. Guarda una copia antes de salir.';
    };
    reader.onerror = () => { status.textContent = 'No se pudo leer el archivo. Puedes seleccionarlo de nuevo.'; };
    reader.onloadend = () => {
      pendingFiles--;
      input.disabled = false;
      input.value = '';
      refreshExport();
    };
    reader.readAsDataURL(file);
  });
}
refreshExport();

exportButton.addEventListener('click', () => {
  const copy = originalPage.cloneNode(true);
  copy.querySelector('#media-data').textContent = JSON.stringify(media);
  const url = URL.createObjectURL(new Blob(['<!doctype html>\n', copy.outerHTML], {type:'text/html;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'entre-ideas-con-materiales.html';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  status.textContent = 'Copia preparada. Consérvala junto a estilos.css y actividad.js.';
});
