(function () {
  'use strict';

  const KEY = 'zy.admin.session';
  const params = new URLSearchParams(location.search);
  const overview = params.get('__prototype_view') === 'overview';

  // 总览缩略图只读渲染，不写入会话。
  if (overview) return;

  // 原型演示入口可直接进入后台，避免因登录态缺失而反复跳转。
  if (params.get('demo') === '1') {
    try {
      if (!sessionStorage.getItem(KEY)) {
        sessionStorage.setItem(KEY, JSON.stringify({ account: 'demo', name: '演示账号', demo: true }));
      }
    } catch (error) {
      /* 会话存储不可用时仍允许浏览演示页 */
    }
    return;
  }

  let session = null;
  try {
    session = JSON.parse(sessionStorage.getItem(KEY) || 'null');
  } catch (error) {
    session = null;
  }
  if (!session) location.replace('login.html');
})();
