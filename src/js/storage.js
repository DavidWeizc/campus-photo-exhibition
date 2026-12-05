/**
 * 本地收藏持久化与损坏容错模块
 * 仅以作品 ID 数组形式保存在 localStorage 中
 */

export const FAVORITES_STORAGE_KEY = 'campus_gallery_favorites_v1';

/**
 * 读取已收藏的作品 ID 集合；当本地存储数据损坏时安全回退为空集合
 * @returns {{ ids: Set<string>, corrupted: boolean, message: string }}
 */
export function loadFavorites() {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw === null) {
      return { ids: new Set(), corrupted: false, message: '' };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        ids: new Set(),
        corrupted: true,
        message: '检测到本地收藏记录格式异常（非数组），已按空收藏安全恢复。',
      };
    }

    const validIds = parsed.filter((item) => typeof item === 'string' && item.trim() !== '');
    const hadInvalidEntry = validIds.length !== parsed.length;

    return {
      ids: new Set(validIds),
      corrupted: hadInvalidEntry,
      message: hadInvalidEntry
        ? '检测到本地收藏记录包含无效条目，已自动忽略并恢复有效收藏。'
        : '',
    };
  } catch {
    return {
      ids: new Set(),
      corrupted: true,
      message: '检测到浏览器本地收藏数据已损坏（JSON 解析失败），已自动按空收藏恢复。',
    };
  }
}

/**
 * 将收藏 ID 集合写入 localStorage
 * @param {Set<string>} favoriteIds
 * @returns {{ ok: boolean, message: string }}
 */
export function saveFavorites(favoriteIds) {
  try {
    const serialized = JSON.stringify(Array.from(favoriteIds));
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, serialized);
    return { ok: true, message: '' };
  } catch {
    return {
      ok: false,
      message: '当前浏览器环境无法写入本地存储（可能处于无痕模式或存储已满），本次收藏状态仅在当前页生效。',
    };
  }
}
