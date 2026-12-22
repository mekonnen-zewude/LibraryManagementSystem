/* =========================================================
   login-page.js — Login page behaviour (show/hide password,
   auto-fill demo accounts, submit validation, redirect)
   ========================================================= */

(function () {
  // If already logged in, go straight to the app
  if (getSession()) {
    window.location.href = 'pages/' + (getSession().role === 'Administrator' ? 'dashboard.html' : 'borrowing.html');
    return;
  }

  const form = document.getElementById('loginForm');
  const errBox = document.getElementById('loginError');

  // Show / hide password
  const pwInput = document.getElementById('password');
  const eyeOn = document.getElementById('eyeOn');
  const eyeOff = document.getElementById('eyeOff');
  document.getElementById('togglePw').addEventListener('click', function () {
    const show = pwInput.type === 'password';
    pwInput.type = show ? 'text' : 'password';
    eyeOn.style.display = show ? 'none' : '';
    eyeOff.style.display = show ? '' : 'none';
  });

  // Demo account auto-fill
  document.querySelectorAll('.cred-row').forEach(row => {
    row.addEventListener('click', () => {
      document.getElementById('username').value = row.dataset.u;
      document.getElementById('password').value = row.dataset.p;
      document.getElementById('role').value = row.dataset.r;
      errBox.classList.remove('show');
    });
  });

  function showError(msg) {
    errBox.textContent = msg;
    errBox.classList.add('show');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    if (!username) { showError('Please enter your username or email.'); return; }
    if (!password) { showError('Please enter your password.'); return; }

    const result = login(username, password);
    if (!result.success) {
      showError(result.message);
      return;
    }
    if (result.user.role !== role) {
      showError('This account is registered as ' + result.user.role + '. Please select the correct role.');
      return;
    }
    setSession(result.user);
    window.location.href = result.user.role === 'Administrator' ? 'pages/dashboard.html' : 'pages/borrowing.html';
  });
})();
