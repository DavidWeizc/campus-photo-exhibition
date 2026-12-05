/**
 * 展品筛选、HTML <template> 纯文本渲染与原生 <dialog> 预览模块
 */

/**
 * 组合筛选：关键词（标题 / 描述 / 类别 / 中文类别 / 地点）× 类别 × 仅看收藏
 * @param {Array} photos
 * @param {{ keyword: string, category: string, favoritesOnly: boolean }} filters
 * @param {Set<string>} favoriteIds
 */
export function filterPhotos(photos, filters, favoriteIds) {
  const normalizedKeyword = filters.keyword.trim().toLowerCase();

  return photos.filter((photo) => {
    if (filters.category !== 'all' && photo.category !== filters.category) {
      return false;
    }

    if (filters.favoritesOnly && !favoriteIds.has(photo.id)) {
      return false;
    }

    if (normalizedKeyword !== '') {
      const searchable = [
        photo.title,
        photo.description,
        photo.category,
        photo.categoryLabel,
        photo.location,
      ]
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(normalizedKeyword)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * 同步更新单张卡片上的收藏按钮状态
 * @param {Element} cardEl
 * @param {boolean} isFavorite
 * @param {string} photoTitle
 */
export function syncCardFavoriteState(cardEl, isFavorite, photoTitle) {
  const favBtn = cardEl.querySelector('[data-action="toggle-favorite"]');
  const favText = cardEl.querySelector('.fav-btn__text');
  if (!favBtn || !favText) return;

  favBtn.setAttribute('aria-pressed', String(isFavorite));
  favBtn.setAttribute('aria-label', isFavorite ? `已收藏，点击取消收藏《${photoTitle}》` : `收藏《${photoTitle}》`);
  favText.textContent = isFavorite ? '已收藏' : '收藏';
}

/**
 * 使用 HTML <template> 动态渲染展品卡片（标题、说明等全部通过 textContent 纯文本写入）
 * @param {HTMLElement} gridEl
 * @param {HTMLTemplateElement} templateEl
 * @param {Array} photos
 * @param {Set<string>} favoriteIds
 */
export function renderGalleryCards(gridEl, templateEl, photos, favoriteIds) {
  const fragment = document.createDocumentFragment();

  for (const photo of photos) {
    const clone = templateEl.content.cloneNode(true);
    const article = clone.querySelector('.photo-card');
    const previewTrigger = clone.querySelector('.photo-card__preview-trigger');
    const img = clone.querySelector('.photo-card__img');
    const chip = clone.querySelector('.category-chip');
    const titleEl = clone.querySelector('.photo-card__title');
    const descEl = clone.querySelector('.photo-card__desc');
    const locationEl = clone.querySelector('.photo-card__location');
    const detailBtn = clone.querySelector('.text-action-btn');

    article.dataset.photoId = photo.id;

    img.src = photo.src;
    img.alt = photo.alt;

    previewTrigger.setAttribute('aria-label', `预览作品《${photo.title}》大图与墙签信息`);
    detailBtn.setAttribute('aria-label', `预览详情：《${photo.title}》`);

    // 严格使用 textContent 写入纯文本，防止不受信任文本注入 HTML
    chip.textContent = photo.categoryLabel;
    titleEl.textContent = photo.title;
    descEl.textContent = photo.description;
    locationEl.textContent = `${photo.location} · ${photo.takenAt}`;

    syncCardFavoriteState(article, favoriteIds.has(photo.id), photo.title);
    fragment.append(clone);
  }

  gridEl.replaceChildren(fragment);
}

/**
 * 为不支持 <dialog closedby="any"> 的浏览器提供点击外部区域关闭的渐进增强回退
 * 遵循 Modern Web Guidance：检测 pointerdown 与 pointerup 均在对话框矩形外部时才关闭
 * @param {HTMLDialogElement} dialogEl
 */
export function setupDialogLightDismissFallback(dialogEl) {
  if ('closedBy' in HTMLDialogElement.prototype) {
    return;
  }

  const isOutside = (event) => {
    const rect = dialogEl.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  let pressedOutside = false;
  dialogEl.addEventListener('pointerdown', (event) => {
    pressedOutside = isOutside(event);
  });

  dialogEl.addEventListener('pointerup', (event) => {
    if (pressedOutside && isOutside(event)) {
      dialogEl.close();
    }
    pressedOutside = false;
  });
}
