/**
 * 数据读取与严格字段校验模块
 * 负责通过 Fetch 读取本地 gallery-data.json，校验 HTTP 状态与必需字段
 */

export const CATEGORY_LABELS = Object.freeze({
  architecture: '校园建筑',
  seasons: '四季风光',
  humanities: '校园人文',
  maritime: '海韵记忆',
});

const REQUIRED_STRING_FIELDS = ['id', 'category', 'title', 'src', 'alt', 'description'];

/**
 * 校验并规范化单条展品数据
 * @param {unknown} item
 * @param {number} index
 */
function normalizePhotoItem(item, index) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new Error(`第 ${index + 1} 条展品记录格式无效（应为对象）`);
  }

  for (const field of REQUIRED_STRING_FIELDS) {
    const value = item[field];
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`第 ${index + 1} 条展品缺少必填字段 "${field}"`);
    }
  }

  const category = item.category.trim();
  const categoryLabel =
    typeof item.categoryLabel === 'string' && item.categoryLabel.trim() !== ''
      ? item.categoryLabel.trim()
      : CATEGORY_LABELS[category] || category;

  return {
    id: item.id.trim(),
    category,
    categoryLabel,
    title: item.title.trim(),
    src: item.src.trim(),
    alt: item.alt.trim(),
    description: item.description.trim(),
    location:
      typeof item.location === 'string' && item.location.trim() !== ''
        ? item.location.trim()
        : '校园实景采集',
    takenAt:
      typeof item.takenAt === 'string' && item.takenAt.trim() !== ''
        ? item.takenAt.trim()
        : '校园光影季',
  };
}

/**
 * 读取本地 JSON 并校验数据结构
 * @param {string} url
 */
export async function loadGalleryData(url = './data/gallery-data.json') {
  let response;
  try {
    response = await fetch(url, { cache: 'no-store' });
  } catch (networkError) {
    throw new Error(`无法连接到本地数据文件（请确认已通过本地 HTTP 服务启动）：${networkError.message}`);
  }

  if (!response.ok) {
    throw new Error(`展品数据加载失败（HTTP ${response.status} ${response.statusText || '请求异常'}）`);
  }

  let rawData;
  try {
    rawData = await response.json();
  } catch {
    throw new Error('展品数据文件不是合法的 JSON 格式，请检查 gallery-data.json 内容');
  }

  if (!Array.isArray(rawData) || rawData.length === 0) {
    throw new Error('展品数据为空或根结构不是数组，无法生成作品目录');
  }

  const seenIds = new Set();
  return rawData.map((item, index) => {
    const normalized = normalizePhotoItem(item, index);
    if (seenIds.has(normalized.id)) {
      throw new Error(`展品数据存在重复的作品 ID："${normalized.id}"`);
    }
    seenIds.add(normalized.id);
    return normalized;
  });
}
