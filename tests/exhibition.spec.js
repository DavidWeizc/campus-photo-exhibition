import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const EVIDENCE_DIR = path.resolve(process.cwd(), 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

test.describe('校园风光人文摄影作品展 · 全流程端到端回归测试', () => {
  test('1. 桌面端渲染、全部 8 幅展品图片加载与零控制台报错', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('.photo-card')).toHaveCount(8);

    const imgCheck = await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('main img'));
      for (const img of imgs) {
        img.loading = 'eager';
        if (!img.complete) {
          await new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          });
        }
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {});
        }
      }
      return {
        total: imgs.length,
        allLoaded: imgs.every((img) => img.complete && img.naturalWidth > 0),
        allHaveAlt: imgs.every((img) => img.alt && img.alt.trim().length > 0),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });

    expect(imgCheck.total).toBe(9); // 1 Hero 封面 + 8 展品卡片
    expect(imgCheck.allLoaded).toBe(true);
    expect(imgCheck.allHaveAlt).toBe(true);
    expect(imgCheck.scrollWidth).toBeLessThanOrEqual(imgCheck.innerWidth);
    expect(errors).toEqual([]);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '00-desktop-fullpage.png'), fullPage: true });
  });

  test('2. 关键词、类别与仅看收藏组合筛选及空态重置', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.photo-card')).toHaveCount(8);

    await page.fill('#search-input', '银杏');
    await expect(page.locator('.photo-card')).toHaveCount(1);
    await expect(page.locator('.photo-card__title')).toHaveText(['金秋银杏林荫道']);

    await page.fill('#search-input', '');
    await page.selectOption('#category-select', 'maritime');
    await expect(page.locator('.photo-card')).toHaveCount(2);

    await page.fill('#search-input', '不存在的关键词XYZ');
    await expect(page.locator('.photo-card')).toHaveCount(0);
    await expect(page.locator('#empty-result-panel')).toBeVisible();

    await page.click('#empty-reset-btn');
    await expect(page.locator('.photo-card')).toHaveCount(8);
    await expect(page.locator('#empty-result-panel')).toBeHidden();
  });

  test('3. 键盘 Enter/Esc 预览焦点恢复、收藏状态双向同步与刷新保留', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.photo-card')).toHaveCount(8);

    const firstTrigger = page.locator('.photo-card[data-photo-id="library-dawn"] .photo-card__preview-trigger');
    await firstTrigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#preview-dialog')).toBeVisible();

    await page.click('#dialog-fav-btn');
    await expect(page.locator('#dialog-fav-btn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.photo-card[data-photo-id="library-dawn"] [data-action="toggle-favorite"]')).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('Escape');
    await expect(page.locator('#preview-dialog')).toBeHidden();

    // 验证 Esc 关闭后焦点准确回到触发按钮
    const focusedLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
    expect(focusedLabel).toContain('晨光中的临海书阁');

    // 刷新后收藏仍保留且“仅看收藏”可叠加筛选
    await page.reload();
    await expect(page.locator('#stat-favorites')).toHaveText('1');
    await expect(page.locator('.photo-card[data-photo-id="library-dawn"] [data-action="toggle-favorite"]')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('.fav-toggle').click();
    await expect(page.locator('.photo-card')).toHaveCount(1);
    await expect(page.locator('.photo-card__title')).toHaveText(['晨光中的临海书阁']);
  });

  test('4. 原生 DOM 观展清单：保序、防重、计数、删空焦点移至标题及刷新清空', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.photo-card')).toHaveCount(8);

    // 加入第 1 件并验证防重
    await page.locator('.photo-card[data-photo-id="library-dawn"] .photo-card__preview-trigger').click();
    await page.click('#dialog-plan-btn');
    await expect(page.locator('#plan-count')).toHaveText('1');
    await page.click('#dialog-plan-btn');
    await expect(page.locator('#plan-count')).toHaveText('1');
    await expect(page.locator('#dialog-feedback')).toContainText('无需重复加入');
    await page.keyboard.press('Escape');

    // 加入第 2 件并验证加入顺序
    await page.locator('.photo-card[data-photo-id="blue-hour-lighthouse"] .photo-card__preview-trigger').click();
    await page.click('#dialog-plan-btn');
    await page.keyboard.press('Escape');

    await expect(page.locator('#plan-count')).toHaveText('2');
    await expect(page.locator('.plan-item__index')).toHaveText(['01', '02']);
    await expect(page.locator('.plan-item__title')).toHaveText(['晨光中的临海书阁', '蓝调时刻的栈桥灯塔']);

    // 逐一删除至最后一项，验证空态恢复且焦点精确移至 #plan-heading
    await page.locator('.plan-item').first().locator('.plan-remove-btn').click();
    await expect(page.locator('#plan-count')).toHaveText('1');
    await expect(page.locator('.plan-item__index')).toHaveText(['01']);

    await page.locator('.plan-item').first().locator('.plan-remove-btn').click();
    await expect(page.locator('#plan-count')).toHaveText('0');
    await expect(page.locator('#plan-empty')).toBeVisible();
    const activeId = await page.evaluate(() => document.activeElement?.id || '');
    expect(activeId).toBe('plan-heading');

    // 再次加入 1 件后刷新，验证清单仅本次浏览保留
    await page.locator('.photo-card[data-photo-id="library-dawn"] .photo-card__preview-trigger').click();
    await page.click('#dialog-plan-btn');
    await page.keyboard.press('Escape');
    await expect(page.locator('#plan-count')).toHaveText('1');

    await page.reload();
    await expect(page.locator('#plan-count')).toHaveText('0');
    await expect(page.locator('#plan-empty')).toBeVisible();
  });

  test('5. 异常流程兜底：localStorage 损坏、404 重试与非法 JSON 校验', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // (a) localStorage 数据损坏按空收藏恢复
    await page.goto('/');
    await page.evaluate(() => {
      window.localStorage.setItem('campus_gallery_favorites_v1', '{broken_json');
    });
    await page.reload();
    await expect(page.locator('#storage-notice')).toBeVisible();
    await expect(page.locator('#storage-notice')).toContainText('已自动按空收藏恢复');
    await expect(page.locator('#stat-favorites')).toHaveText('0');
    await expect(page.locator('.photo-card')).toHaveCount(8);
    await page.locator('#catalog-section').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '06-storage-corrupted.png') });
    await page.evaluate(() => window.localStorage.removeItem('campus_gallery_favorites_v1'));

    // (b) 404 请求失败提示 + 点击“重新加载数据”恢复
    let failMode = '404';
    await page.route('**/data/gallery-data.json', async (route) => {
      if (failMode === '404') {
        await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not Found' });
      } else if (failMode === 'invalid-schema') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{ id: 'only-id-missing-fields' }]),
        });
      } else {
        await route.continue();
      }
    });

    await page.reload();
    await expect(page.locator('#gallery-status')).toBeVisible();
    await expect(page.locator('#gallery-status')).toContainText('HTTP 404');
    await expect(page.locator('.photo-card')).toHaveCount(0);
    await page.locator('#catalog-section').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '07-fetch-404-error.png') });

    // 取消 404 拦截，点击“重新加载数据”恢复
    failMode = 'pass';
    await page.getByRole('button', { name: '重新加载数据' }).click();
    await expect(page.locator('.photo-card')).toHaveCount(8);
    await expect(page.locator('#gallery-status')).toBeHidden();

    // (c) 无效 JSON 字段校验拦截
    failMode = 'invalid-schema';
    await page.reload();
    await expect(page.locator('#gallery-status')).toBeVisible();
    await expect(page.locator('#gallery-status')).toContainText('缺少必填字段');
    await page.locator('#catalog-section').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '08-invalid-json-error.png') });

    failMode = 'pass';
    await page.getByRole('button', { name: '重新加载数据' }).click();
    await expect(page.locator('.photo-card')).toHaveCount(8);
    expect(pageErrors).toEqual([]);
  });

  test('6. 390px 手机端响应式无横向溢出与页面性能指标采样', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.photo-card')).toHaveCount(8);

    const metrics = await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('main img'));
      for (const img of imgs) {
        img.loading = 'eager';
        if (!img.complete) {
          await new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          });
        }
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {});
        }
      }
      const nav = performance.getEntriesByType('navigation')[0];
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      const cards = Array.from(document.querySelectorAll('.photo-card'));
      const rects = cards.map((c) => c.getBoundingClientRect());
      const singleColumn = rects.every((r, idx) => idx === 0 || r.top > rects[idx - 1].top);
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        singleColumn,
        domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
        loadMs: nav ? Math.round(nav.loadEventEnd) : null,
        fcpMs: fcp ? Math.round(fcp.startTime) : null,
      };
    });

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
    expect(metrics.singleColumn).toBe(true);
    console.log('MOBILE_390_METRICS:', JSON.stringify(metrics));

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '09-mobile-390-fullpage.png'), fullPage: true });
  });
});
