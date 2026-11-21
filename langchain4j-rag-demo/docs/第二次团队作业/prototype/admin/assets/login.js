(function () {
  'use strict';

  const ADMIN = window.ADMIN;
  const form = document.getElementById('login-form');
  const accountInput = document.getElementById('account');
  const passwordInput = document.getElementById('password');
  const submit = document.getElementById('login-submit');
  const alertBox = document.querySelector('[data-login-alert]');
  const alertText = document.querySelector('[data-login-alert-text]');
  const sessionNote = document.getElementById('session-note');
  const togglePassword = document.getElementById('toggle-password');
  const DEMO = { account: 'admin', password: 'demo1234' };

  const session = ADMIN.getSession();
  if (session) {
    sessionNote.classList.remove('hidden');
    sessionNote.classList.add('flex');
    sessionNote.querySelector('span').textContent = `当前已登录：${session.name || '管理员'}（${session.account || 'admin'}）`;
  }

  const params = new URLSearchParams(location.search);
  if (params.get('logout') === '1') {
    ADMIN.toast('已退出登录', 'success');
    try {
      const url = new URL(location.href);
      url.searchParams.delete('logout');
      history.replaceState({}, '', url);
    } catch (error) {
      /* 忽略地址栏改写失败 */
    }
  }

  function showAlert(message) {
    alertText.textContent = message;
    alertBox.classList.remove('hidden');
    alertBox.classList.add('flex');
  }

  function hideAlert() {
    alertBox.classList.add('hidden');
    alertBox.classList.remove('flex');
  }

  function clearErrors() {
    document.querySelectorAll('[data-error]').forEach((node) => {
      node.hidden = true;
      node.textContent = '';
    });
    accountInput.removeAttribute('aria-invalid');
    passwordInput.removeAttribute('aria-invalid');
  }

  function setError(field, message) {
    const box = document.querySelector(`[data-error="${field}"]`);
    const input = field === 'account' ? accountInput : passwordInput;
    if (box) {
      box.textContent = message;
      box.hidden = false;
    }
    input.setAttribute('aria-invalid', 'true');
  }

  function setLoading(loading) {
    submit.disabled = loading;
    submit.innerHTML = loading
      ? `${ADMIN.icon('loader-circle', 'text-sm spin')}登录中…`
      : `${ADMIN.icon('log-in', 'text-sm')}登录`;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    hideAlert();

    const account = accountInput.value.trim();
    const password = passwordInput.value;
    let valid = true;
    if (!account) {
      setError('account', '请输入管理员账号');
      valid = false;
    }
    if (!password) {
      setError('password', '请输入密码');
      valid = false;
    }
    if (!valid) {
      accountInput.focus();
      return;
    }

    setLoading(true);
    await ADMIN.sleep(850);

    if (account !== DEMO.account || password !== DEMO.password) {
      setLoading(false);
      showAlert('账号或密码不正确。演示环境请使用账号 admin、密码 demo1234。');
      passwordInput.focus();
      passwordInput.select();
      return;
    }

    ADMIN.setSession({ account, name: '管理员', at: Date.now() });
    submit.innerHTML = `${ADMIN.icon('circle-check', 'text-sm')}登录成功`;
    await ADMIN.sleep(320);
    location.href = 'index.html';
  });

  document.getElementById('fill-demo').addEventListener('click', () => {
    clearErrors();
    hideAlert();
    accountInput.value = DEMO.account;
    passwordInput.value = DEMO.password;
    submit.focus();
  });

  togglePassword.addEventListener('click', () => {
    const show = passwordInput.type === 'password';
    passwordInput.type = show ? 'text' : 'password';
    togglePassword.setAttribute('aria-pressed', String(show));
    togglePassword.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
    togglePassword.innerHTML = ADMIN.icon(show ? 'eye-off' : 'eye', 'text-sm');
  });

  [accountInput, passwordInput].forEach((input) => {
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      const box = document.querySelector(`[data-error="${input.id}"]`);
      if (box) box.hidden = true;
      hideAlert();
    });
  });
})();
