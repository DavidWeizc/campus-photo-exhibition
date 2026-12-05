import './styles/main.css';
import { loadGalleryData } from './js/data.js';
import { loadFavorites, saveFavorites } from './js/storage.js';
import {
  filterPhotos,
  renderGalleryCards,
  syncCardFavoriteState,
  setupDialogLightDismissFallback,
} from './js/gallery.js';
import { createVisitPlanController } from './js/plan.js';

/**
 * 应用核心状态
 */
const state = {
  photos: [],
  photoMap: new Map(),
  favorites: new Set(),
  filters: {
    keyword: '',
    category: 'all',
    favoritesOnly: false,
  },
  activePreviewId: null,
  lastTriggerEl: null,
};

/**
 * 页面关键 DOM 引用
 */
const dom = {
  statTotal: document.getElementById('stat-total'),
  statVisible: document.getElementById('stat-visible'),
  statFavorites: document.getElementById('stat-favorites'),
  statPlan: document.getElementById('stat-plan'),
  navPlanCount: document.getElementById('nav-plan-count'),
  resultCounter: document.getElementById('result-counter'),

  filterForm: document.getElementById('filter-form'),
  searchInput: document.getElementById('search-input'),
  categorySelect: document.getElementById('category-select'),
  favoritesOnlyInput: document.getElementById('favorites-only'),
  favoritesOnlyState: document.getElementById('favorites-only-state'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),
  emptyResetBtn: document.getElementById('empty-reset-btn'),

  storageNotice: document.getElementById('storage-notice'),
  galleryStatus: document.getElementById('gallery-status'),
  emptyResultPanel: document.getElementById('empty-result-panel'),
  galleryGrid: document.getElementById('gallery-grid'),
  cardTemplate: document.getElementById('photo-card-template'),

  planHeading: document.getElementById('plan-heading'),
  planCount: document.getElementById('plan-count'),
  planEmpty: document.getElementById('plan-empty'),
  planList: document.getElementById('plan-list'),

  previewDialog: document.getElementById('preview-dialog'),
  dialogCategoryKicker: document.getElementById('dialog-category-kicker'),
  dialogImg: document.getElementById('dialog-img'),
  dialogTitle: document.getElementById('dialog-title'),
  dialogDescription: document.getElementById('dialog-description'),
  dialogMetaCategory: document.getElementById('dialog-meta-category'),
  dialogMetaLocation: document.getElementById('dialog-meta-location'),
  dialogMetaTime: document.getElementById('dialog-meta-time'),
  dialogMetaId: document.getElementById('dialog-meta-id'),
  dialogFavBtn: document.getElementById('dialog-fav-btn'),
  dialogFavText: document.getElementById('dialog-fav-text'),
  dialogPlanBtn: document.getElementById('dialog-plan-btn'),
  dialogFeedback: document.getElementById('dialog-feedback'),
};

/**
 * 原生 DOM 观展清单控制器
 */
const visitPlan = createVisitPlanController({
  listEl: dom.planList,
  emptyEl: dom.planEmpty,
  headingEl: dom.planHeading,
  countEls: [dom.planCount, dom.statPlan, dom.navPlanCount],
  onViewPhoto: (photoId, triggerEl) => {
    openPreviewDialog(photoId, triggerEl);
  },
  onChange: (photoId) => {
    if (state.activePreviewId === photoId) {
      syncDialogPlanButton(photoId);
    }
  },
});

/**
 * 展示或隐藏本地存储容错横幅
 * @param {string} message
 */
function showStorageNotice(message) {
  if (!message) {
    dom.storageNotice.hidden = true;
    dom.storageNotice.textContent = '';
    return;
  }
  dom.storageNotice.textContent = message;
  dom.storageNotice.hidden = false;
}

/**
 * 渲染加载中或错误状态面板（含可点击的“重新加载”按钮）
 * @param {'loading' | 'error' | 'hidden'} mode
 * @param {string} [detailMessage]
 */
function renderStatusPanel(mode, detailMessage = '') {
  if (mode === 'hidden') {
    dom.galleryStatus.hidden = true;
    dom.galleryStatus.classList.remove('state-panel--error');
    dom.galleryStatus.replaceChildren();
    return;
  }

  dom.galleryStatus.hidden = false;
  dom.galleryStatus.classList.toggle('state-panel--error', mode === 'error');

  const titleEl = document.createElement('p');
  titleEl.className = 'state-panel__title';

  const descEl = document.createElement('p');
  descEl.className = 'state-panel__desc';

  if (mode === 'loading') {
    titleEl.textContent = '正在加载校园摄影展作品数据…';
    descEl.textContent = '正在从本地 gallery-data.json 读取展品目录与拍摄手记。';
    dom.galleryStatus.replaceChildren(titleEl, descEl);
    return;
  }

  titleEl.textContent = '展品数据加载遇到问题';
  descEl.textContent = detailMessage || '请检查网络或本地 HTTP 服务状态后重试。';

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'primary-btn';
  retryBtn.textContent = '重新加载数据';
  retryBtn.addEventListener('click', () => {
    initializeGallery();
  });

  dom.galleryStatus.replaceChildren(titleEl, descEl, retryBtn);
}

/**
 * 更新统计卡片与筛选计数
 * @param {number} visibleCount
 */
function updateStats(visibleCount) {
  const total = state.photos.length;
  let activeFavoritesCount = 0;
  for (const id of state.favorites) {
    if (state.photoMap.has(id)) {
      activeFavoritesCount += 1;
    }
  }

  dom.statTotal.textContent = String(total);
  dom.statVisible.textContent = String(visibleCount);
  dom.statFavorites.textContent = String(activeFavoritesCount);
  dom.resultCounter.textContent = `当前显示 ${visibleCount} / ${total} 件作品`;
}

/**
 * 根据当前筛选条件重新渲染展品目录
 */
function applyFiltersAndRender() {
  const matched = filterPhotos(state.photos, state.filters, state.favorites);
  renderGalleryCards(dom.galleryGrid, dom.cardTemplate, matched, state.favorites);

  const hasPhotos = state.photos.length > 0;
  dom.emptyResultPanel.hidden = !(hasPhotos && matched.length === 0);
  updateStats(matched.length);
}

/**
 * 重置全部筛选条件
 */
function resetFilters() {
  state.filters.keyword = '';
  state.filters.category = 'all';
  state.filters.favoritesOnly = false;

  dom.searchInput.value = '';
  dom.categorySelect.value = 'all';
  dom.favoritesOnlyInput.checked = false;
  dom.favoritesOnlyState.textContent = '关';

  applyFiltersAndRender();
  dom.searchInput.focus();
}

/**
 * 同步预览弹窗内的收藏按钮状态
 * @param {string} photoId
 */
function syncDialogFavoriteButton(photoId) {
  const photo = state.photoMap.get(photoId);
  if (!photo) return;
  const isFav = state.favorites.has(photoId);
  dom.dialogFavBtn.setAttribute('aria-pressed', String(isFav));
  dom.dialogFavBtn.setAttribute('aria-label', isFav ? `已收藏作品，点击取消收藏《${photo.title}》` : `收藏作品《${photo.title}》`);
  dom.dialogFavText.textContent = isFav ? '已收藏作品' : '收藏作品';
}

/**
 * 同步预览弹窗内的“加入观展清单”按钮状态
 * @param {string} photoId
 */
function syncDialogPlanButton(photoId) {
  const inPlan = visitPlan.has(photoId);
  dom.dialogPlanBtn.classList.toggle('is-in-plan', inPlan);
  dom.dialogPlanBtn.textContent = inPlan ? '已在本次观展清单中' : '加入本次观展清单';
}

/**
 * 切换某件作品的收藏状态（同步更新 localStorage、卡片按钮、弹窗按钮与筛选列表）
 * @param {string} photoId
 */
function toggleFavorite(photoId) {
  const photo = state.photoMap.get(photoId);
  if (!photo) return;

  const willBeFavorite = !state.favorites.has(photoId);
  if (willBeFavorite) {
    state.favorites.add(photoId);
  } else {
    state.favorites.delete(photoId);
  }

  const writeResult = saveFavorites(state.favorites);
  if (!writeResult.ok) {
    showStorageNotice(writeResult.message);
  }

  if (state.filters.favoritesOnly) {
    applyFiltersAndRender();
  } else {
    const cardEl = dom.galleryGrid.querySelector(`.photo-card[data-photo-id="${CSS.escape(photoId)}"]`);
    if (cardEl) {
      syncCardFavoriteState(cardEl, willBeFavorite, photo.title);
    }
    const visibleCount = dom.galleryGrid.querySelectorAll('.photo-card').length;
    updateStats(visibleCount);
  }

  if (state.activePreviewId === photoId) {
    syncDialogFavoriteButton(photoId);
    dom.dialogFeedback.textContent = willBeFavorite
      ? `已将《${photo.title}》加入个人收藏。`
      : `已取消收藏《${photo.title}》。`;
  }
}

/**
 * 打开作品大图预览对话框（原生 <dialog>.showModal）
 * @param {string} photoId
 * @param {HTMLElement | null} triggerEl
 */
function openPreviewDialog(photoId, triggerEl = null) {
  const photo = state.photoMap.get(photoId);
  if (!photo) return;

  state.activePreviewId = photoId;
  state.lastTriggerEl = triggerEl || (document.activeElement instanceof HTMLElement ? document.activeElement : null);

  dom.dialogCategoryKicker.textContent = `EXHIBITION PLATE · ${photo.categoryLabel}`;
  dom.dialogImg.src = photo.src;
  dom.dialogImg.alt = photo.alt;
  dom.dialogTitle.textContent = photo.title;
  dom.dialogDescription.textContent = photo.description;
  dom.dialogMetaCategory.textContent = `${photo.categoryLabel} (${photo.category})`;
  dom.dialogMetaLocation.textContent = photo.location;
  dom.dialogMetaTime.textContent = photo.takenAt;
  dom.dialogMetaId.textContent = photo.id;
  dom.dialogFeedback.textContent = '';

  syncDialogFavoriteButton(photoId);
  syncDialogPlanButton(photoId);

  if (!dom.previewDialog.open) {
    dom.previewDialog.showModal();
  }
}

/**
 * 绑定全局事件监听
 */
function bindEvents() {
  dom.filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  dom.searchInput.addEventListener('input', (event) => {
    state.filters.keyword = event.target.value;
    applyFiltersAndRender();
  });

  dom.categorySelect.addEventListener('change', (event) => {
    state.filters.category = event.target.value;
    applyFiltersAndRender();
  });

  dom.favoritesOnlyInput.addEventListener('change', (event) => {
    state.filters.favoritesOnly = event.target.checked;
    dom.favoritesOnlyState.textContent = event.target.checked ? '开' : '关';
    applyFiltersAndRender();
  });

  dom.resetFiltersBtn.addEventListener('click', resetFilters);
  dom.emptyResetBtn.addEventListener('click', resetFilters);

  // 容器事件委托：重绘后卡片仍可打开预览与操作收藏
  dom.galleryGrid.addEventListener('click', (event) => {
    const actionBtn = event.target.closest('[data-action]');
    if (!actionBtn || !dom.galleryGrid.contains(actionBtn)) return;

    const cardEl = actionBtn.closest('.photo-card');
    if (!cardEl) return;

    const photoId = cardEl.dataset.photoId;
    const action = actionBtn.dataset.action;

    if (action === 'preview') {
      openPreviewDialog(photoId, actionBtn);
    } else if (action === 'toggle-favorite') {
      toggleFavorite(photoId);
    }
  });

  // 预览弹窗内切换收藏
  dom.dialogFavBtn.addEventListener('click', () => {
    if (state.activePreviewId) {
      toggleFavorite(state.activePreviewId);
    }
  });

  // 预览弹窗内将作品加入原生 DOM 观展清单（保序 + 防重 + 实时计数）
  dom.dialogPlanBtn.addEventListener('click', () => {
    if (!state.activePreviewId) return;
    const photo = state.photoMap.get(state.activePreviewId);
    if (!photo) return;

    const result = visitPlan.add(photo);
    syncDialogPlanButton(photo.id);

    if (result.added) {
      dom.dialogFeedback.textContent = `已按顺序加入本次观展清单（当前共 ${result.count} 件）。`;
    } else {
      dom.dialogFeedback.textContent = `《${photo.title}》已在本次观展清单中，无需重复加入。`;
    }
  });

  // 点击外部区域关闭回退
  setupDialogLightDismissFallback(dom.previewDialog);

  // <dialog> 关闭时清理 returnValue 并确保键盘焦点准确恢复
  dom.previewDialog.addEventListener('close', () => {
    dom.previewDialog.returnValue = '';
    const trigger = state.lastTriggerEl;
    state.activePreviewId = null;
    state.lastTriggerEl = null;

    if (trigger && trigger.isConnected) {
      trigger.focus();
    } else {
      dom.searchInput.focus();
    }
  });
}

/**
 * 启动并加载展品数据
 */
async function initializeGallery() {
  renderStatusPanel('loading');
  dom.emptyResultPanel.hidden = true;
  dom.galleryGrid.replaceChildren();
  dom.resultCounter.textContent = '正在加载展品目录…';

  try {
    const photos = await loadGalleryData('./data/gallery-data.json');
    state.photos = photos;
    state.photoMap = new Map(photos.map((item) => [item.id, item]));

    renderStatusPanel('hidden');
    applyFiltersAndRender();
  } catch (error) {
    state.photos = [];
    state.photoMap = new Map();
    updateStats(0);
    dom.resultCounter.textContent = '展品目录加载失败';
    renderStatusPanel('error', error.message);
  }
}

// 初始化收藏（带损坏兜底）、绑定事件并拉取数据
const favoriteInit = loadFavorites();
state.favorites = favoriteInit.ids;
if (favoriteInit.corrupted) {
  showStorageNotice(favoriteInit.message);
}

bindEvents();
initializeGallery();
