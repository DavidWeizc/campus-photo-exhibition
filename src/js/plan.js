/**
 * 原生 DOM 观展清单模块（仅在本次页面浏览中保留，不写入 localStorage）
 * 严格使用 createElement()、append() 创建并插入节点；
 * 在清单容器上监听点击，使用 closest() 定位列表项并调用 remove() 删除；
 * 支持保序、防重、实时计数、空态切换及移除最后一项后焦点移至清单标题。
 */

/**
 * 格式化两位数序号（01, 02, ...）
 * @param {number} index
 */
function formatOrder(index) {
  return String(index).padStart(2, '0');
}

/**
 * 创建单条观展清单 DOM 节点（全部使用 document.createElement 与 append）
 * @param {object} photo
 * @param {number} orderNumber
 * @returns {HTMLLIElement}
 */
function createPlanListItem(photo, orderNumber) {
  const li = document.createElement('li');
  li.className = 'plan-item';
  li.dataset.planItem = 'true';
  li.dataset.photoId = photo.id;

  const mainBox = document.createElement('div');
  mainBox.className = 'plan-item__main';

  const indexSpan = document.createElement('span');
  indexSpan.className = 'plan-item__index';
  indexSpan.textContent = formatOrder(orderNumber);

  const thumb = document.createElement('img');
  thumb.className = 'plan-item__thumb';
  thumb.src = photo.src;
  thumb.alt = photo.alt;
  thumb.width = 64;
  thumb.height = 48;
  thumb.loading = 'lazy';

  const infoBox = document.createElement('div');
  infoBox.className = 'plan-item__info';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'plan-item__title';
  titleSpan.textContent = photo.title;

  const metaSpan = document.createElement('span');
  metaSpan.className = 'plan-item__meta';
  metaSpan.textContent = `${photo.categoryLabel} · ${photo.location}`;

  infoBox.append(titleSpan, metaSpan);
  mainBox.append(indexSpan, thumb, infoBox);

  const actionsBox = document.createElement('div');
  actionsBox.className = 'plan-item__actions';

  const viewBtn = document.createElement('button');
  viewBtn.type = 'button';
  viewBtn.className = 'plan-view-btn';
  viewBtn.dataset.planAction = 'view';
  viewBtn.setAttribute('aria-label', `打开《${photo.title}》大图预览`);
  viewBtn.textContent = '查看';

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'plan-remove-btn';
  removeBtn.dataset.planAction = 'remove';
  removeBtn.setAttribute('aria-label', `从本次观展清单移除《${photo.title}》`);
  removeBtn.textContent = '移除';

  actionsBox.append(viewBtn, removeBtn);
  li.append(mainBox, actionsBox);

  return li;
}

/**
 * 创建观展清单控制器
 * @param {object} options
 * @param {HTMLOListElement} options.listEl
 * @param {HTMLElement} options.emptyEl
 * @param {HTMLElement} options.headingEl
 * @param {HTMLElement[]} options.countEls
 * @param {(photoId: string, triggerEl: HTMLElement) => void} options.onViewPhoto
 * @param {(photoId: string) => void} options.onChange
 */
export function createVisitPlanController({
  listEl,
  emptyEl,
  headingEl,
  countEls,
  onViewPhoto,
  onChange,
}) {
  // 仅保存在当前页面会话内存中，不持久化到 localStorage
  const plannedIds = new Set();

  function syncCountersAndEmptyState() {
    const count = listEl.children.length;
    for (const el of countEls) {
      if (el) {
        el.textContent = String(count);
      }
    }

    const isEmpty = count === 0;
    listEl.hidden = isEmpty;
    emptyEl.hidden = !isEmpty;
  }

  function refreshOrderNumbers() {
    const items = listEl.children;
    for (let i = 0; i < items.length; i += 1) {
      const indexSpan = items[i].querySelector('.plan-item__index');
      if (indexSpan) {
        indexSpan.textContent = formatOrder(i + 1);
      }
    }
  }

  /**
   * 检查作品是否已在本次观展清单中
   * @param {string} photoId
   */
  function has(photoId) {
    return plannedIds.has(photoId);
  }

  /**
   * 按加入顺序追加作品并防重
   * @param {object} photo
   * @returns {{ added: boolean, count: number }}
   */
  function add(photo) {
    if (!photo || !photo.id) {
      return { added: false, count: plannedIds.size };
    }

    if (plannedIds.has(photo.id)) {
      return { added: false, count: plannedIds.size };
    }

    plannedIds.add(photo.id);
    const itemEl = createPlanListItem(photo, listEl.children.length + 1);
    // 使用 append() 将新建节点追加到清单末尾，保持加入顺序
    listEl.append(itemEl);

    syncCountersAndEmptyState();
    onChange?.(photo.id);
    return { added: true, count: plannedIds.size };
  }

  // 在清单容器上监听点击事件，使用 closest() 定位目标列表项并调用 remove()
  listEl.addEventListener('click', (event) => {
    const actionBtn = event.target.closest('[data-plan-action]');
    if (!actionBtn || !listEl.contains(actionBtn)) return;

    const itemEl = actionBtn.closest('[data-plan-item]');
    if (!itemEl) return;

    const photoId = itemEl.dataset.photoId;
    const action = actionBtn.dataset.planAction;

    if (action === 'view') {
      onViewPhoto?.(photoId, actionBtn);
      return;
    }

    if (action === 'remove') {
      const nextSibling = itemEl.nextElementSibling;
      const prevSibling = itemEl.previousElementSibling;

      plannedIds.delete(photoId);
      // 严格调用原生 Element.remove() 删除 DOM 节点
      itemEl.remove();

      refreshOrderNumbers();
      syncCountersAndEmptyState();
      onChange?.(photoId);

      if (listEl.children.length === 0) {
        // 移除最后一项后显示空态，并将键盘焦点移至清单标题
        headingEl.focus();
      } else {
        // 若仍有其他项，将焦点平稳移至相邻项的移除按钮，避免键盘焦点丢失
        const fallbackItem = nextSibling || prevSibling;
        const fallbackBtn = fallbackItem?.querySelector('.plan-remove-btn');
        fallbackBtn?.focus();
      }
    }
  });

  syncCountersAndEmptyState();

  return {
    add,
    has,
    getCount: () => plannedIds.size,
  };
}
