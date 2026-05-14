/* ════════════════════════════════════════
   script.js — Quicklist
   ════════════════════════════════════════ */

(() => {

  /* ════════════════════════════════════════
     ESTADO DA APLICAÇÃO
     ════════════════════════════════════════ */

  const DEFAULT_ITEMS = [
    'Pão de forma',
    'Café preto',
    'Suco de laranja',
    'Bolacha',
  ];

  /** Carrega itens do localStorage ou usa os itens padrão */
  let items = JSON.parse(localStorage.getItem('quicklist_items') || 'null')
    ?? DEFAULT_ITEMS.map((name, i) => ({ id: i + 1, name, done: false }));

  /** Próximo ID único para novos itens */
  let nextId = Math.max(0, ...items.map(x => x.id)) + 1;

  /** Timer do toast */
  let toastTimer = null;

  /* ════════════════════════════════════════
     REFERÊNCIAS DO DOM
     ════════════════════════════════════════ */

  const listEl      = document.getElementById('itemList');
  const inputEl     = document.getElementById('itemInput');
  const addBtnEl    = document.getElementById('addBtn');
  const emptyEl     = document.getElementById('emptyState');
  const toastWrapEl = document.getElementById('toastWrap');
  const toastCloseEl= document.getElementById('toastClose');

  /* ════════════════════════════════════════
     PERSISTÊNCIA
     ════════════════════════════════════════ */

  /**
   * Salva o estado atual dos itens no localStorage.
   */
  function save() {
    localStorage.setItem('quicklist_items', JSON.stringify(items));
  }

  /* ════════════════════════════════════════
     RENDERIZAÇÃO
     ════════════════════════════════════════ */

  /**
   * Renderiza toda a lista do zero.
   * Usado apenas na inicialização.
   */
  function render() {
    listEl.innerHTML = '';
    items.forEach(item => listEl.appendChild(createRow(item)));
    toggleEmpty();
  }

  /**
   * Mostra/oculta o estado vazio conforme o array de itens.
   */
  function toggleEmpty() {
    emptyEl.classList.toggle('visible', items.length === 0);
  }

  /**
   * Cria e retorna o elemento <li> de um item.
   * @param {{ id: number, name: string, done: boolean }} item
   * @returns {HTMLLIElement}
   */
  function createRow(item) {
    const li   = document.createElement('li');
    const cbId = `cb-${item.id}`;

    li.className  = 'item-row' + (item.done ? ' done' : '');
    li.dataset.id = item.id;

    li.innerHTML = `
      <label class="checkbox-wrap" for="${cbId}" aria-label="Marcar ${escapeHtml(item.name)}">
        <input type="checkbox" id="${cbId}" ${item.done ? 'checked' : ''} />
        <span class="checkbox-custom">
          <svg width="11" height="9" viewBox="0 0 11 9" fill="none"
               xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M1 4.5L4 7.5L10 1"
                  stroke="currentColor" stroke-width="2"
                  stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
      </label>

      <span class="item-label"
            tabindex="0" role="button"
            aria-label="Alternar ${escapeHtml(item.name)}">
        ${escapeHtml(item.name)}
      </span>

      <button class="del-btn" title="Remover item"
              aria-label="Remover ${escapeHtml(item.name)}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6l-1 14H6L5 6"></path>
          <path d="M10 11v6"></path>
          <path d="M14 11v6"></path>
          <path d="M9 6V4h6v2"></path>
        </svg>
      </button>`;

    /* ── Eventos do item ── */
    const cbEl    = li.querySelector('input[type="checkbox"]');
    const labelEl = li.querySelector('.item-label');

    // Marcar/desmarcar
    const toggle = () => {
      item.done = !item.done;
      li.classList.toggle('done', item.done);
      cbEl.checked = item.done;
      save();
    };

    cbEl.addEventListener('change', toggle);
    labelEl.addEventListener('click', toggle);
    labelEl.addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggle();
      }
    });

    // Deletar
    li.querySelector('.del-btn').addEventListener('click', () => {
      removeItem(item.id, li);
    });

    return li;
  }

  /* ════════════════════════════════════════
     ADICIONAR ITEM
     ════════════════════════════════════════ */

  /**
   * Lê o input, valida e adiciona um novo item à lista.
   */
  function addItem() {
    const name = inputEl.value.trim();

    if (!name) {
      inputEl.focus();
      shake(inputEl);
      return;
    }

    const item = { id: nextId++, name, done: false };
    items.push(item);
    save();

    const row = createRow(item);
    listEl.appendChild(row);
    toggleEmpty();

    inputEl.value = '';
    inputEl.focus();
  }

  /**
   * Animação de shake quando o campo está vazio.
   * @param {HTMLElement} el
   */
  function shake(el) {
    el.animate(
      [
        { transform: 'translateX(0)'  },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(6px)'  },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(0)'  },
      ],
      { duration: 300, easing: 'ease-out' }
    );
  }

  /* ════════════════════════════════════════
     REMOVER ITEM
     ════════════════════════════════════════ */

  /**
   * Aplica animação de saída e remove o item do estado e do DOM.
   * @param {number}          id  - ID do item
   * @param {HTMLLIElement}   li  - Elemento correspondente
   */
  function removeItem(id, li) {
    li.classList.add('removing');

    li.addEventListener('animationend', () => {
      items = items.filter(x => x.id !== id);
      li.remove();
      toggleEmpty();
      save();
      showToast();
    }, { once: true });
  }

  /* ════════════════════════════════════════
     TOAST — "Item removido"
     ════════════════════════════════════════ */

  /** Exibe o toast e reinicia o timer de auto-hide. */
  function showToast() {
    clearTimeout(toastTimer);
    toastWrapEl.classList.add('show');
    toastTimer = setTimeout(hideToast, 3500);
  }

  /** Oculta o toast. */
  function hideToast() {
    toastWrapEl.classList.remove('show');
  }

  /* ════════════════════════════════════════
     UTILITÁRIOS
     ════════════════════════════════════════ */

  /**
   * Escapa caracteres HTML para evitar XSS.
   * @param {string} str
   * @returns {string}
   */
  function escapeHtml(str) {
    return str
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;');
  }

  /* ════════════════════════════════════════
     EVENT LISTENERS
     ════════════════════════════════════════ */

  addBtnEl.addEventListener('click', addItem);

  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') addItem();
  });

  toastCloseEl.addEventListener('click', hideToast);

  /* ════════════════════════════════════════
     INICIALIZAÇÃO
     ════════════════════════════════════════ */

  render();

})();
