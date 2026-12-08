class DestinityCatalog {
  constructor(catalog) {
    this.cards = Array.from(catalog.querySelectorAll('[data-destinity-product]'), (card) => ({
      element: card,
      select: card.querySelector('[data-variant]'),
      model: this.readModel(card.dataset.productTitle),
    }));
    this.count = catalog.querySelector('[data-product-count]');

    const models = new Set();
    for (const card of this.cards) {
      card.options = Array.from(card.select?.options ?? [], (option) => ({
        element: option,
        model: this.readModel(option.textContent) || card.model,
        disabled: option.disabled,
      }));
      for (const model of card.options.length ? card.options.map((option) => option.model) : [card.model]) {
        if (model) models.add(model);
      }
      card.select?.addEventListener('change', () => this.updateVariant(card));
    }

    const buttons = catalog.querySelector('[data-model-buttons]');
    for (const model of [...models].sort((a, b) => b.localeCompare(a, 'es', { numeric: true }))) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.model = model;
      button.setAttribute('aria-pressed', 'false');
      button.textContent = model;
      buttons.append(button);
    }

    catalog.querySelector('[data-models]').hidden = models.size === 0;
    buttons.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-model]');
      if (!button) return;
      buttons.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      this.filter(button.dataset.model);
    });
    this.filter('');
  }

  readModel(text) {
    const match = text.match(/\biPhone\s+(\d+)(?:\s+(Pro Max|Pro|Plus|Mini|Air))?\b/i);
    if (!match) return '';
    const suffix = match[2]?.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
    return ['iPhone', match[1], suffix].filter(Boolean).join(' ');
  }

  filter(model) {
    let count = 0;
    for (const card of this.cards) {
      const matches = !model || (card.options.length
        ? card.options.some((option) => option.model === model)
        : card.model === model);
      card.element.hidden = !matches;
      if (!matches) continue;
      count++;

      if (card.select) {
        for (const option of card.options) {
          option.element.hidden = Boolean(model && option.model !== model);
          option.element.disabled = option.disabled || option.element.hidden;
        }
        const selected = card.select.selectedOptions[0];
        if (!selected || selected.disabled) {
          card.select.selectedIndex = card.options.findIndex(({ element }) => !element.disabled);
        }
        this.updateVariant(card);
      }
    }
    this.count.textContent = count === 1 ? '1 producto' : `${count} productos`;
  }

  updateVariant({ element, select }) {
    const option = select.selectedOptions[0];
    element.querySelector('button[name="add"]').disabled = !option || option.disabled;
    const price = element.querySelector('[data-price]');
    const compare = element.querySelector('[data-compare-price]');
    price.textContent = option?.dataset.price ?? 'Agotado';
    compare.textContent = option?.dataset.compare ?? '';
    compare.hidden = !option?.dataset.compare;
    element.querySelector('input[name="quantity"]').value = option?.dataset.min ?? 1;
  }
}

function initializeCatalogs(root) {
  for (const catalog of root.querySelectorAll('[data-destinity-catalog]')) {
    if (catalog.dataset.initialized) continue;
    catalog.dataset.initialized = 'true';
    new DestinityCatalog(catalog);
  }
}

initializeCatalogs(document);
document.addEventListener('shopify:section:load', (event) => initializeCatalogs(event.target));
